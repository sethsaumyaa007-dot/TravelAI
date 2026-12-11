from datetime import date
from unittest import TestCase
from unittest.mock import patch
from types import SimpleNamespace

import main
from travel_ai.official_venues import OfficialVenues, art_exhibition, science_calendar


class OfficialVenueTests(TestCase):
    def test_calendar_distinguishes_holiday_opening_and_replacement_closure(self):
        page = """<h5 class="calendarTit">2027年1月</h5><table class="calendar">
        <tr><td class="monday holiday">11</td><td class="tuesday close">12</td></tr></table>
        開館時間 9時30分～17時 展示場入場は16時30分まで"""
        opened = science_calendar("https://museum.example/", [page], date(2027, 1, 11), {})
        closed = science_calendar("https://museum.example/", [page], date(2027, 1, 12), {})
        self.assertEqual(opened.windows[0].last_entry, 16 * 60 + 30)
        self.assertEqual(closed.windows, ())
        self.assertIn("closed", closed.reason)

    def test_exhibition_reads_specific_holiday_opening_and_extra_closure(self):
        page = """ 2027-01-09 – 2027-03-22 展覧会情報
        休館日：月曜日、1月12日（火）<br>＊1月11日（月・祝）、3月22日（月・休）は開館
        開場時間 10:00 – 17:00（入場は16:30まで） 会場 """
        opened = art_exhibition("https://museum.example/", [page], date(2027, 1, 11), {})
        closed = art_exhibition("https://museum.example/", [page], date(2027, 1, 12), {})
        self.assertIn("Last entry 16:30", opened.hours_note)
        self.assertIn("closed", closed.reason)

    def test_unrecognized_page_is_explicitly_provisional(self):
        place = SimpleNamespace(source_url="https://www.openstreetmap.org/node/1")
        registry = OfficialVenues({
            place.source_url: {"reader": "science_calendar", "url": "https://museum.example/"},
        })
        day = date(2027, 1, 11)
        with patch.object(registry, "page", return_value="<h1>Schedule redesigned</h1>"):
            result = registry.check(place, [day], {})[day]
        self.assertTrue(result.fallback)
        self.assertIsNone(result.hours_note)
