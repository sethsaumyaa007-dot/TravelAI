"""Conservative availability checks for newly discovered, OSM-mapped venues."""

from calendar import month_abbr
from datetime import date
from functools import lru_cache
import re

from travel_ai.discovery import DiscoveryUnavailable, ProviderHTTP
from travel_ai.scheduling import Window, minutes


WEEKDAYS = ("Mo", "Tu", "We", "Th", "Fr", "Sa", "Su")
MONTHS = tuple(month_abbr)
WEEKDAY = r"(?:Mo|Tu|We|Th|Fr|Sa|Su)"
DAY_SELECTOR = rf"(?:{WEEKDAY}(?:-{WEEKDAY})?|PH)"
DATE_SELECTOR = r"(?:[0-9]{4} )?[A-Z][a-z]{2} [0-9]{1,2}(?:\s*-\s*(?:(?:[0-9]{4} )?[A-Z][a-z]{2} )?[0-9]{1,2})?"
CLOCK = r"[0-9]{2}:[0-9]{2}"
SPAN = rf"{CLOCK}\s*-\s*{CLOCK}"
RULE = re.compile(
    rf"(?:(?P<selector>{DATE_SELECTOR}|{DAY_SELECTOR}(?:\s*,\s*{DAY_SELECTOR})*)\s+)?"
    rf'(?P<hours>off|closed|24/7|{SPAN}(?:\s*,\s*{SPAN})*)(?:\s+"[^"]*")?'
)
VISITOR_VENUES = {
    "museum or gallery", "attraction", "restaurant", "café", "shopping", "nightlife",
}


class HolidayCalendar:
    """Read national and possible regional public holidays from Nager.Date v3."""

    def __init__(self, base_url):
        self.base_url = base_url.rstrip("/")

    @lru_cache(maxsize=64)
    def provider(self, country, year):
        return ProviderHTTP(
            f"{self.base_url}/PublicHolidays/{year}/{country}", "Public holiday calendar", ttl=86400
        )

    def for_dates(self, country, dates):
        status = dict.fromkeys(dates)
        if not isinstance(country, str) or not re.fullmatch("[A-Z]{2}", country):
            return status
        for year in sorted({day.year for day in dates}):
            try:
                rows, _ = self.provider(country, year).get({}, items_key="")
                if not rows or any(row.get("countryCode") != country for row in rows):
                    continue
                national = {date.fromisoformat(row["date"]) for row in rows
                            if "Public" in row["types"] and row.get("global") is True}
                regional = {date.fromisoformat(row["date"]) for row in rows
                            if "Public" in row["types"] and row.get("global") is not True}
            except (DiscoveryUnavailable, ValueError, TypeError, KeyError, AttributeError):
                continue
            for day in dates:
                if day.year == year and (day in national or day not in regional):
                    status[day] = day in national
        return status


def weekday_matches(rule, weekday):
    first, _, last = rule.partition("-")
    low, high = WEEKDAYS.index(first), WEEKDAYS.index(last or first)
    return low <= weekday <= high if low <= high else weekday >= low or weekday <= high


def date_matches(selector, day):
    first, _, last = selector.partition("-")
    start = first.split()
    end = last.split() if last else start
    if len(end) == 1:
        end = [*start[:-1], end[0]]
    start_md = (MONTHS.index(start[-2]), int(start[-1]))
    end_md = (MONTHS.index(end[-2]), int(end[-1]))
    if len(start) == len(end) == 2:
        # Validate recurring dates against a leap year.
        date(2000, *start_md)
        date(2000, *end_md)
        point = day.month, day.day
        return start_md <= point <= end_md if start_md <= end_md else point >= start_md or point <= end_md
    year = int(start[0]) if len(start) == 3 else int(end[0])
    last_year = int(end[0]) if len(end) == 3 else year + (end_md < start_md)
    return date(year, *start_md) <= day <= date(last_year, *end_md)


def access_reason(place):
    if place.inactive:
        return "OpenStreetMap marks this venue as closed, inactive, or under construction."
    if place.access in {"no", "private"} or place.foot_access in {"no", "private"}:
        return "OpenStreetMap marks visitor or pedestrian access as restricted."
    if place.access_conditional or place.reservation_required:
        return "Conditional access or a required reservation needs review."
    if any(value not in {None, "yes", "permissive", "customers", "designated"} for value in (place.access, place.foot_access)):
        return "The mapped access restriction needs review."
    if not (place.access or place.foot_access) and place.category not in VISITOR_VENUES:
        return "Public access is not recorded for this site."
    return None


def mapped_availability(place, day, holiday):
    """Return supported opening intervals, or a specific reason to hold a stop."""
    blocked = access_reason(place)
    if blocked:
        return (), blocked
    if place.opening_date:
        try:
            opening_date = date.fromisoformat(place.opening_date)
        except ValueError:
            return (), "The mapped opening or reopening date needs review."
        if day < opening_date:
            return (), "The mapped opening or reopening date is later than the visit."
    if not place.opening_hours:
        return (), "Opening hours are missing from OpenStreetMap."

    windows, dated_rule, holiday_rule = (), False, False
    closure = "Closed during mapped visitor hours on " + day.strftime("%a, %b %d") + "."
    try:
        for part in place.opening_hours.split(";"):
            rule = RULE.fullmatch(part.strip())
            if rule is None:
                return (), "The mapped hours include a rule that needs review."
            selector, hours = rule.group("selector", "hours")
            # Notes on an open rule can contain conditions that free text
            # cannot safely resolve (for example, "visits by appointment").
            if '"' in part and hours not in {"off", "closed"}:
                return (), "The mapped hours contain a visitor condition that needs review."
            if selector and re.fullmatch(DATE_SELECTOR, selector):
                matches = date_matches(selector, day)
                dated_rule |= matches
            elif selector:
                tokens = re.split(r"\s*,\s*", selector)
                holiday_rule |= holiday is True and "PH" in tokens
                matches = any(
                    holiday is True if token == "PH" else weekday_matches(token, day.weekday())
                    for token in tokens
                )
            else:
                matches = True
            if not matches:
                continue
            if hours in {"off", "closed"}:
                windows = ()
                if selector and re.fullmatch(DATE_SELECTOR, selector):
                    closure = "A mapped date-specific closure applies on " + day.strftime("%a, %b %d") + "."
                elif selector == "PH":
                    closure = "The mapped hours say the venue is closed on public holidays."
                continue
            if hours == "24/7":
                windows = (Window(0, 1440, 1440, 45),)
            else:
                intervals = [tuple(
                    1440 if clock.strip() == "24:00" else minutes(clock.strip())
                    for clock in span.split("-")
                ) for span in hours.split(",")]
                if any(start >= end for start, end in intervals):
                    return (), "Overnight or invalid mapped hours need review."
                windows = tuple(Window(start, end, end, 45) for start, end in intervals)
            closure = "Closed during mapped visitor hours on " + day.strftime("%a, %b %d") + "."
    except ValueError:
        return (), "The mapped hours include an invalid date or time."
    if not windows:
        return (), closure
    if holiday is None:
        return (), "The public holiday calendar is unavailable or regional status is uncertain."
    if holiday and not (holiday_rule or dated_rule):
        return (), "Public holiday hours are not recorded."
    return windows, None
