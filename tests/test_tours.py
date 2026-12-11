import json
import unittest
from pathlib import Path
from unittest.mock import Mock

from travel_ai.discovery import Destination, DiscoveryUnavailable
from travel_ai.tours import plan_tour
from travel_ai.trip_prompt import parse_prompt


class TourTests(unittest.TestCase):
    def setUp(self):
        config = Path(__file__).resolve().parents[1] / "config" / "tours.json"
        self.templates = json.loads(config.read_text(encoding="utf-8"))

    def test_kerala_preserves_the_rail_gap_when_road_provider_fails(self):
        router = Mock()
        router.driving_times.side_effect = DiscoveryUnavailable("Offline")
        query, days, _ = parse_prompt("full Kerala tour for 8 days")
        tour = plan_tour(query, days, self.templates, None, router)["tour"]
        self.assertEqual(len(tour["bases"]), 6)
        self.assertEqual(tour["bases"][-1]["lastDay"], 8)
        to_munnar = tour["legs"][1]
        self.assertIsNone(to_munnar["modes"]["train"]["minutes"])
        self.assertEqual(to_munnar["modes"]["car"]["note"], "Published drive estimate")
        self.assertEqual(to_munnar["recommendation"], "car")

    def test_custom_order_uses_routed_car_time_and_keeps_transit_unknown(self):
        discovery = Mock()
        discovery.search.side_effect = [
            [Destination("Kochi", "Kochi, India", 9.97, 76.28, 1)],
            [Destination("Munnar", "Munnar, India", 10.09, 77.06, 2)],
        ]
        router = Mock()
        router.driving_times.return_value = [7501]
        tour = plan_tour("Kochi, India → Munnar, India", None, {}, discovery, router)["tour"]
        self.assertEqual([base["name"] for base in tour["bases"]], ["Kochi", "Munnar"])
        modes = tour["legs"][0]["modes"]
        self.assertEqual(modes["car"]["minutes"], 126)
        self.assertIsNone(modes["bus"]["minutes"])
