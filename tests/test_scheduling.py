from unittest import TestCase

import main
from travel_ai.scheduling import schedule_trip, trip_dates


def stop(name, weekdays, **overrides):
    return {
        "name": name,
        "calendar": {
            "publicAccess": True, "weekdays": weekdays,
            "validFrom": "2026-12-18", "validThrough": "2026-12-24",
            "opens": "09:00", "closes": "17:00", "lastEntry": "16:00",
            "visitMinutes": 50, **overrides,
        },
    }


class SchedulingTests(TestCase):
    def test_reschedules_closed_venues_and_uses_routed_time_after_reordering(self):
        museum = stop("Museum", [1, 2, 3, 4, 5, 6], opens="10:00")
        shrine = stop("Shrine", list(range(7)))
        trip = {"pace": "balanced", "days": [[museum], [shrine]]}
        result = schedule_trip(trip, [[0, 180], [120, 0]], trip_dates("2026-12-21", "2026-12-22"))
        self.assertEqual([[item["name"] for item in day] for day in result["days"]], [[], ["Shrine", "Museum"]])
        self.assertEqual(result["days"][1][1]["visitTime"], "10:00")
        self.assertEqual(result["days"][1][1]["walkSeconds"], 120)
        self.assertIn("Closed on Mon", result["changes"][0]["reason"])

    def test_omits_unverified_access_and_outdated_calendars(self):
        private = stop("Private site", [4], publicAccess=False)
        expired = stop("Expired calendar", [4], validThrough="2026-12-17")
        trip = {"pace": "balanced", "days": [[private, expired]]}
        result = schedule_trip(trip, [[0, None], [None, 0]], trip_dates("2026-12-18", "2026-12-18"))
        self.assertEqual(result["days"], [[]])
        self.assertEqual([item["name"] for item in result["unscheduled"]], ["Private site", "Expired calendar"])

    def test_visit_must_fit_last_entry_and_closing_time(self):
        closes_early = stop("Early closure", [4], opens="09:00", closes="09:30", lastEntry="09:15")
        exception = stop("Special closure", [4], closedDates=["2026-12-18"])
        trip = {"pace": "balanced", "days": [[closes_early, exception]]}
        result = schedule_trip(trip, [[0, 10], [10, 0]], trip_dates("2026-12-18", "2026-12-18"))
        self.assertEqual(result["days"], [[]])
        self.assertIn("No slot fit", result["unscheduled"][0]["reason"])
        self.assertIn("Closed on Fri", result["unscheduled"][1]["reason"])

    def test_rejects_date_ranges_reversed_or_over_two_weeks(self):
        for end in ("2026-12-17", "2027-01-18"):
            with self.subTest(end=end), self.assertRaises(ValueError):
                trip_dates("2026-12-18", end)
