"""Compare the skill catalog against the pinned rAthena database snapshot."""

from collections import Counter


FIELDS = ("rank", "hits", "range", "area", "cast", "fixed", "delay", "cd", "duration", "duration2")
DEFAULTS = {"hits": 1, "cast": 0, "fixed": 0, "delay": 0, "cd": 0}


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
                    differences.append({"field": field, "renewal": source, "survivor": current,
                                        "explicitInCatalog": field in skill})
        rows.append({"id": skill_id, "key": key, "mapped": original is not None,
                     "rankMatches": original is not None and original["rank"] == rank,
                     "differences": differences})
    return {
        "revision": snapshot["revision"],
        "source": snapshot["source"],
        "matchedSkills": sum(row["mapped"] for row in rows),
        "matchedRanks": sum(row["rankMatches"] for row in rows),
        "skillsWithDifferences": sum(bool(row["differences"]) for row in rows),
        "differenceCount": sum(len(row["differences"]) for row in rows),
        "differencesByField": dict(Counter(diff["field"] for row in rows for diff in row["differences"])),
        "skills": rows,
    }
