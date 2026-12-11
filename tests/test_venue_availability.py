from datetime import date, datetime, timezone
from unittest import TestCase
from unittest.mock import patch

import main
from travel_ai.discovery import parse_place
from travel_ai.venue_availability import HolidayCalendar, mapped_availability


def venue(hours, **tags):
    return parse_place({
        "type": "node", "id": 1, "lat": 34.7, "lon": 135.5,
        "tags": {"name": "Test museum", "tourism": "museum", "opening_hours": hours, **tags},
    }, datetime.now(timezone.utc))


class VenueAvailabilityTests(TestCase):
    def test_split_hours_and_holiday_override(self):
        place = venue("Mo-Su 09:00-12:00,13:00-17:00; PH 10:00-12:00")
        windows, _ = mapped_availability(place, date(2027, 1, 10), False)
        self.assertEqual([(window.opening, window.closing) for window in windows], [(540, 720), (780, 1020)])
        windows, _ = mapped_availability(place, date(2027, 1, 11), True)
        self.assertEqual([(window.opening, window.closing) for window in windows], [(600, 720)])

    def test_national_holiday_blocks_unverified_hours(self):
        day = date(2027, 1, 11)
        self.assertIn("not recorded", mapped_availability(venue("24/7"), day, True)[1])
        self.assertIn("closed on public holidays", mapped_availability(venue("24/7; PH off"), day, True)[1])
        self.assertIn("unavailable", mapped_availability(venue("24/7"), day, None)[1])

    def test_temporary_closure_and_access_are_respected(self):
        place = venue('Tu-Su 10:00-17:00; 2026 Dec 28-2027 Jan 04 off "Renovation"')
        self.assertIn("date-specific closure", mapped_availability(place, date(2027, 1, 3), False)[1])
        self.assertTrue(mapped_availability(place, date(2027, 1, 5), False)[0])
        self.assertIn("restricted", mapped_availability(venue("24/7", access="private"), date(2027, 1, 5), False)[1])
        self.assertIn("reservation", mapped_availability(venue("24/7", reservation="required"), date(2027, 1, 5), False)[1])
        self.assertIn("later than", mapped_availability(venue("24/7", opening_date="2027-02-01"), date(2027, 1, 5), False)[1])

    def test_holiday_provider_distinguishes_national_regional_and_regular_days(self):
        calendar = HolidayCalendar("https://holidays.example")
        dates = [date(2027, 1, day) for day in (1, 2, 3)]
        rows = [
            {"date": "2027-01-01", "countryCode": "JP", "types": ["Public"], "global": True},
            {"date": "2027-01-02", "countryCode": "JP", "types": ["Public"], "global": False},
        ]
        with patch.object(calendar.provider("JP", 2027), "get", return_value=(rows, None)):
            status = calendar.for_dates("JP", dates)
        self.assertEqual(list(status.values()), [True, None, False])
