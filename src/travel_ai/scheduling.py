"""Schedule reviewed stops using destination-local dates and routed travel times."""

from dataclasses import dataclass
from datetime import date, time, timedelta
from math import ceil

from travel_ai.place_planner import STOPS_PER_DAY


def trip_dates(start: str, end: str) -> list[date]:
    first, last = date.fromisoformat(start), date.fromisoformat(end)
    count = (last - first).days + 1
    if not 1 <= count <= 14:
        raise ValueError("Choose a date range of 1–14 days, with the end on or after the start.")
    return [first + timedelta(days=offset) for offset in range(count)]


def minutes(clock: str) -> int:
    value = time.fromisoformat(clock)
    if value.tzinfo or value.second or value.microsecond:
        raise ValueError("Visitor hours must use local hours and minutes.")
    return value.hour * 60 + value.minute


@dataclass(frozen=True)
class Window:
    opening: int
    closing: int
    last_entry: int
    duration: int


def availability(stop, day):
    calendar = stop.get("calendar")
    if not calendar or calendar.get("publicAccess") is not True:
        return (), "Public access or visitor hours require review."
    iso_date = day.isoformat()
    if not calendar["validFrom"] <= iso_date <= calendar["validThrough"]:
        return (), "Published hours have not been reviewed for this date."
    if iso_date in calendar.get("closedDates", []) or day.weekday() not in calendar["weekdays"]:
        return (), "Closed on " + day.strftime("%a, %b %d") + "."
    opening = minutes(calendar["opens"])
    closing = minutes(calendar["closes"])
    last_entry = minutes(calendar.get("lastEntry", calendar["closes"]))
    duration = calendar["visitMinutes"]
    if type(duration) is not int or duration < 1 or not opening <= last_entry <= closing or opening >= closing:
        raise ValueError("The reviewed itinerary contains invalid visiting hours or duration.")
    return (Window(opening, closing, last_entry, duration),), None


@dataclass(frozen=True)
class DayOption:
    visits: tuple
    moves: int = 0
    walking: float = 0

    @property
    def cost(self):
        return self.moves, self.walking


def day_options(windows, matrix, original_days, day_index, limit, max_walk_seconds):
    """Keep the lowest-cost feasible order for each subset of stops."""
    by_mask = {0: DayOption(())}

    def extend(mask, option, cursor, previous):
        if len(option.visits) >= limit:
            return
        for index, intervals in enumerate(windows):
            bit = 1 << index
            if not intervals or mask & bit:
                continue
            walking = matrix[previous][index] if previous is not None else 0
            if walking is None or walking > max_walk_seconds:
                continue
            buffer = 5 if previous is not None else 0
            arrival = cursor + ceil(walking / 60) + buffer
            available = []
            for window in intervals:
                start = ceil(max(window.opening, arrival) / 5) * 5
                if start <= window.last_entry and start + window.duration <= window.closing:
                    available.append((start + window.duration, start))
            if not available:
                continue
            finish, start = min(available)
            next_mask = mask | bit
            candidate = DayOption(
                option.visits + ((index, start, walking if previous is not None else None),),
                option.moves + (original_days[index] != day_index),
                option.walking + walking,
            )
            if next_mask not in by_mask or candidate.cost < by_mask[next_mask].cost:
                by_mask[next_mask] = candidate
            extend(next_mask, candidate, finish, index)

    extend(0, by_mask[0], 9 * 60, None)
    return by_mask


def schedule_trip(trip, matrix, dates, *, check=availability, compare=True, max_walk_seconds=1800):
    original_days = [day for day, stops in enumerate(trip["days"]) for _ in stops]
    stops = [stop for day in trip["days"] for stop in day]
    reviewed = [[check(stop, day) for stop in stops] for day in dates]
    limit = STOPS_PER_DAY.get(trip.get("pace"), 3)
    # One state per set of scheduled stops. Prefer keeping day assignments and
    # shorter walks, after maximizing the number of eligible stops retained.
    states = {0: ((0, 0), ())}
    for day, checks in enumerate(reviewed):
        options = day_options([windows for windows, _ in checks], matrix, original_days, day, limit, max_walk_seconds)
        next_states = {}
        for used, (cost, schedule) in states.items():
            for mask, option in options.items():
                if used & mask:
                    continue
                together = used | mask
                score = (cost[0] + option.moves, cost[1] + option.walking)
                if together not in next_states or score < next_states[together][0]:
                    next_states[together] = (score, schedule + (option.visits,))
        states = next_states

    chosen = min(states, key=lambda mask: (-mask.bit_count(), states[mask][0]))
    changes, unscheduled, days = [], [], []
    for day, visits in enumerate(states[chosen][1]):
        scheduled = []
        for index, start, walking in visits:
            stop = stops[index]
            scheduled.append({
                **stop, "visitTime": f"{start // 60:02}:{start % 60:02}", "walkSeconds": walking,
            })
            previous = original_days[index]
            if compare and previous != day:
                reason = reviewed[previous][index][1] if previous < len(dates) else None
                changes.append({
                    "name": stop["name"], "fromDay": previous + 1, "toDay": day + 1,
                    "reason": reason or "Moved to fit the visit windows and walking routes.",
                })
        days.append(scheduled)
    for index, stop in enumerate(stops):
        if chosen & (1 << index):
            continue
        reasons = [day[index][1] for day in reviewed]
        if any(reason is None for reason in reasons):
            reason = "No slot fit the available hours, walking routes, and trip pace."
        else:
            reason = reasons[0] if len(set(reasons)) == 1 else "Closed or unverified across these dates."
        unscheduled.append({"name": stop["name"], "reason": reason})

    return {
        **trip, "days": days,
        "startDate": dates[0].isoformat(), "endDate": dates[-1].isoformat(),
        "dateLabel": f"{dates[0]:%b %d} – {dates[-1]:%b %d, %Y}",
        "dayLabels": [day.strftime("%a, %b %d") for day in dates],
        "changes": changes, "unscheduled": unscheduled,
    }
