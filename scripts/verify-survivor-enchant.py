"""Offline cross-check against TW iteminfo_new.lua and the built Wiki. No network required."""
import json
import re
import sys
from collections import Counter
from pathlib import Path

book = json.loads(Path(__file__).with_name("survivor-enchants.json").read_bytes())
if len(sys.argv) > 3:
    recipe = book["recipes"][sys.argv[3]]
    book["items"] = {str(i): book["items"][str(i)] for slot in recipe for path in slot for i in path[1:]}
source = Path(sys.argv[1]).read_text("utf8")
wiki = json.loads(Path(sys.argv[2]).read_text("utf8").split('id="data">')[1].split('</script>')[0])
skills = {s["key"]:s["name"] for s in wiki["skills"].values()}
skills["SKE_DAWN_BREAK"] = "天月"
labels = {
    "flat.critical":"CRI", "flat.perfectFlee":"完全迴避", "flat.aspdFlat":"ASPD",
    "special.patk":"P.ATK", "special.smatk":"S.MATK", "special.hplus":"H.PLUS", "special.crate":"C.RATE",
    "rates.criticalDamage":"暴擊傷害", "rates.meleeDamage":"近距離物理傷害", "rates.rangedDamage":"遠距離物理傷害",
    "rates.hitDamage":"命中物理傷害", "extra.heal":"治癒量", "extra.perfectHit":"誘導攻擊機率",
    "extra.hp":"MHP", "extra.hpRate":"MHP", "rates.atkRate":"ATK", "rates.matkRate":"MATK",
    "extra.enchantPierce":"無視全種族的物理/魔法抵抗力", "affinity.magicAttackElement.all":"全屬性魔法傷害",
    "affinity.damageSize.all":"對全體型對象的物理傷害", "affinity.magicDamageSize.all":"對全體型對象的魔法傷害",
    "affinity.damageRace.all":"對全種族的物理傷害", "affinity.magicDamageRace.all":"對全種族的魔法傷害",
}
negative = {"extra.fixed":"固定詠唱","extra.delay":"技能後延遲","extra.cast":"變動詠唱","flat.aspdRate":"攻擊後延遲"}
races = dict(dragon="龍族",fish="魚貝型",plant="植物型",demon="惡魔型",angel="天使型",formless="無型",
             insect="昆蟲型",demihuman="人類型",brute="動物型",undead="不死型",normal="一般階級",boss="首領階級")
checked = Counter()
errors = []
for block in source.split("\n\t[")[1:]:
    num = block.split("]")[0]
    if num not in book["items"]:
        continue
    entry = book["items"][num]
    assert entry["name"] == block.split('\n\t\tidentifiedDisplayName = "')[1].split('"')[0]
    lines = re.findall(r'"([^"]*)"',block.split('\n\t\tidentifiedDescriptionName = {')[1].split("}")[0])
    if not entry["effects"]:
        assert entry["note"] and ("SP" in "".join(lines) or "傷害" in "".join(lines))
        checked["inactive"] += 1
        continue
    if 4875 <= int(num) <= 4880:
        assert entry["effects"] == [["extra.procs.timeEnchant",int(num)]]
        checked["proc"] += 1
        continue
    todo = entry["effects"].copy()
    for raw in lines:
        line = re.sub(r'\^[0-9a-fA-F]{6}|\s|再','',raw).replace("C.Rate","C.RATE").replace("永衡","永恆")
        if not re.search(r'[+-]\d|抵抗力\d',line):
            continue
        grade = next((j for j,g in enumerate(" DCBA") if j and g+"階級" in line),0)
        threshold = []
        if "從D級" in line:
            threshold = ["grade",1]
        elif "精煉" in line:
            threshold = ["refine" if "每" in line else "min",int(re.search(r'精煉每?\+(\d+)',line)[1])]
        elif "每" in line:
            t = re.search(r'([A-Z]{3})每\+?(\d+)',line)
            threshold = [t[1],int(t[2])]
        amounts = re.sub(r'(?:每|精煉)\+\d+|(?:M?SP(?:自然)?(?:恢復量|恢復力)?)[+-]\d+','',line)
        values = Counter(float(x) for x in re.findall(r'(?:[+-]|抵抗力)(\d+(?:\.\d+)?)',amounts))
        seen = set()
        for effect in todo.copy():
            key,value,g,*condition = (effect+[0])[:max(3,len(effect))]
            if g!=grade or condition!=threshold:
                continue
            field = key.split(".")[-1]
            label = labels.get(key,negative.get(key,field.upper()))
            if key.startswith("extra.cooldowns."):
                assert skills[field] in line and value<0 and "冷卻時間-" in line
                value = -value/1000
                label = "冷卻時間"
            if key=="extra.fixed":
                value /= 1000
            shared = None
            if key.startswith("extra.skills."):
                label = skills[field].split(":")[-1].strip().replace("（","(").replace("）",")")
                if field.startswith("BO_ACIDIFIED_ZONE_"):
                    assert label[-2] in line
                    label = "強酸禁地"
                shared = "skills"
            if field in races:
                label = races[field]
                shared = "race"
            if "全種族的物理和魔法" in line and key.endswith("Race.all"):
                label = "全種族"
                shared = "race"
            if "RES、MRES" in line:
                shared = "defenses"
            if label not in line or (not values[value] and (shared,value) not in seen):
                continue
            if key in negative:
                assert "-" in line
            if field in ("atkRate","matkRate","hpRate","atk","matk","hp"):
                if not re.search(r'(?<![A-Z.])'+label+r'\+'+str(value)+(r'%' if field.endswith("Rate") else r'(?![\d%])'),line):
                    continue
            if shared:
                seen.add((shared,value))
            if values[value]:
                values[value]-=1
            todo.remove(effect)
            checked["modifiers"] += 1
        if any(values.values()):
            errors.append((num,line,values))
    if todo:
        errors.append((num,todo))
    checked["passive"] += 1
print(checked,"errors",len(errors))
for row in errors[:15]:
    print(row)
assert checked["passive"]+checked["proc"]+checked["inactive"]==len(book["items"]) and not errors
