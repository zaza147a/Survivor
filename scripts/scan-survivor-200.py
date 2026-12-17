"""Scan a local copy of the pinned rAthena Renewal data. No game files are modified."""
import csv, re, sys
from collections import defaultdict
from pathlib import Path
import yaml

base = Path(__file__).resolve().parent
root, output = map(Path, sys.argv[1:])
def db(name):
    with (root / name).open() as f:
        return yaml.load(f, Loader=getattr(yaml,"CSafeLoader",yaml.SafeLoader))['Body']

monsters = {r['Id']:r for r in db('db/re/mob_db.yml') if 1 <= r.get('Level',1) <= 200}
cards = {r['AegisName']:r for r in db('db/re/item_db_etc.yml') if r.get('Type')=='Card'}
priority = {int(cid):i for i,cid in enumerate(re.findall(r'^\| (\d+) \|', (base.parent/'docs/FIRST_BATCH_CARD_LIST.md').read_text(),re.M),1)}
maps = defaultdict(set)
for file in sorted((root/'npc/re/mobs').rglob('*.txt')):
    for line in file.read_text(errors='replace').splitlines():
        fields = re.split(r'\t+',line.strip())
        if len(fields)<4 or fields[1] not in ('monster','boss_monster'):continue
        code = fields[0].split(',')[0]
        mob = fields[3].split(',')[0]
        if mob.isdecimal() and int(mob) in monsters:
            maps[int(mob)].add(code)

skills = defaultdict(set)
with (root/'db/re/mob_skill_db.txt').open(errors='replace') as f:
    for row in csv.reader(f):
        if len(row)>5 and row[0].isdecimal() and int(row[0]) in monsters:
            skills[int(row[0])].add(row[1].split('@')[-1].strip())
effects = {
    '屬性':r'b(?:Str|Agi|Vit|Int|Dex|Luk|AllStats|AtkEle|DefEle)\b',
    '傷害':r'b(?:Add(?:Race|Size|Ele|Class|Damage)|MagicAdd|BaseAtk|AtkRate|Matk|CritAtk|LongAtk|ShortAtk|SkillAtk)',
    '抗性':r'b(?:ResEff|Sub|MagicSub|NearAtkDef|LongAtkDef|MagicAtkDef|NoMagicDamage|NoWeaponDamage)',
    '技能':r'b(?:Skill|AutoSpell)|\bskill\b'
}
rows=[]
for mid,m in monsters.items():
    found=[cards[d['Item']] for d in m.get('Drops',[]) if d['Item'] in cards]
    ids=[c['Id'] for c in found]
    script=' '.join(c.get('Script','') for c in found)
    tags=[k for k,v in effects.items() if re.search(v,script,re.I)]
    rank=min((priority[i] for i in ids if i in priority),default=0)
    mvp=bool(m.get('Modes',{}).get('Mvp'))
    group=0 if rank else 1 if mvp else 2 if tags else 3
    rows.append((group,rank,m.get('Level',1),mid,m['AegisName'],int(mvp),' '.join(tags),' '.join(map(str,ids)),' '.join(sorted(maps[mid])),' '.join(sorted(skills[mid]))))
with output.open('w',newline='') as f:
    writer=csv.writer(f,lineterminator="\n")
    writer.writerow('group priority level id aegis mvp tags cards maps skills'.split())
    writer.writerows(sorted(rows))
print('monsters',len(rows),'mapped',sum(bool(r[8]) for r in rows),'maps',len(set.union(set(),*maps.values())),'priority',sum(r[0]==0 for r in rows),'mvp',sum(r[5] for r in rows))
