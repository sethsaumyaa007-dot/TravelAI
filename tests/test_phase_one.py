from contextlib import redirect_stdout
from io import StringIO
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch

import main
from travel_ai.database.memory import load_genome, save_genome
from travel_ai.ollama import GenerationUnavailable, OllamaClient


class InterviewTests(unittest.TestCase):
    def test_extract_duration_and_budget_from_same_message(self):
        message = "I want to visit Japan for 8 days. My budget is ₹1.5 lakh."
        self.assertEqual(main.extract_days(message), 8)
        self.assertEqual(main.extract_budget(message), "₹1.5 lakh")

    def test_duration_does_not_overwrite_budget(self):
        self.assertIsNone(main.extract_budget("8 days", awaiting_budget=True))
        self.assertIsNone(main.extract_budget("budget 12 days"))
        self.assertIsNone(main.extract_budget("8"))
        self.assertIsNone(main.extract_days("8", awaiting_days=False))
        self.assertEqual(main.extract_days("8", awaiting_days=True), 8)
        self.assertEqual(main.extract_budget("25k", awaiting_budget=True), "25k")

    def test_cli_preserves_budget_across_clarification_turns(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "genome.json"
            output = StringIO()
            with (
                patch.dict(os.environ, {"TRAVELAI_GENOME_PATH": str(path)}),
                patch("builtins.input", side_effect=["food", "₹25,000", "2", "exit"]),
                patch.object(OllamaClient, "generate", return_value="Panaji"),
                redirect_stdout(output),
            ):
                self.assertIsNone(main.main())
                profile = load_genome()
        self.assertEqual(profile["budget"], "₹25,000")
        self.assertEqual(profile["days"], 2)
        self.assertEqual(profile["interests"], ["food"])
        self.assertIn("What is your budget?", output.getvalue())
        self.assertIn("How many days?", output.getvalue())
        self.assertEqual(output.getvalue().count("Visit "), 6)


class ProviderTests(unittest.TestCase):
    def test_configuration_is_used_for_generation(self):
        response = Mock()
        response.json.return_value = {"response": " Panaji "}
        env = {"OLLAMA_HOST": "http://ollama:11434/", "OLLAMA_MODEL": "test-model"}
        with patch.dict(os.environ, env), patch(
            "travel_ai.ollama.requests.post", return_value=response
        ) as post:
            self.assertEqual(OllamaClient().generate("choose"), "Panaji")
        response.raise_for_status.assert_called_once()
        post.assert_called_once_with(
            "http://ollama:11434/api/generate",
            json={"model": "test-model", "prompt": "choose", "stream": False},
            timeout=(3, 30),
        )

    def test_provider_outage_only_attempts_once_per_plan(self):
        generate = Mock(side_effect=GenerationUnavailable("timed out"))
        with self.assertLogs("main", level="WARNING"):
            itinerary = main.generate_itinerary({"days": 2}, generate)
        generate.assert_called_once()
        self.assertEqual(itinerary.count("Visit "), 6)


class ProfileTests(unittest.TestCase):
    def test_round_trip_preserves_existing_fields(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "genome.json"
            profile = {"budget": "₹1.5 lakh", "days": 8, "food_preference": None}
            with patch.dict(os.environ, {"TRAVELAI_GENOME_PATH": str(path)}):
                self.assertEqual(load_genome(), {})
                save_genome(profile)
                self.assertEqual(load_genome(), profile)
                with self.assertRaises(TypeError):
                    save_genome({"interests": object()})
                self.assertEqual(load_genome(), profile)
            self.assertEqual(list(Path(directory).iterdir()), [path])

    def test_invalid_profile_stays_on_disk(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "genome.json"
            path.write_text("{", encoding="utf-8")
            with patch.dict(os.environ, {"TRAVELAI_GENOME_PATH": str(path)}):
                with self.assertRaisesRegex(RuntimeError, "Could not read"):
                    load_genome()
            self.assertEqual(path.read_text(encoding="utf-8"), "{")
