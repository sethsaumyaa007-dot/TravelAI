import logging
import re
import sys
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "src"))

from travel_ai.database.memory import load_genome, save_genome
from travel_ai.dashboard import serve
from travel_ai.discovery_cli import discover
from travel_ai.ollama import GenerationUnavailable, OllamaClient

logger = logging.getLogger(__name__)


# -------------------------
# EXTRACTION
# -------------------------

AMOUNT = r"(?:[₹$€£]\s*)?\d+(?:,\d{2,3})*(?:\.\d+)?(?:\s*(?:lakh|crore|k)\b)?"
CURRENCY = r"(?:₹|\$|€|£|INR\b|USD\b|EUR\b|GBP\b)"
BUDGET = rf"(?:{CURRENCY}\s*)?{AMOUNT}(?:\s*(?:INR|USD|EUR|GBP)\b)?"


def extract_budget(text, *, awaiting_budget=False):
    match = re.search(
        rf"\bbudget\s*(?:is\s+|of\s+|:\s*)?({BUDGET})(?!\d|[,.]\d|\s*days?\b)",
        text,
        re.IGNORECASE,
    ) or re.search(rf"{CURRENCY}\s*{AMOUNT}", text, re.IGNORECASE)
    if match:
        return (match.group(1) if match.lastindex else match.group()).strip()
    if awaiting_budget and re.fullmatch(BUDGET, text.strip(), re.IGNORECASE):
        return text.strip()
    return None


def extract_days(text, *, awaiting_days=False):
    match = re.search(r'(?<![\d.,-])([1-9]\d{0,2})\s*days?\b', text.lower())
    if match:
        return int(match.group(1))
    if awaiting_days and re.fullmatch(r"[1-9]\d{0,2}", text.strip()):
        return int(text.strip())
    return None


def extract_interests(text):
    keywords = ["beach", "beaches", "nightlife", "food", "culture"]
    return [w for w in keywords if w in text.lower()]


# -------------------------
# CONTROLLED ITINERARY BUILDER
# -------------------------

PLACES = [
    "Baga Beach", "Calangute Beach", "Anjuna Beach", "Vagator Beach",
    "Fort Aguada", "Chapora Fort",
    "Basilica of Bom Jesus", "Se Cathedral",
    "Dudhsagar Falls", "Panaji", "Old Goa", "Candolim"
]


def pick_place(genome, remaining, slot, generate):
    prompt = f"""
Suggest ONE place in Goa for {slot}.
Pick ONLY from this list:
{", ".join(remaining)}

User interests: {genome.get("interests")}
Travel style: {genome.get("travel_style")}

Return ONLY the place name. Nothing else.
"""

    response = generate(prompt).strip().casefold()

    for place in remaining:
        if place.casefold() == response:
            return place

    return remaining[0]


def generate_itinerary(genome, generate):
    days = genome.get("days", 3)

    used = set()
    itinerary = []

    for d in range(1, days + 1):
        day_text = f"Day {d}:\n"

        for slot in ["Morning", "Afternoon", "Evening"]:

            remaining = [p for p in PLACES if p not in used]

            # if all used, allow reuse (but still controlled)
            if not remaining:
                remaining = PLACES

            place = remaining[0]
            if generate is not None:
                try:
                    place = pick_place(genome, remaining, slot, generate)
                except GenerationUnavailable as exc:
                    logger.warning("Ollama unavailable. Using the Goa demo list (%s).", exc)
                    generate = None
            used.add(place)

            day_text += f"- {slot}: Visit {place}\n"

        itinerary.append(day_text)

    return "\n".join(itinerary)


# -------------------------
# USER FLOW
# -------------------------

QUESTIONS = {
    "budget": "What is your budget?",
    "interests": "What do you like? For example, beaches, nightlife, food, or culture.",
    "days": "How many days?",
}


def main():
    load_dotenv(ROOT / ".env")
    logging.basicConfig(level=logging.WARNING)
    try:
        genome = load_genome()
    except RuntimeError as exc:
        logger.error("%s", exc)
        return 1
    client = OllamaClient()
    pending_field = None

    print("TravelAI | Goa itinerary demo. Type 'exit' to quit.\n")

    while True:
        try:
            user_input = input("You: ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            break

        if user_input.lower() == "exit":
            break

        # extract info
        if (b := extract_budget(user_input, awaiting_budget=pending_field == "budget")):
            genome["budget"] = b

        if (d := extract_days(user_input, awaiting_days=pending_field == "days")):
            genome["days"] = d

        interests = extract_interests(user_input)
        if interests:
            genome["interests"] = list(dict.fromkeys(genome.get("interests", []) + interests))

        if "relax" in user_input.lower():
            genome["travel_style"] = "relaxed"

        if not genome.get("travel_style"):
            genome["travel_style"] = "balanced"

        try:
            save_genome(genome)
        except OSError as exc:
            logger.error("Could not save traveler profile: %s", exc)
            return 1

        pending_field = next((field for field in QUESTIONS if not genome.get(field)), None)
        if pending_field:
            print("\nAI:", QUESTIONS[pending_field], "\n")
            continue

        # generate itinerary (NEW SYSTEM)
        reply = generate_itinerary(genome, client.generate)

        print("\nAI:\n")
        print(reply)
        print()


if __name__ == "__main__":
    if sys.argv[1:2] == ["dashboard"]:
        load_dotenv(ROOT / ".env")
        raise SystemExit(serve(sys.argv[2:], ROOT / "frontend"))
    if sys.argv[1:2] == ["discover"]:
        load_dotenv(ROOT / ".env")
        raise SystemExit(discover(sys.argv[2:]))
    raise SystemExit(main())
