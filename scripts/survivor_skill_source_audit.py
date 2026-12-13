"""Compare the skill catalog against the pinned rAthena database snapshot."""

from collections import Counter


FIELDS = ("rank", "hits", "range", "area", "cast", "fixed", "delay", "cd", "duration", "duration2")
DEFAULTS = {"hits": 1, "cast": 0, "fixed": 0, "delay": 0, "cd": 0}


# These rules are limited to source fields deliberately unused by the
# Survivor version, plus the specific approved short buff values below.
SONG_FIELDS = {"range", "area", "cast", "fixed", "delay", "cd", "duration", "duration2"}
SPIRIT_FIELDS = {"range", "cast", "fixed", "duration"}
# The explicitly shortened combat buffs in the current Survivor rules.
SHORT_BUFFS = {
    "BS_ADRENALINE2": 10000, "CR_AUTOGUARD": 10000, "CR_DEFENDER": 10000,
    "CR_SHRINK": 10000, "GS_ADJUSTMENT": 10000, "GS_GATLINGFEVER": 10000,
    "GS_MADNESSCANCEL": 10000, "GS_MAGICALBULLET": 10000, "KN_ONEHAND": 10000,
    "KN_TWOHANDQUICKEN": 10000, "MC_LOUD": 10000, "MG_ENERGYCOAT": 10000,
    "PR_GLORIA": [6000, 7000, 8000, 9000, 10000], "PR_IMPOSITIO": 10000,
    "PR_KYRIE": 10000, "PR_LEXAETERNA": 10000, "PR_SUFFRAGIUM": 10000,
    "SA_AUTOSPELL": 10000,
    "NJ_NEN": [6000, 7000, 8000, 9000, 10000],
    **dict.fromkeys(
        ("SM_ENDURE", "NJ_BUNSINJYUTSU", "NJ_KASUMIKIRI", "AS_POISONREACT"),
        list(range(5500, 10001, 500)),
    ),
    **dict.fromkeys(
        ("BS_ADRENALINE", "BS_OVERTHRUST", "BS_MAXIMIZE", "BS_WEAPONPERFECT"),
        [5000, 5000, 6000, 8000, 10000],
    ),
}

SELF_BUFF_TARGET_FIELDS = {
    "AC_CONCENTRATION": {"area"}, "AL_ANGELUS": {"area"}, "AL_BLESSING": {"range"},
    "AL_INCAGI": {"range"}, "BS_ADRENALINE": {"area"}, "BS_ADRENALINE2": {"area"},
    "BS_OVERTHRUST": {"area"}, "BS_WEAPONPERFECT": {"area"}, "MC_LOUD": {"area"},
    "PR_ASPERSIO": {"range"}, "PR_BENEDICTIO": {"range", "area"},
    "PR_GLORIA": {"area"}, "PR_IMPOSITIO": {"area"}, "PR_KYRIE": {"range"},
    "PR_SUFFRAGIUM": {"area"},
}


def adaptation_reason(skill, field):
    key, kind = skill["key"], skill["kind"]
    if field == "duration" and key in SHORT_BUFFS and skill.get(field) == SHORT_BUFFS[key]:
        return "短效 BUFF 採已確認的倖存者持續時間"
    if field == "duration" and skill["kind"] == "enemyElement" and skill.get(field) == 10000:
        return "怪物暫時轉屬持續 10 秒"
    if field in skill:
        return None
    if field in SELF_BUFF_TARGET_FIELDS.get(key, set()):
        return "單人戰鬥採自身 BUFF，不使用隊友或隊伍作用範圍"
    if field == "duration2" and key == "SM_ENDURE" and kind == "endure":
        return "原版自身霸體施放讀取 Duration1，單人短效 BUFF 亦由主時間欄位控制"
    if field == "duration" and key == "NJ_TATAMIGAESHI":
        return "地面格攻擊改為一次結算，遠程防護仍讀取 Duration2 的 3 秒"
    if field == "duration2" and key == "AL_CURE" and kind == "cure":
        return "自身解除異常於施放時結算，沒有次要持續效果"
    if field == "duration2" and key == "PR_STRECOVERY" and kind == "statusRecovery":
        return "單人版只用於自身解除異常，沒有原版對不死目標施加黑暗的分支"
    if field == "duration" and key in {"NJ_HYOUSYOURAKU", "NJ_RAIGEKISAI"}:
        return "地面效果改為一次傷害結算，未建立原版的短期技能單元"
    if field == "duration" and key == "SG_FRIEND" and kind == "starFriend":
        return "單人版被動常駐提高還擊踢準備機率"
    if field == "duration" and key == "SG_KNOWLEDGE" and kind == "starKnowledge":
        return "取消負重系統後保留為融合前置技能"
    if field == "range" and kind in {"cure", "statusRecovery", "detoxify"}:
        return "單人戰鬥的解狀態技能施放於自身"
    if field == "range" and key == "MO_BODYRELOCATION" and kind == "relocate":
        return "單人戰鬥改為朝面向的固定短距位移"
    if field == "duration" and key == "AM_ACIDTERROR":
        return "Duration1 用於非 Renewal 的破壞防具機率，Renewal 出血取 Duration2"
    if field == "area" and kind == "peacefulBreak":
        return "單人戰鬥改為自身站立回復"
    if field == "range" and kind in {"chainAction", "tripleAttack", "doubleAttack"}:
        return "普攻觸發技能沿用該次普攻的目標與射程"
    if field == "duration" and kind in {"starComfort", "starFusion"}:
        return "攜帶後依職業或靈魂條件整場生效"
    if key == "CR_PROVIDENCE" and skill["kind"] == "selfSong" and field in SONG_FIELDS:
        return "神祐之光隨配置套用自身抗性"
    if key in {"SG_FEEL", "SG_HATE"} and skill["kind"] in {"starFeel", "starHate"} and field in {"range", "fixed"}:
        return "拳聖前置技能由職業配置解鎖，沒有局內施放"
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
