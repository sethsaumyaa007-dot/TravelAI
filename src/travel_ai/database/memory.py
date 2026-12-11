import json
import logging
import os
from pathlib import Path
from tempfile import NamedTemporaryFile

GENOME_PATH = Path(__file__).with_name("genome.json")
logger = logging.getLogger(__name__)


def load_genome():
    path = Path(os.environ.get("TRAVELAI_GENOME_PATH", GENOME_PATH))
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}
    except (OSError, ValueError) as exc:
        raise RuntimeError(f"Could not read traveler profile at {path}") from exc
    if not isinstance(data, dict):
        raise RuntimeError(f"Traveler profile at {path} must be a JSON object")
    return data


def save_genome(data):
    path = Path(os.environ.get("TRAVELAI_GENOME_PATH", GENOME_PATH))
    temporary_path = None
    try:
        with NamedTemporaryFile(
            mode="w", encoding="utf-8", dir=path.parent, delete=False
        ) as temporary:
            temporary_path = Path(temporary.name)
            json.dump(data, temporary, indent=2, ensure_ascii=False)
            temporary.write("\n")
            temporary.flush()
            os.fsync(temporary.fileno())
        temporary_path.replace(path)
    finally:
        if temporary_path is not None:
            try:
                temporary_path.unlink(missing_ok=True)
            except OSError:
                logger.warning("Could not remove temporary traveler profile")
