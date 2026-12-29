import json
from functools import lru_cache
from pathlib import Path
from typing import Any


@lru_cache(maxsize=1)
def load_destinations() -> list[dict[str, Any]]:
    path = Path(__file__).resolve().parents[1] / "data" / "destinations.json"
    return json.loads(path.read_text(encoding="utf-8"))

