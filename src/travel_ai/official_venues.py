"""Read published visitor schedules from explicitly configured official pages."""

from dataclasses import dataclass
from datetime import date, timedelta
from functools import lru_cache
from html import unescape
import re
from time import time
from unicodedata import normalize
from urllib.parse import urlsplit

import requests

from travel_ai.scheduling import Window, minutes


class ScheduleUnreadable(Exception):
    pass


@dataclass(frozen=True)
class OfficialDay:
    source: str
    windows: tuple[Window, ...] = ()
    reason: str | None = None
    hours_note: str | None = None
    fallback: bool = False


def find(pattern, text):
    match = re.search(pattern, text, re.IGNORECASE | re.DOTALL)
    if not match:
        raise ScheduleUnreadable("The official page did not match its expected schedule format.")
    return match


def plain_text(html):
    html = re.sub(r"<(script|style)\b[^>]*>.*?</\1\s*>", " ", html, flags=re.I | re.S)
    return " ".join(normalize("NFKC", unescape(re.sub(r"<[^>]+>", " ", html))).split())


def open_day(source, opens, closes, last_entry=None, duration=45):
    opens, closes = opens.zfill(5), closes.zfill(5)
    if last_entry:
        last_entry = last_entry.zfill(5)
    start, end = minutes(opens), minutes(closes)
    last = minutes(last_entry) if last_entry else end
    if not start < end or not start <= last <= end:
        raise ScheduleUnreadable("The official page published an invalid time window.")
    note = f"Official hours {opens}–{closes}"
    note += f" · Last entry {last_entry}" if last_entry else " · Last entry not published on this page"
    return OfficialDay(source, (Window(start, end, last, duration),), hours_note=note)


def closed_day(source, reason="The official venue schedule lists this date as closed."):
    return OfficialDay(source, reason=reason)


def science_calendar(source, pages, day, holidays):
    html = pages[0]
    text = plain_text(html)
    hours = find(r"開館時間\s*(\d{1,2})時(\d{2})分\s*[~～–]\s*(\d{1,2})時", text)
    cutoff = find(r"展示場入場は(\d{1,2})時(\d{2})分まで", text)
    month = find(rf'{day.year}年\s*{day.month}月\s*</h5>\s*<table class="calendar">(.*?)</table>', html)[1]
    cell = find(rf'<td class="([^"]*)">\s*{day.day}\s*</td>', month)[1].split()
    if "close" in cell:
        return closed_day(source)
    return open_day(source, f"{int(hours[1]):02}:{hours[2]}", f"{int(hours[3]):02}:00",
                    f"{int(cutoff[1]):02}:{cutoff[2]}")


def art_exhibition(source, pages, day, holidays):
    text = plain_text(pages[0])
    dates = find(r"(\d{4}-\d{2}-\d{2})\s*[–-]\s*(\d{4}-\d{2}-\d{2})", text)
    start, end = date.fromisoformat(dates[1]), date.fromisoformat(dates[2])
    if not start <= day <= end:
        raise ScheduleUnreadable("The official exhibition page does not cover this date.")
    text = find(r"展覧会情報(.*?)会場", text)[1]
    rules = find(r"休館日\s*:\s*(.*?)開場時間", text)[1]
    closure, opening = (rules.split("*", 1) + [""])[:2]
    this_day = rf"(?<!\d){day.month}月{day.day}日"
    explicit = re.search(this_day, opening) and "は開館" in opening
    if not explicit and (re.search(this_day, closure) or day.weekday() == 0 and "月曜日" in closure):
        return closed_day(source, "The official exhibition calendar lists this date as closed.")
    hours = find(r"開場時間\s*(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2}).*?入場は(\d{2}:\d{2})まで", text)
    return open_day(source, *hours.groups())


def medicine_guide(source, pages, day, holidays):
    text = plain_text(pages[0])
    find(r"平日・土曜日\s*午前10時\s*[~～]\s*午後4時\s*\(午後3時半最終入館", text)
    find(r"日曜日・祝日・8/11\s*[~～]\s*16[･・]12/28\s*[~～]\s*1/4", text)
    month_day = (day.month, day.day)
    if month_day >= (12, 28) or month_day <= (1, 4) or (8, 11) <= month_day <= (8, 16):
        return closed_day(source, "The official visitor guide lists a seasonal closure.")
    if day.weekday() == 6 or holidays.get(day) is True:
        return closed_day(source, "The official visitor guide lists Sundays and public holidays as closed.")
    if holidays.get(day) is None:
        raise ScheduleUnreadable("Holiday status is required to apply the official visitor guide.")
    return open_day(source, "10:00", "16:00", "15:30")


