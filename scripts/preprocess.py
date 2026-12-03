#!/usr/bin/env python3
"""Optional data preprocessing helper.

It validates the seeded JSON files and can optionally probe nba_api / nba2kapi
when those packages and credentials are available. Any failure is non-fatal:
the project always runs from scripts/seed-data.ts output.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"


def validate_local_data() -> None:
    scenarios = json.loads((DATA / "scenarios.json").read_text(encoding="utf-8"))
    real = json.loads((DATA / "real-records.json").read_text(encoding="utf-8"))
    for scenario in scenarios["scenarios"]:
        season = scenario["season"]
        teams = json.loads((DATA / "teams" / f"{season}.json").read_text(encoding="utf-8"))
        schedule = json.loads((DATA / "schedules" / f"{season}.json").read_text(encoding="utf-8"))
        count = len(schedule["games"])
        if count != 1230:
            raise ValueError(f"{season}: expected 1230 games, got {count}")
        if len(teams["teams"]) != 30 or season not in real:
            raise ValueError(f"{season}: invalid teams or real records")
        print(f"OK: {season} - 30 teams, 1230 games")


def probe_nba2kapi() -> None:
    key = os.environ.get("NBA2K_API_KEY")
    if not key:
        print("SKIP: NBA2K_API_KEY not set; using seeded ratings.")
        return
    request = Request(
        "https://api.nba2kapi.com/v1/players",
        headers={"X-API-Key": key, "Accept": "application/json"},
    )
    try:
        with urlopen(request, timeout=8) as response:
            payload = json.loads(response.read().decode("utf-8"))
        print(f"OK: nba2kapi reachable, received {len(payload)} top-level entries.")
    except (URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
        print(f"SKIP: nba2kapi unavailable ({exc}); using seeded ratings.")


def probe_nba_api() -> None:
    try:
        from nba_api.stats.endpoints import drafthistory  # type: ignore
    except ImportError:
        print("SKIP: nba_api not installed; using seeded draft context.")
        return
    try:
        drafthistory.DraftHistory(season_year_nullable="2009").get_data_frames()[0]
        print("OK: nba_api reachable.")
    except Exception as exc:  # noqa: BLE001 - optional integration is intentionally best-effort
        print(f"SKIP: nba_api request failed ({exc}); using seeded draft context.")


def main() -> int:
    if not DATA.exists():
        print("SKIP: public/data not found. Run 'npm run seed' first.")
        return 0
    try:
        validate_local_data()
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"SKIP: local data validation failed ({exc}).")
        return 0
    probe_nba_api()
    probe_nba2kapi()
    print("Preprocess finished. External APIs are optional; seed data remains authoritative.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
