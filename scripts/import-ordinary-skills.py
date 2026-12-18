"""Build solo AI rules from the same pinned rAthena checkout as the maps."""
import argparse
import csv
import json
from pathlib import Path

import yaml

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("checkout", type=Path)
db = parser.parse_args().checkout / "db/re"
catalog = json.loads((root / "survivor-renewal-monsters.json").read_text())
ordinary = {str(mid) for mid in json.loads((root / "survivor-region-release.json").read_text())["monsters"] if not catalog["monsters"][str(mid)]["Modes"].get("Mvp")}
skills = {s["Name"]: s for s in yaml.load((db / "skill_db.yml").read_bytes(), Loader=yaml.CSafeLoader)["Body"]}
# Every source rule must have a disposition. Do not substitute a basic attack
# or a guessed spell for an unsupported effect.
groups = {
    "weapon": """AC_DOUBLE AS_SONICBLOW CR_SHIELDCHARGE KN_PIERCE KN_SPEARSTAB MC_MAMMONITE
    NPC_BLEEDING NPC_BLINDATTACK NPC_BLOODDRAIN NPC_COMBOATTACK NPC_CRITICALSLASH NPC_CURSEATTACK
    NPC_DARKNESSATTACK NPC_FIREATTACK NPC_GROUNDATTACK NPC_GUIDEDATTACK NPC_HOLYATTACK
    NPC_PETRIFYATTACK NPC_PIERCINGATT NPC_POISON NPC_POISONATTACK NPC_RANDOMATTACK
    NPC_RANGEATTACK NPC_SILENCEATTACK NPC_SLEEPATTACK NPC_STUNATTACK NPC_TELEKINESISATTACK
    NPC_UNDEADATTACK NPC_WATERATTACK NPC_WINDATTACK SM_BASH TF_POISON TF_SPRINKLESAND RG_INTIMIDATE""",
    "magic": """MG_FIREBOLT MG_FROSTDIVER MG_LIGHTNINGBOLT MG_SOULSTRIKE NPC_DARKBREATH
    NPC_DARKSTRIKE NPC_DARKTHUNDER NPC_ENERGYDRAIN NPC_MAGICALATTACK WZ_EARTHSPIKE
    WZ_HEAVENDRIVE WZ_METEOR WZ_WATERBALL MG_FIREWALL""",
    "misc": "TF_THROWSTONE NPC_SELFDESTRUCTION NPC_SMOKING",
    "player-control-disabled": "BS_HAMMERFALL PR_LEXDIVINA NPC_LICK PF_SPIDERWEB NPC_STOP AL_DECAGI HT_SKIDTRAP",
    "trap": "HT_FREEZINGTRAP",
    "support": "AM_POTIONPITCHER AL_HEAL AL_INCAGI BS_MAXIMIZE BS_ADRENALINE NPC_AGIUP AS_CLOAKING TF_HIDING NPC_INVISIBLE",
    "presentation": "NPC_EMOTION NPC_EMOTION_ON SA_REVERSEORCISH NPC_HALLUCINATION",
    "map-changing": "AL_TELEPORT MO_BODYRELOCATION NPC_METAMORPHOSIS NPC_SUICIDE",
    "behavior": "MG_SIGHT NPC_ATTRICHANGE NPC_PROVOCATION SM_PROVOKE",
    "excluded-by-request": """RG_STRIPWEAPON SA_DISPELL NPC_SUMMONSLAVE CR_REFLECTSHIELD SM_ENDURE
    CR_AUTOGUARD NPC_KEEPING NPC_BARRIER AL_PNEUMA MG_SAFETYWALL NPC_DEFENDER""",
    "unavailable-trigger": "NPC_RANDOMMOVE NPC_SPEEDUP",
}
types = {name: group for group, names in groups.items() for name in names.split()}
result = dict(sourceCommit=catalog["sourceCommit"], license=catalog["sourceLicense"], monsters={}, excluded={})


def value(raw, level, key, default):
    if isinstance(raw, list):
        return next((x[key] for x in raw if x["Level"] == level), default)
    return raw if raw is not None else default


