from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import Mock

import main
from travel_ai.discovery import Destination
from travel_ai.lodging import find_stays, parse_anchors
from travel_ai.personality import plan_preferences


def property_at(name, latitude, *, kind="hotel", wheelchair="yes", website=None):
    return SimpleNamespace(
        name=name, latitude=latitude, longitude=135.5, lodging_type=kind,
        wheelchair=wheelchair, inactive=False, access=None, address=None, website=website,
        source_url="https://www.openstreetmap.org/node/" + name,
    )


class LodgingTests(TestCase):
    def test_stays_honor_type_and_access_and_rank_near_itinerary(self):
        destination = Destination("City", "City, Country", 35, 135.5, 1)
        discovery = Mock()
        discovery.nearby.return_value = [
            property_at("NearCenter", 35.001),
            property_at("NearPlan", 35.02, website="https://hotel.example/"),
            property_at("Hostel", 35.021, kind="hostel"),
            property_at("UnknownAccess", 35.022, wheelchair=None),
        ]
        profile = plan_preferences({}, {"lodging": ["hotel"], "accessibility": ["wheelchair"]})
        result = find_stays(destination, discovery, profile, parse_anchors([{"lat": 35.021, "lon": 135.5}]))
        self.assertEqual([stay["name"] for stay in result["stays"]], ["NearPlan", "NearCenter"])
        self.assertEqual(result["stays"][0]["website"], "https://hotel.example/")
        self.assertEqual(discovery.nearby.call_args.kwargs["lodging_types"], ["hotel"])

    def test_lodging_links_require_a_web_url(self):
        discovery = Mock()
        discovery.nearby.return_value = [property_at("Hotel", 35, website="javascript:alert(1)")]
        destination = Destination("City", "City, Country", 35, 135.5, 1)
        result = find_stays(destination, discovery, plan_preferences({}), [])
        self.assertIsNone(result["stays"][0]["website"])
