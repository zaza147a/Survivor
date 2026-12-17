"""Extract only R-version effects that can run in solo combat from the pinned skill_db.yml."""
import json
from pathlib import Path
import sys
import yaml

root = Path(__file__).parent
catalog = json.loads((root / "survivor-renewal-mvp-skills.json").read_text())
db = yaml.load(Path(sys.argv[1]).read_text(), Loader=yaml.CSafeLoader)["Body"]
skills = {r["Name"]: r for r in db}
# Keep the source rows unchanged. Only the exact audited ranks below are enabled.
names = dict(pair.split(":") for pair in """
AC_CHARGEARROW:衝鋒箭 AL_DECAGI:緩速術 AM_POTIONPITCHER:藥水投擲 ASC_BREAKER:心靈震波 ASC_METEORASSAULT:黑暗瞬間
AS_GRIMTOOTH:無影之牙 AS_SONICBLOW:音速投擲 AS_VENOMDUST:毒液散播 BS_HAMMERFALL:大地之擊
CR_GRANDCROSS:聖十字審判 CR_HOLYCROSS:聖十字攻擊 KN_BRANDISHSPEAR:揮矛重擊 KN_PIERCE:連刺攻擊
MG_FIREWALL:火焰之壁 MG_STONECURSE:石化術 NPC_ACIDBREATH:酸性吐息 NPC_CHANGEUNDEAD:不死屬性攻擊
NPC_CHANGEWATER:水屬性轉換 NPC_CHANGEWIND:風屬性轉換 NPC_COMET:彗星術 NPC_CRITICALSLASH:暴擊斬 NPC_CRITICALWOUND:致命傷口
NPC_CURSEATTACK:詛咒攻擊 NPC_DARKBLESSING:黑暗祝福 NPC_DARKBREATH:黑暗吐息 NPC_DARKCROSS:黑暗十字攻擊
NPC_DARKNESSATTACK:暗屬性攻擊 NPC_DARKNESSBREATH:暗屬性吐息 NPC_DARKSTRIKE:暗黑聖靈召喚 NPC_DARKTHUNDER:暗黑雷鳴術
NPC_DRAGONFEAR:龍之恐懼 NPC_ENERGYDRAIN:能量吸收 NPC_EVILLAND:邪惡領域 NPC_FIREATTACK:火屬性攻擊 NPC_FIREBREATH:火焰吐息
NPC_GRANDDARKNESS:暗十字審判 NPC_HELLJUDGEMENT2:地獄審判 NPC_HOLYATTACK:聖屬性攻擊 NPC_ICEBREATH2:冰凍吐息
NPC_LICK:舔舐 NPC_PETRIFYATTACK:石化攻擊 NPC_POISON:毒攻擊 NPC_POISONATTACK:毒屬性攻擊 NPC_SILENCEATTACK:沉默攻擊
NPC_SLOWCAST:緩慢詠唱 NPC_STOP:定身 NPC_STUNATTACK:暈眩攻擊 NPC_TELEKINESISATTACK:念屬性攻擊 NPC_VAMPIRE_GIFT:吸血之觸
NPC_WIDEBLEEDING:廣域出血 NPC_WIDECONFUSE:廣域混亂 NPC_WIDECURSE:廣域詛咒 NPC_WIDEFREEZE:廣域冰凍 NPC_WIDEFREEZE2:廣域冰凍
NPC_WIDESILENCE:廣域沉默 NPC_WIDESILENCE2:廣域沉默 NPC_WIDESTONE:廣域石化 NPC_WIDESTUN:廣域暈眩 NPC_WIDESLEEP:廣域睡眠
NPC_WINDATTACK:風屬性攻擊 PR_LEXAETERNA:天使之怒 PR_LEXDIVINA:沉默之術 RG_INTIMIDATE:脅持 SM_PROVOKE:挑釁
WZ_FROSTNOVA:霜凍之術 WZ_HEAVENDRIVE:崩裂術 WZ_JUPITEL:雷鳴術 WZ_QUAGMIRE:泥沼地 WZ_SIGHTRASHER:火之獵殺 WZ_VERMILION:怒雷強擊
NPC_WIDESIGHT:廣域火狩 NPC_MENTALBREAKER:精神破壞 NPC_ARMORBRAKE:破甲攻擊 NPC_SHIELDBRAKE:破盾攻擊 NPC_HELMBRAKE:破盔攻擊
""".split())
# These casts have no damage component. Don't let them reserve a turn.
status_only = set("""
AL_DECAGI BS_HAMMERFALL PR_LEXDIVINA SM_PROVOKE NPC_DARKBLESSING NPC_DRAGONFEAR
AS_VENOMDUST MG_STONECURSE WZ_QUAGMIRE NPC_STOP NPC_LICK NPC_SLOWCAST PR_LEXAETERNA
""".split()) | {k for k in names if k.startswith("NPC_WIDE") and k != "NPC_WIDESIGHT"}
profiles = {}
for rows in catalog["monsters"].values():
    for row in rows:
        key, lv = row["key"], row["level"]
        if key not in names or key in status_only:
            continue
        v = skills[key]
        assert v["Id"] == row["skillId"]
        def value(field, sub, default=0):
            x = v.get(field, default)
            if isinstance(x, list):
                return next((r[sub] for r in x if r["Level"] == lv), x[-1][sub])
            return x
        # Pandas SkillDatabase::parseNode fills ranks through MAX_SKILL_LEVEL=13.
        # skill_get_lv then projects using the two most recent differences.
        hits = value("HitCount", "Count", 1)
        if key == "WZ_JUPITEL" and lv > 10:
            assert [r["Count"] for r in v["HitCount"]] == list(range(3, 13))
            hits = lv + 2
        splash = value("SplashArea", "Area")
        layout = v.get("Unit", {}).get("Layout", 0)
        if isinstance(layout, list):
            layout = layout[min(lv,len(layout))-1]["Size"]
        if key == "NPC_EVILLAND":
            layout = v["Unit"]["Range"][lv-1]["Size"]
        if key == "WZ_VERMILION":
            layout += 1
        if key in ("NPC_GRANDDARKNESS","CR_GRANDCROSS"):
            layout = 4
        reach = abs(value("Range", "Size"))
        profiles.setdefault(key,{})[lv] = dict(name=names[key], kind=v.get("Type","").lower(),
            self=v.get("TargetType")=="Self", range=reach, area=max(splash,layout,0),
            hits=hits, element=v.get("Element","Neutral"),
            duration=value("Duration1","Time"),
            length=value("ActiveInstance","Max") if key in ("KN_BRANDISHSPEAR","NPC_ACIDBREATH","NPC_DARKNESSBREATH","NPC_FIREBREATH","NPC_ICEBREATH2") else 0)
assert profiles.keys()==names.keys()-status_only
(root / "survivor-mvp-extra.json").write_text(json.dumps(dict(sourceCommit=catalog["sourceCommit"],profiles=profiles,statusOnly=sorted(status_only)),ensure_ascii=False,indent=1)+"\n")
