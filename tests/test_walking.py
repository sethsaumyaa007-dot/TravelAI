import json
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from main import ROOT  # Make the src layout importable in the local test runner.
from travel_ai.discovery import DiscoveryUnavailable
from travel_ai.walking import WalkingRouter, decode_shape, group_walkable_days


class WalkingTests(TestCase):
    def test_shapes_preserve_each_leg_and_decode_precision_six(self):
        router = WalkingRouter("https://routing.example")
        with patch.object(router.routes, "get", return_value=([{"shape": "??AC"}], None)) as get:
            self.assertEqual(router.paths([(0, 0), (0.000001, 0.000002)]), [
                [(0, 0), (0.000001, 0.000002)],
            ])
        payload = json.loads(get.call_args.args[0]["json"])
        self.assertEqual(payload["costing"], "pedestrian")
        self.assertEqual(get.call_args.kwargs["items_key"], "trip.legs")

    def test_missing_and_truncated_shapes_raise(self):
        for shape in (None, "??AC_"):
            with self.subTest(shape=shape), self.assertRaises(DiscoveryUnavailable):
                decode_shape(shape)

    def test_matrix_requests_pedestrian_costing_and_keeps_direction(self):
        places = [
            SimpleNamespace(latitude=35.01, longitude=135.75),
            SimpleNamespace(latitude=35.02, longitude=135.76),
        ]
        router = WalkingRouter("https://routing.example/")
        rows = [[{"time": 0}, {"time": 74}], [{"time": 82}, {"time": 0}]]
        with patch.object(router.http, "get", return_value=(rows, None)) as get:
            self.assertEqual(router.matrix(places), [[0, 74], [82, 0]])
        query = json.loads(get.call_args.args[0]["json"])
        self.assertEqual(query["costing"], "pedestrian")
        self.assertEqual(query["sources"], query["targets"])

    def test_grouping_uses_routed_times_and_skips_unreachable_stops(self):
        matrix = [
            [0, 900, 30, None],
            [900, 0, 700, 90],
            [40, 720, 0, 1900],
            [None, 110, 1900, 0],
        ]
        self.assertEqual(group_walkable_days(matrix, 2, 2), [[0, 2], [1, 3]])
