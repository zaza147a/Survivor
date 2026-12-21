"""Import Cardinal job trees and Renewal data from rAthena 1c330583 db/re and TW names.csv."""
from pathlib import Path
import csv, json, re, sys
import yaml
root=Path(__file__).parent
src=Path(sys.argv[1])
def rows(name):
    return yaml.load((src/(name+'.yml')).read_text(encoding='utf8'),Loader=yaml.CSafeLoader)['Body']
def load(name):
    return json.loads((root/('survivor-'+name+'.json')).read_text(encoding='utf8'))
def save(name,data):
    p=root/('survivor-'+name+'.json')
    compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
    if name=='upper':
        text='{\n'+',\n'.join('  "'+k+'": '+compact(v) for k,v in data.items())+'\n}'
    else:
        text=json.dumps(data,ensure_ascii=False,indent=2)
    p.write_bytes((text+'\n').encode())
names=dict(csv.reader((src/'names.csv').read_text(encoding='utf-8-sig').splitlines()))
trees={j['Job']:j.get('Tree',[]) for j in rows('skill_tree')}
jobs={'High_Priest':'神官','Arch_Bishop':'大主教','Cardinal':'樞機主教'}
hp=load('renewal-hp')
aspd=load('renewal-aspd')
stats=rows('job_stats')
points=rows('job_basepoints')
speeds=rows('job_aspd')
base=load('ro-skill-tree')
upper=load('upper')
db={}
for block in re.split(r'(?m)(?=^  - Id: )',(src/'skill_db.yml').read_text(encoding='utf8')):
    m=re.search(r'(?m)^    Name: (\w+)',block)
    if m:db[m[1]]=block
def levels(v):
    if not isinstance(v,list):return v
    return [next(b for a,b in i.items() if a!='Level') for i in v]
for code,label in jobs.items():
    job=code.lower()
    stat=next(x for x in stats if code in x['Jobs'])
    row=dict(factor=stat.get('HpFactor',0),increase=stat.get('HpIncrease',0),bonus={str(b['Level']):{k.lower():v for k,v in b.items() if k!='Level'} for b in stat['BonusStats']})
    for x in points:
        if code in x['Jobs'] and 'BaseHp' in x:
            row.update(start=x['BaseHp'][0]['Level'],hp=[v['Hp'] for v in x['BaseHp']])
    hp['jobs'][job]=row
    speed=next(x['BaseASPD'] for x in speeds if code in x['Jobs'])
    aspd['jobs'][job]={k:194-v if k=='Fist' else -v if k=='Shield' else speed['Fist']-v for k,v in speed.items()}

    for skill in trees[code]:
        key=skill['Name']
        if key=='ALL_FULL_THROTTLE':continue
        obj=dict(key=key,max=skill['MaxLevel'],requires={r['Name']:r['Level'] for r in skill.get('Requires',[])})
        data=yaml.safe_load(db[key])[0]
        obj.update(id='ro_'+key.lower(),name=names.get(key,'神聖花雨' if key=='CD_DIVINUS_FLOS' else key),
                   owner='priest' if job=='high_priest' else job,tier=2+list(jobs).index(code))
        for dest,attr in dict(range='Range',cast='CastTime',fixed='FixedCastTime',delay='AfterCastActDelay',cd='Cooldown',duration='Duration1',hits='HitCount',target='TargetType',element='Element',area='SplashArea').items():
            if attr in data:obj[dest]=levels(data[attr])

        if data.get('Type')=='Magic':obj['magic']=True
        if obj.get('target')=='Passive':obj.pop('target')
        if data.get('Requires',{}).get('Weapon'):obj['weapons']=['클럽','책']
        if data.get('DamageFlags',{}).get('Critical'):obj['critical']=True
        if key=='CD_PNEUMATICUS_PROCELLA':obj.update(area=levels(data['Unit']['Range']),tickMs=3000,pulses=4)
        upper[key]=obj
# rAthena 10122, kRO 285
for key,name,no,req,params in [
 ('CD_PUNITIO','神罰',6621,{'CD_MACE_BOOK_M':1},dict(hits=4,element='Weapon',delay=700,critical=True)),
 ('CD_LEX_EXPIATRIX','贖罪律令（Lex Expiatrix）',6622,{'CD_FRAMEN':5},dict(hits=3,element='Holy',delay=350,cast=3000,fixed=1500,magic=True))]:
    upper[key]=dict(key=key,id='ro_'+key.lower(),name=name,owner='cardinal',max=5,tier=4,kro=no,requires=req,range=9,cd=500,target='Attack',**params)
upper['MG_SRECOVERY']['owners']=['super_novice','priest']
available={'MG_SRECOVERY'}|{s['key'] for j in ('acolyte','priest') for s in base['jobs'][j]['skills']}
added=[v for v in upper.values() if v['owner'] in ('priest','arch_bishop','cardinal')]
print({k for s in added for k in s['requires']}-available-{s['key'] for s in added})
for n,data in [('renewal-hp',hp),('renewal-aspd',aspd),('upper',upper)]:save(n,data)
