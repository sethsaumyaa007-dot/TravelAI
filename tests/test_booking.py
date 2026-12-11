from unittest import TestCase
from unittest.mock import patch

import main
from travel_ai.booking import BookingDemand
from travel_ai.discovery import DiscoveryUnavailable
from travel_ai.trip_prompt import asks_for_whole_region, parse_prompt


class BookingReviewTests(TestCase):
    source = "https://www.openstreetmap.org/node/1"

    def stay(self):
        return {"source": self.source, "adults": 2, "country": "IN",
                "checkin": "2027-01-09", "checkout": "2027-01-11"}

    def test_unconfigured_provider_returns_no_quote(self):
        booking = BookingDemand(None, None, {})
        with patch("travel_ai.booking.requests.post") as post:
            with self.assertRaisesRegex(DiscoveryUnavailable, "not configured"):
                booking.quote(self.stay())
            post.assert_not_called()

    def test_review_refreshes_offer_and_never_creates_an_order(self):
        booking = BookingDemand("fixture", "100", {self.source: 12})
        price = {"accommodation_currency": 123}
        products = [{"id": "room-a", "price": {"total": price}}]
        currency = {"accommodation": "JPY"}
        availability = [{"id": 12, "currency": currency, "products": products}]
        preview = {"order_token": "private", "accommodation": {
            "price": {"total": price}, "currency": currency, "products": products,
        }}
        with patch.object(booking, "_post", side_effect=[availability, preview]) as post:
            result = booking.quote({**self.stay(), "offer": "room-a"})
        self.assertEqual(result["review"]["total"], {"amount": 123, "currency": "JPY"})
        self.assertNotIn("order_token", result)
        self.assertEqual([call.args[0] for call in post.call_args_list],
                         ["/accommodations/search", "/orders/preview"])

    def test_prompt_extracts_stay_city_and_duration(self):
        self.assertEqual(parse_prompt("Plan a trip to Osaka, Japan for 3 days"), ("Osaka, Japan", 3, False))
        self.assertEqual(parse_prompt("Europe tour"), ("Europe", None, True))
        self.assertTrue(asks_for_whole_region("full kerela"))
