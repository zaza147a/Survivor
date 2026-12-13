"""Compare the skill catalog against the pinned rAthena database snapshot."""

from collections import Counter


FIELDS = ("rank", "hits", "range", "area", "cast", "fixed", "delay", "cd", "duration", "duration2")
DEFAULTS = {"hits": 1, "cast": 0, "fixed": 0, "delay": 0, "cd": 0}


# These rules are limited to source fields deliberately unused by the
# Survivor version. Explicit catalog values and rank changes still need review.
SONG_FIELDS = {"range", "area", "cast", "fixed", "delay", "cd", "duration", "duration2"}
SPIRIT_FIELDS = {"range", "cast", "fixed", "duration"}


def adaptation_reason(skill, field):
    if field in skill:
        return None
    kind = skill["kind"]
    if kind == "selfSong" and skill["target"] == "Self" and field in SONG_FIELDS:
        return "演奏與共奏改為攜帶後整場生效的自身 BUFF"
    if kind == "classSpirit" and skill.get("classSpirit") and field in SPIRIT_FIELDS:
        return "職業靈魂攜帶後整場生效"
    if kind == "elementField" and skill.get("fullRun") and field in {"range", "cast", "fixed", "duration"}:
        return "元素領域改為自身切換效果"
    if skill.get("fullRun") and kind in {"elementalEndow", "armorEndow", "aspersio", "enchantPoison"}:
        if field == "duration":
            return "轉屬性持續整場或直到切換"
    return None


def level_values(value, rank):
    """Ignore source entries above the learnable cap, retaining sparse level labels."""
    if isinstance(value, dict):
        return tuple(value.get(str(level)) for level in range(1, rank + 1))
    if isinstance(value, list):
        return tuple(value[level] if level < len(value) else None for level in range(rank))
    return (value,) * rank


def compare_skill_source(catalog, snapshot):
    records = snapshot["skills"]
    rows = []
    for skill_id, skill in catalog.items():
        key, rank = skill["key"], skill["rank"]
        original = records.get(key)
        differences = []
        if original is not None:
            for field in FIELDS:
                if field not in original:
                    continue
                source = original[field]
                current = skill.get(field, DEFAULTS.get(field))
                if level_values(source, rank) != level_values(current, rank):
                    reason = adaptation_reason(skill, field)
                    differences.append({"field": field, "renewal": source, "survivor": current,
                                        "explicitInCatalog": field in skill,
                                        "status": "adapted" if reason else "review",
                                        "reason": reason})
        rows.append({"id": skill_id, "key": key, "mapped": original is not None,
                     "rankMatches": original is not None and original["rank"] == rank,
                     "differences": differences})
    counts = Counter(diff["status"] for row in rows for diff in row["differences"])
    return {
        "adaptedDifferenceCount": counts["adapted"],
        "pendingDifferenceCount": counts["review"],
        "skillsPendingReview": sum(any(diff["status"] == "review" for diff in row["differences"]) for row in rows),
        "revision": snapshot["revision"],
        "source": snapshot["source"],
        "matchedSkills": sum(row["mapped"] for row in rows),
        "matchedRanks": sum(row["rankMatches"] for row in rows),
        "skillsWithDifferences": sum(bool(row["differences"]) for row in rows),
        "differenceCount": sum(len(row["differences"]) for row in rows),
        "differencesByField": dict(Counter(diff["field"] for row in rows for diff in row["differences"])),
        "skills": rows,
    }