# Supplemental field spells only apply to audited map records. Keep older
# maps on their existing rotation until their trigger tables are reviewed.
field_ids={20616,20617,20929,20933,20920,20921,20941,20936,21947,21948,2161,2162,2163,2164,3451,3490,3502,3503,3504,3507,20256,20257,20258,20259,20272,20274,20276,20525,20531,20532,20604,20605,20608}
field_groups={
    "weapon":"NPC_SPLASHATTACK NPC_BLEEDING2 NPC_ARMORBRAKE NPC_HELMBRAKE NPC_SHIELDBRAKE NPC_CRITICALWOUND CR_HOLYCROSS NPC_DARKCROSS SN_SHARPSHOOTING SM_MAGNUM NPC_HELLJUDGEMENT KN_BRANDISHSPEAR",
    "magic":"MG_COLDBOLT MG_THUNDERSTORM WZ_STORMGUST WZ_VERMILION WZ_JUPITEL NPC_STORMGUST2 NPC_CLOUD_KILL NPC_EVILLAND",
    "support":"NPC_POWERUP KN_TWOHANDQUICKEN NPC_CHEAL NPC_WIDESIGHT"
}
field={name:kind for kind,keys in field_groups.items() for name in keys.split()}
# These additional actions are verified only for the five new field pools.
high_fields={20616,20617,20929,20933,20920,20921,20941,20936}
high_actions={name:kind for kind,keys in {
    "weapon":"AM_ACIDTERROR LK_SPIRALPIERCE NPC_PULSESTRIKE AS_GRIMTOOTH",
    "magic":"MG_FIREBALL WZ_FROSTNOVA NPC_POISON_BUSTER WZ_FIREPILLAR",
    "support":"NPC_CHANGEWIND NPC_CHANGEGROUND NPC_CHANGEFIRE NPC_CHANGEWATER"
}.items() for name in keys.split()}
with (db / "mob_skill_db.txt").open(errors="replace") as f:
    from itertools import chain
    supplemental = json.loads((root / "survivor-field-skill-source.json").read_text())["monsters"]
    for row in chain(csv.reader(f),*(v["rows"] for v in supplemental.values())):
        if not row or row[0] not in ordinary:
            continue
        mid, name = row[0], row[1].split("@")[-1]
        rule = skills[name]
        assert rule["Id"] == int(row[3])
        high=int(mid) in high_fields and name in high_actions
        kind = high_actions[name] if high else types.get(name,"pending-original-effect")
        if int(mid) in field_ids and name in field:
            kind=field[name]
        if row[10]=="friendhpltmaxrate" and int(row[11] or 0)<=0:
            result["excluded"].setdefault(mid, []).append([name,"missing-ally-hp-threshold"])
            continue
        if mid=="2252":
            kind={"WZ_JUPITEL":"magic","KN_TWOHANDQUICKEN":"support",
                  "SM_MAGNUM":"requires-two-attackers"}.get(name,kind)
        if row[10]=="mystatuson" and row[11]!="hiding":
            result["excluded"].setdefault(mid, []).append([name,"unavailable-trigger"])
            continue
        if row[2]=="loot":
            result["excluded"].setdefault(mid, []).append([name, "no-monster-looting"])
            continue
        if kind not in ("weapon", "magic", "support", "misc", "trap", "behavior") or row[10] in ("alchemist","skillused") or not int(row[5]):
            result["excluded"].setdefault(mid, []).append([name, kind if kind not in ("misc","support") else "unavailable-trigger"])
            continue
        level = int(row[4])
        reach = value(rule.get("Range"), level, "Size", 0)
        entry = dict(key=name, kind=kind, state=row[2], level=level, rate=int(row[5]), cast=int(row[6]),
                     delay=int(row[7]), cancel=row[8]=="yes", target=row[9], condition=row[10], threshold=row[11],
                     range=abs(reach), element=rule.get("Element","Neutral"),
                     hits=value(rule.get("HitCount"),level,"Count",1),
                     duration=value(rule.get("Duration1"),level,"Time",0),
                     duration2=value(rule.get("Duration2"),level,"Time",0))
        if name=="NPC_INVISIBLE":
            entry["target"]="self"
        if high or (name in field and int(mid) in field_ids):
            unit=rule.get("Unit",{})
            layout=value(unit.get("Layout"),level,"Size",0)
            size=value(unit.get("Range"),level,"Size",0)
            entry["area"]=max(0,value(rule.get("SplashArea"),level,"Area",0),layout+size)
            if name=="NPC_EVILLAND":
                entry["area"]=size  # mvpBands adds the unit layout
            if name=="MG_THUNDERSTORM":
                entry.update(hits=level,area=3 if level>10 else 2)
            if name=="MG_COLDBOLT":
                entry.update(hits=level)
            if name=="WZ_STORMGUST":
                entry.update(area=5)
            if name=="NPC_CHEAL":
                entry["range"]=entry["area"]
            if name=="KN_BRANDISHSPEAR":
                entry["length"]=value(rule.get("ActiveInstance"),level,"Max",0)
        result["monsters"].setdefault(mid, []).append(entry)
# Clock Tower field actions from the D-site monster pages (20177 and 20179).
# The pinned mob_skill_db only declares their identities. Keep skill properties
# from skill_db, and omit teleport and cosmetic emotes under the combat rules.
clock = {
    "20177": [("BLOODDRAIN",1,500,0), ("COMBOATTACK",1,500,700),
              ("POISONATTACK",1,2000,0), ("GUIDEDATTACK",5,7000,0)],
    "20179": [("GUIDEDATTACK",5,7000,0), ("GROUNDATTACK",3,2000,0),
              ("CRITICALSLASH",1,1000,500)],
}
for mid, actions in clock.items():
    if mid not in ordinary:
        continue
    if mid in result["monsters"]:
        raise ValueError(f"Reconcile upstream Clock Tower actions for {mid}")
    for key, level, rate, cast in actions:
        name = "NPC_" + key
        rule = skills[name]
        entry = dict(key=name, kind="weapon",
                     state="chase" if mid=="20179" and key=="GUIDEDATTACK" else "attack",
                     level=level, rate=rate, cast=cast,
                     delay=20000 if key=="GUIDEDATTACK" else 5000,
                     cancel=cast==0, target="target", condition="always", threshold="0",
                     range=abs(value(rule.get("Range"),level,"Size",0)),
                     element=rule.get("Element","Neutral"),
                     hits=value(rule.get("HitCount"),level,"Count",1),
                     duration=value(rule.get("Duration1"),level,"Time",0),
                     duration2=value(rule.get("Duration2"),level,"Time",0))
        result["monsters"].setdefault(mid, []).append(entry)

(root / "survivor-ordinary-skills.json").write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n")
