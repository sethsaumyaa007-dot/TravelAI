"""Read-only Booking.com Demand API quotes and order review."""

from datetime import date
from math import isfinite
import re

import requests

from travel_ai.discovery import DiscoveryUnavailable


def stay_details(data):
    try:
        checkin, checkout = (date.fromisoformat(data[key]) for key in ("checkin", "checkout"))
        adults, country = data["adults"], data["country"]
    except (KeyError, TypeError, ValueError) as exc:
        raise ValueError("Enter valid check-in, check-out, and guest details.") from exc
    if not 1 <= (checkout - checkin).days <= 90:
        raise ValueError("Choose a stay of 1–90 nights with checkout after check-in.")
    if type(adults) is not int or not 1 <= adults <= 6:
        raise ValueError("Select 1–6 adults for the room.")
    if not isinstance(country, str) or not re.fullmatch("[A-Za-z]{2}", country):
        raise ValueError("Enter the booker's two-letter country code.")
    return {
        "checkin": checkin.isoformat(), "checkout": checkout.isoformat(),
        "booker": {"country": country.lower(), "platform": "desktop"},
        "guests": {"number_of_adults": adults, "number_of_rooms": 1},
    }


def money(value, currencies):
    if not isinstance(value, dict) or not isinstance(currencies, dict):
        return None
    for key in ("booker", "accommodation"):
        amount, currency = value.get(key + "_currency"), currencies.get(key)
        if type(amount) in (int, float) and isfinite(amount) and amount >= 0 and isinstance(currency, str):
            return {"amount": amount, "currency": currency}
    return None


class BookingDemand:
    root = "https://demandapi.booking.com/3.2"

    def __init__(self, token, affiliate_id, properties):
        self.token = token
        self.affiliate_id = affiliate_id
        self.properties = properties

    @property
    def enabled(self):
        return bool(self.token and self.affiliate_id)

    def _post(self, operation, payload):
        if not self.enabled:
            raise DiscoveryUnavailable("Live supplier access is not configured. No prices or rooms were returned.")
        try:
            response = requests.post(
                self.root + operation, json=payload, allow_redirects=False, timeout=(5, 20),
                headers={"Authorization": "Bearer " + self.token, "X-Affiliate-Id": self.affiliate_id},
            )
            if response.status_code != 200:
                raise DiscoveryUnavailable(f"The booking provider returned HTTP {response.status_code}.")
            data = response.json()["data"]
        except (requests.RequestException, ValueError, KeyError, TypeError) as exc:
            raise DiscoveryUnavailable("The booking provider did not return a usable response.") from exc
        return data

    def quote(self, data):
        stay = stay_details(data)
        if not self.enabled:
            raise DiscoveryUnavailable("Live supplier access is not configured. No prices or rooms were returned.")
        source = data.get("source")
        property_id = self.properties.get(source) if isinstance(source, str) else None
        if type(property_id) is not int or property_id < 1:
            raise DiscoveryUnavailable("This map listing has no verified supplier property ID.")
        results = self._post("/accommodations/search", {
            **stay, "accommodations": [property_id], "extras": ["products", "extra_charges"],
        })
        if not isinstance(results, list):
            raise DiscoveryUnavailable("The supplier availability response was incomplete.")
        found = next((entry for entry in results if isinstance(entry, dict) and entry.get("id") == property_id), {})
        products = found.get("products") or []
        offers = [
            {"id": product["id"], "total": money(product.get("price", {}).get("total"), found.get("currency"))}
            for product in products if isinstance(product, dict) and isinstance(product.get("id"), str)
        ]
        selection = data.get("offer")
        if selection is None:
            return {"offers": offers}
        if not any(offer["id"] == selection for offer in offers):
            raise DiscoveryUnavailable("The selected room offer is no longer available. Check rooms again.")
        preview = self._post("/orders/preview", {
            "accommodation": {
                "id": property_id, "checkin": stay["checkin"], "checkout": stay["checkout"], "booker": stay["booker"],
                "products": [{"id": selection, "allocation": {
                    "number_of_adults": stay["guests"]["number_of_adults"], "children": [],
                }}],
            },
        })
        if not isinstance(preview, dict) or not isinstance(preview.get("accommodation"), dict):
            raise DiscoveryUnavailable("The supplier did not return a booking review.")
        room = preview["accommodation"]
        products = room.get("products") or []
        selected = next((item for item in products if isinstance(item, dict) and item.get("id") == selection), None)
        if selected is None:
            raise DiscoveryUnavailable("The supplier review did not include the selected room.")
        currency = room.get("currency")
        payment = room.get("general_policies", {}).get("payment") or {}
        return {
            "review": {
                "total": money(room.get("price", {}).get("total"), currency),
                "payment": [
                    {"timing": timing, "date": entry.get("at"), "price": money(entry.get("price"), currency)}
                    for timing, option in payment.items() if isinstance(option, dict)
                    for entry in option.get("dates", []) if isinstance(entry, dict)
                ],
                "cancellation": [
                    {"from": entry.get("from"), "price": money(entry.get("price"), currency)}
                    for entry in selected.get("policies", {}).get("cancellation", []) if isinstance(entry, dict)
                ],
                "occupancyMismatch": bool(selected.get("occupancy_mismatch")),
            },
        }
