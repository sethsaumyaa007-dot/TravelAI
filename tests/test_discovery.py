from contextlib import redirect_stdout
from io import StringIO
import os
from unittest import TestCase
from unittest.mock import Mock, patch

import main
from travel_ai.discovery import Destination, DestinationDiscovery, DiscoveryUnavailable


def reply(payload, *, status=200, headers=None):
    response = Mock(status_code=status, headers=headers or {})
    response.json.return_value = payload
    return response


KYOTO = {
    "id": 1857910,
    "name": "Kyoto",
    "country": "Japan",
    "latitude": 35.0211,
    "longitude": 135.7538,
}
MUSEUM = {
    "type": "way",
    "id": 42,
    "center": {"lat": 35.02, "lon": 135.75},
    "tags": {"name": "Fixture Museum", "tourism": "museum", "opening_hours": "Tu-Su 09:00-17:00"},
}


class DiscoveryTests(TestCase):
    def test_cli_shows_place_provenance_and_unverified_hours(self):
        responses = [reply({"results": [KYOTO]}), reply({"elements": [MUSEUM, MUSEUM]})]
        output = StringIO()
        with (
            patch.dict(os.environ, {"TRAVELAI_OVERPASS_URL": "https://overpass.example/api"}),
            patch("travel_ai.discovery.requests.get", side_effect=responses) as get,
            redirect_stdout(output),
        ):
            self.assertEqual(main.discover(["Kyoto, Japan", "--select", "1"]), 0)
        self.assertEqual(output.getvalue().count("Fixture Museum"), 1)
        self.assertIn("https://www.openstreetmap.org/way/42", output.getvalue())
        self.assertIn("Mapped hours (unverified)", output.getvalue())
        self.assertIn("around:5000,35.021100,135.753800", get.call_args.kwargs["params"]["data"])

    def test_ambiguous_destination_requires_selection_before_place_lookup(self):
        output = StringIO()
        other = {**KYOTO, "id": 2, "name": "Other Kyoto"}
        with (
            patch("travel_ai.discovery.requests.get", return_value=reply({"results": [KYOTO, other]})) as get,
            patch("sys.stdin.isatty", return_value=False),
            redirect_stdout(output),
        ):
            self.assertEqual(main.discover(["Kyoto"]), 0)
        get.assert_called_once()
        self.assertIn("2. Other Kyoto", output.getvalue())

    def test_cache_reuses_normalized_query_and_honors_provider_cooldown(self):
        responses = [reply({"results": [KYOTO]}), reply({}, status=429, headers={"Retry-After": "90"})]
        service = DestinationDiscovery()
        clock = Mock(return_value=100)
        with (
            patch("travel_ai.discovery.monotonic", clock),
            patch("travel_ai.discovery.requests.get", side_effect=responses) as get,
        ):
            self.assertEqual(service.search("Kyoto"), service.search("  Kyoto  "))
            with self.assertRaisesRegex(DiscoveryUnavailable, "cooling down"):
                service.search("Paris")
            clock.return_value = 103
            with self.assertRaisesRegex(DiscoveryUnavailable, "rate limiting"):
                service.search("Paris")
            clock.return_value = 190
            with self.assertRaisesRegex(DiscoveryUnavailable, "cooling down"):
                service.search("Paris")
        self.assertEqual(get.call_count, 2)

    def test_partial_provider_response_is_not_used(self):
        service = DestinationDiscovery(overpass_url="https://overpass.example/api")
        destination = Destination("Kyoto", "Kyoto, Japan", 35.0211, 135.7538, 1857910)
        with patch(
            "travel_ai.discovery.requests.get",
            return_value=reply({"remark": "timed out", "elements": [MUSEUM]}),
        ):
            with self.assertRaisesRegex(DiscoveryUnavailable, "incomplete response"):
                service.nearby(destination)

    def test_empty_lookup_has_distinct_outcome(self):
        service = DestinationDiscovery()
        with patch("travel_ai.discovery.requests.get", return_value=reply({})):
            self.assertEqual(service.search("Unmatched locality"), [])

    def test_plan_uses_saved_preferences_and_groups_nearby_places(self):
        historic = {
            "type": "node", "id": 13, "lat": 35.04, "lon": 135.77,
            "tags": {"name": "Fixture Heritage Site", "historic": "castle", "heritage": "2"},
        }
        nearby = {
            "type": "node", "id": 14, "lat": 35.041, "lon": 135.77,
            "tags": {"name": "Fixture Temple", "amenity": "place_of_worship"},
        }
        cafe = {
            "type": "node", "id": 15, "lat": 35.0211, "lon": 135.7538,
            "tags": {"name": "Fixture Cafe", "amenity": "cafe"},
        }
        profile = {"interests": ["culture"], "days": 2, "travel_style": "relaxed"}
        elements = [MUSEUM, historic, nearby, cafe, MUSEUM]
        output = StringIO()
        with (
            patch.dict(os.environ, {"TRAVELAI_OVERPASS_URL": "https://overpass.example/api"}),
            patch("travel_ai.discovery_cli.load_genome", return_value=profile),
            patch("travel_ai.discovery.requests.get", side_effect=[
                reply({"results": [KYOTO]}), reply({"elements": elements}),
            ]) as get,
            redirect_stdout(output),
        ):
            self.assertEqual(main.discover(["Kyoto", "--plan"]), 0)
        query = get.call_args.kwargs["params"]["data"]
        self.assertIn("place_of_worship", query)
        self.assertNotIn("cafe", query)
        text = output.getvalue()
        first_day, second_day = text.split("Day 2")
        self.assertIn("2 days · relaxed pace · interests: culture", first_day)
        self.assertLess(first_day.index("Fixture Heritage Site"), first_day.index("Fixture Temple"))
        self.assertNotIn("Fixture Cafe", text)
        self.assertEqual(text.count("Fixture Museum"), 1)
        self.assertIn("Fixture Museum", second_day)
