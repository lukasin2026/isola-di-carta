#!/usr/bin/env python3
"""
Analyze Yumo's learning progress from exported Google Sheets analytics (.xlsx)
against all built-in + generated seasons in Isola di Carta.

Usage:
  python3 scripts/check_progress.py [/tmp/yumo/analytics.xlsx] [--threshold 80]
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any

import openpyxl

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_XLSX = Path("/tmp/yumo/analytics.xlsx")
SCHOOL_SUBJECTS = ("antologia", "epica", "storia", "scienze")


def as_bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    if isinstance(value, str):
        return value.strip().lower() in {"true", "1", "yes", "si", "sì"}
    return False


def as_float(value: Any) -> float | None:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def load_manifest() -> dict[str, Any]:
    proc = subprocess.run(
        ["node", "scripts/season-tools.mjs", "manifest"],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


def load_attempts(xlsx_path: Path) -> list[dict[str, Any]]:
    wb = openpyxl.load_workbook(xlsx_path, data_only=True, read_only=True)
    if "Attempts" not in wb.sheetnames:
        raise SystemExit(f"Sheet 'Attempts' not found in {xlsx_path}. Sheets: {wb.sheetnames}")

    ws = wb["Attempts"]
    rows_iter = ws.iter_rows(values_only=True)
    try:
        raw_header = next(rows_iter)
    except StopIteration:
        return []

    headers = [str(col).strip() if col is not None else "" for col in raw_header]
    attempts: list[dict[str, Any]] = []
    for row in rows_iter:
        if not row or all(cell is None or cell == "" for cell in row):
            continue
        record = {
            headers[idx]: row[idx] if idx < len(row) else None
            for idx in range(len(headers))
            if headers[idx]
        }
        quest_id = str(record.get("questId") or "").strip()
        if not quest_id:
            continue
        record["questId"] = quest_id
        attempts.append(record)
    wb.close()
    return attempts


def summarize_attempts(
    rows: list[dict[str, Any]],
    group_fn,
) -> dict[str, dict[str, Any]]:
    buckets: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in rows:
        key = group_fn(row)
        if key:
            buckets[key].append(row)

    summary: dict[str, dict[str, Any]] = {}
    for key, items in sorted(buckets.items()):
        total = len(items)
        first_try = sum(1 for item in items if as_bool(item.get("firstTrySuccess")))
        hint_used = sum(1 for item in items if as_bool(item.get("usedChineseHint")))
        thinking_vals = [
            val
            for val in (as_float(item.get("thinkingTimeMs")) for item in items)
            if val is not None and val > 0
        ]
        summary[key] = {
            "attempts": total,
            "firstTryCount": first_try,
            "firstTryRatePct": round(first_try / total * 100, 1) if total else 0.0,
            "hintCount": hint_used,
            "hintRatePct": round(hint_used / total * 100, 1) if total else 0.0,
            "avgThinkingTimeMs": round(sum(thinking_vals) / len(thinking_vals))
            if thinking_vals
            else None,
        }
    return summary


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Compute season completion and skill/subject analytics for Isola di Carta."
    )
    parser.add_argument(
        "xlsx",
        nargs="?",
        default=str(DEFAULT_XLSX),
        help=f"Path to exported Yumo_Learning_Analytics.xlsx (default: {DEFAULT_XLSX})",
    )
    parser.add_argument(
        "--threshold",
        type=float,
        default=80.0,
        help="Completion percentage threshold to trigger Season N+1 generation (default: 80.0)",
    )
    args = parser.parse_args()

    xlsx_path = Path(args.xlsx)
    if not xlsx_path.exists():
        print(json.dumps({"error": f"Analytics file not found: {xlsx_path}"}), file=sys.stderr)
        return 1

    manifest = load_manifest()
    attempts = load_attempts(xlsx_path)

    quest_meta: dict[str, dict[str, Any]] = {}
    for season in manifest.get("seasons", []):
        for q in season.get("quests", []):
            quest_meta[q["id"]] = {
                **q,
                "seasonId": season["id"],
                "seasonNumber": season["seasonNumber"],
            }

    completed_quest_ids = {row["questId"] for row in attempts}
    timestamps = [
        str(row.get("timestamp")).strip()
        for row in attempts
        if row.get("timestamp") is not None and str(row.get("timestamp")).strip()
    ]
    latest_timestamp = max(timestamps) if timestamps else None

    seasons_report: list[dict[str, Any]] = []
    for season in sorted(manifest.get("seasons", []), key=lambda s: s["seasonNumber"]):
        q_ids = list(season.get("questIds", []))
        total = len(q_ids)
        done_ids = [qid for qid in q_ids if qid in completed_quest_ids]
        done = len(done_ids)
        pct = round((done / total) * 100, 1) if total else 0.0
        seasons_report.append(
            {
                "id": season["id"],
                "seasonNumber": season["seasonNumber"],
                "titleIt": season.get("titleIt"),
                "titleZh": season.get("titleZh"),
                "done": done,
                "total": total,
                "pct": pct,
                "remainingCount": max(0, total - done),
                "completed": total > 0 and done >= total,
                "nextPendingQuestIds": [qid for qid in q_ids if qid not in completed_quest_ids][:5],
            }
        )

    active_season = next(
        (s for s in seasons_report if not s["completed"]),
        seasons_report[-1] if seasons_report else None,
    )
    active_pct = active_season["pct"] if active_season else 0.0
    has_next_season_ready = bool(
        active_season and any(s["seasonNumber"] > active_season["seasonNumber"] for s in seasons_report)
    )
    needs_new_season = bool(active_season and not has_next_season_ready and active_pct >= args.threshold)
    max_season_num = max((s["seasonNumber"] for s in seasons_report), default=0)

    subskill_stats = summarize_attempts(
        attempts,
        lambda row: str(
            row.get("subSkill")
            or quest_meta.get(row["questId"], {}).get("subSkill")
            or ""
        ).strip(),
    )

    active_season_attempts = (
        [
            row
            for row in attempts
            if quest_meta.get(row["questId"], {}).get("seasonNumber")
            == active_season["seasonNumber"]
        ]
        if active_season
        else []
    )
    active_subskill_stats = summarize_attempts(
        active_season_attempts,
        lambda row: str(
            row.get("subSkill")
            or quest_meta.get(row["questId"], {}).get("subSkill")
            or ""
        ).strip(),
    )

    weak_subskills = [
        {"subSkill": skill, **stats}
        for skill, stats in sorted(
            subskill_stats.items(),
            key=lambda kv: (kv[1]["firstTryRatePct"], -kv[1]["attempts"]),
        )
        if stats["attempts"] >= 2
    ][:5]

    raw_subject_attempts = summarize_attempts(
        attempts,
        lambda row: str(quest_meta.get(row["questId"], {}).get("schoolSubject") or "").strip(),
    )
    subject_stats: dict[str, dict[str, Any]] = {}
    for subj in SCHOOL_SUBJECTS:
        subj_quests = [q for q in quest_meta.values() if q.get("schoolSubject") == subj]
        subj_done = sum(1 for q in subj_quests if q["id"] in completed_quest_ids)
        att_info = raw_subject_attempts.get(
            subj,
            {
                "attempts": 0,
                "firstTryCount": 0,
                "firstTryRatePct": 0.0,
                "hintCount": 0,
                "hintRatePct": 0.0,
                "avgThinkingTimeMs": None,
            },
        )
        subject_stats[subj] = {
            "totalQuests": len(subj_quests),
            "completedQuests": subj_done,
            **att_info,
        }

    report = {
        "xlsxPath": str(xlsx_path),
        "thresholdPct": args.threshold,
        "totalAttempts": len(attempts),
        "uniqueCompletedQuests": len(completed_quest_ids),
        "latestAttemptTimestamp": latest_timestamp,
        "seasons": seasons_report,
        "activeSeason": active_season,
        "hasNextSeasonReady": has_next_season_ready,
        "needsNewSeason": needs_new_season,
        "nextSeasonNumber": max_season_num + 1,
        "weakSubSkills": weak_subskills,
        "subSkillStats": subskill_stats,
        "activeSeasonSubSkillStats": active_subskill_stats,
        "schoolSubjectStats": subject_stats,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
