import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

import main
from travel_ai.database.memory import load_genome, save_genome
from travel_ai.personality import plan_preferences, preference_exclusion, update_personality
from types import SimpleNamespace


class PersonalityTests(TestCase):
    def test_save_updates_planner_preferences_and_preserves_trip_fields(self):
        with TemporaryDirectory() as directory, patch.dict(os.environ, {
            "TRAVELAI_GENOME_PATH": str(Path(directory) / "profile.json"),
        }):
            save_genome({"days": 3, "budget": "INR 25000", "interests": ["culture"], "travel_style": "balanced"})
            result = update_personality({"pace": "relaxed", "interests": ["nature", "food", "nature"]})
            self.assertEqual(result["interests"], ["nature", "food"])
            self.assertEqual(load_genome()["travel_style"], "relaxed")
            self.assertEqual(load_genome()["budget"], "INR 25000")

    def test_trip_override_is_scoped_and_explicit_empty_lists_clear_defaults(self):
        profile = {"interests": ["culture"], "pace": "balanced", "dislikes": ["historic site"]}
        trip = plan_preferences(profile, {"pace": "relaxed", "dislikes": [], "dietary": ["vegetarian"]})
        self.assertEqual(trip["interests"], ["culture"])
        self.assertEqual(trip["dislikes"], [])
        self.assertEqual(trip["pace"], "relaxed")
        self.assertEqual(profile["dislikes"], ["historic site"])
        self.assertEqual(profile["pace"], "balanced")
        with self.assertRaises(ValueError):
            plan_preferences(profile, {"budget": 5000})

    def test_dietary_needs_filter_food_only_and_wheelchair_evidence_is_required(self):
        prefs = plan_preferences({}, {"dietary": ["vegetarian"], "accessibility": ["wheelchair"],
                                     "dislikes": ["historic site"]})
        self.assertIsNone(preference_exclusion(SimpleNamespace(category="museum or gallery", wheelchair="yes"), prefs))
        restaurant = SimpleNamespace(category="restaurant", wheelchair="yes", dietary=("vegan",))
        self.assertIn("dietary", preference_exclusion(restaurant, prefs))
        restaurant.dietary = ("vegan", "vegetarian")
        self.assertIsNone(preference_exclusion(restaurant, prefs))
        restaurant.wheelchair = None
        self.assertIn("not recorded", preference_exclusion(restaurant, prefs))
        self.assertIn("avoid", preference_exclusion(SimpleNamespace(category="historic site"), prefs))
