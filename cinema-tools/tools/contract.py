"""Shared rehearsal result contract. Times are milliseconds on the viewer performance.timeOrigin axis."""
import json
from pathlib import Path

def validate(result):
    assert result["schema"] == 1
    for key in ("run","session","build","event","quality","fixture","checks","trace","errors","artifacts","markers"):
        assert key in result, key
    assert all(v in ("passed","failed","blocked","untested") for v in result["checks"].values())
    seen = set()
    prev = -1
    for cue in result["markers"]:
        assert cue["id"] and cue["id"] not in seen and cue["label"]
        assert cue["seconds"] >= prev and cue["seconds"] >= 0
        seen.add(cue["id"])
        prev = cue["seconds"]
    return result

if __name__ == "__main__":
    validate(json.loads(Path(__file__).with_name("example.json").read_text()))