def history_faq(source, pages, day, holidays):
    text = plain_text(pages[0])
    find(r"closed every Tuesday \(the next business day when Tuesday is a national holiday\)", text)
    find(r"Dec\.\s*28 to Jan\.\s*4", text)
    hours = find(r"opening hours are from (\d{1,2}:\d{2}) to (\d{2}:\d{2}).*?thirty\s+minutes before closing", text)
    month_day = (day.month, day.day)
    if month_day >= (12, 28) or month_day <= (1, 4):
        return closed_day(source, "The official FAQ lists a year-end closure.")
    # A holiday on Tuesday moves the closure to the first following weekday
    # without a public holiday. A holiday calendar gap leaves that date provisional.
    if day.weekday() == 1:
        if holidays.get(day) is None:
            raise ScheduleUnreadable("Holiday status is required for the official Tuesday rule.")
        if not holidays[day]:
            return closed_day(source)
    elif day.weekday() > 1:
        tuesday = day - timedelta(days=day.weekday() - 1)
        if holidays.get(tuesday) is None and day.weekday() == 2:
            raise ScheduleUnreadable("The previous Tuesday's holiday status is unavailable.")
        if holidays.get(tuesday) is True:
            intervening = [holidays.get(tuesday + timedelta(days=i)) for i in range(1, (day - tuesday).days)]
            if False not in intervening:
                if None in intervening or holidays.get(day) is None:
                    raise ScheduleUnreadable("The replacement closure day could not be resolved.")
                if holidays[day] is False:
                    return closed_day(source, "The official holiday rule moves the closure to this date.")
    cutoff = minutes(hours[2]) - 30
    return open_day(source, hours[1], hours[2], f"{cutoff // 60:02}:{cutoff % 60:02}")


def technology_notice(source, pages, day, holidays):
    notice, guide = map(plain_text, pages)
    published_year = int(find(r"(\d{4})\.\s*11\.\s*19", notice)[1])
    season = find(r"(\d{1,2})月(\d{1,2})日\([^)]*\)より(\d{1,2})月(\d{1,2})日\([^)]*\)の期間中", notice)
    first_month, first_day, last_month, last_day = map(int, season.groups())
    start = date(published_year, first_month, first_day)
    end = date(published_year + (last_month < first_month), last_month, last_day)
    if not start <= day <= end:
        raise ScheduleUnreadable("The official closure notice does not cover this date.")
    closed = find(r"期間中の休館日(.*?)本件窓口", notice)[1]
    blocks = re.findall(r"(\d{1,2})月(\d{1,2})日\([^)]*\)(?:[~～](\d{1,2})月(\d{1,2})日\([^)]*\))?", closed)
    if not blocks:
        raise ScheduleUnreadable("The official temporary closure dates could not be read.")
    for month, number, end_month, end_number in blocks:
        first = date(start.year + (int(month) < start.month), int(month), int(number))
        last = date(start.year + (int(end_month) < start.month), int(end_month), int(end_number)) if end_month else first
        if first <= day <= last:
            return closed_day(source, "The official seasonal notice lists a temporary closure on this date.")
    hours = find(r"開館時間\s*:\s*(\d{2}:\d{2})\s*[~～]\s*(\d{2}:\d{2})\s*\(日・祝は(\d{2}:\d{2})閉館\)", guide)
    if holidays.get(day) is None and day.weekday() != 6:
        raise ScheduleUnreadable("The official closing time depends on holiday status.")
    return open_day(source, hours[1], hours[3] if day.weekday() == 6 or holidays.get(day) else hours[2], duration=60)


READERS = {
    "science_calendar": science_calendar,
    "art_exhibition": art_exhibition,
    "medicine_guide": medicine_guide,
    "history_faq": history_faq,
    "technology_notice": technology_notice,
}


class OfficialVenues:
    def __init__(self, sources):
        self.sources = sources

    @lru_cache(maxsize=64)
    def page(self, url, hour):
        parts = urlsplit(url)
        if parts.scheme != "https" or not parts.hostname or parts.username or parts.password:
            raise ScheduleUnreadable("The official source URL must use HTTPS.")
        with requests.get(
            url, timeout=(4, 8), allow_redirects=False, stream=True,
            headers={"User-Agent": "TravelAI/0.1 (visitor schedule lookup)"},
        ) as response:
            if response.status_code != 200 or "text/html" not in response.headers.get("Content-Type", ""):
                raise ScheduleUnreadable("The official page was unavailable.")
            body = bytearray()
            for chunk in response.iter_content(16384):
                body.extend(chunk)
                if len(body) > 1_000_000:
                    raise ScheduleUnreadable("The official page exceeds the supported size.")
        return body.decode("utf-8-sig")

    def check(self, place, dates, holidays):
        entry = self.sources.get(place.source_url)
        if not entry:
            return {}
        url = entry["url"]
        hour = int(time() // 3600)
        try:
            pages = [self.page(url, hour)]
            if entry.get("hours_url"):
                pages.append(self.page(entry["hours_url"], hour))
            reader = READERS[entry["reader"]]
        except (requests.RequestException, ScheduleUnreadable, ValueError, KeyError):
            return {day: OfficialDay(url, reason="Official page unavailable; mapped hours remain provisional.",
                                     fallback=True) for day in dates}
        results = {}
        for day in dates:
            try:
                results[day] = reader(url, pages, day, holidays)
            except (ScheduleUnreadable, ValueError):
                results[day] = OfficialDay(
                    url, reason="Official date or page format needs review; mapped hours remain provisional.",
                    fallback=True,
                )
        return results
