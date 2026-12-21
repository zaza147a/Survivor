"""Import Bard/Sage/Smith/Gunner job trees and Renewal data from rAthena 1c330583 db/re and TW names.csv."""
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
jobs=dict(Clown='搞笑藝人',Minstrel='宮廷樂師',Troubadour='天籟頌者',Professor='智者',Sorcerer='妖術師',Elemental_Master='元素支配者',Whitesmith='神工匠',Mechanic='機械工匠',Meister='機甲神匠',Rebellion='反叛者',Night_Watch='夜行使')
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
        owner={'clown':'bard','professor':'sage','whitesmith':'blacksmith'}.get(job,job)
        if key in upper and upper[key]['owner']!=owner:
            old=upper[key]
            old['owners']=list(dict.fromkeys(old.get('owners',[old['owner']])+[owner]))
            if obj['requires']!=old['requires']:old['bardRequires']=obj['requires']
            if '채찍' in old.get('weapons',[]) and '악기' not in old['weapons']:old['weapons'].append('악기')
            continue
        obj.update(id='ro_'+key.lower(),name=names.get(key,key),owner=owner,tier=2+(list(jobs).index(code)+int(job in ('rebellion','night_watch')))%3,label=label,expanded=True)
        for dest,attr in dict(range='Range',cast='CastTime',fixed='FixedCastTime',delay='AfterCastActDelay',cd='Cooldown',duration='Duration1',hits='HitCount',target='TargetType',element='Element',area='SplashArea').items():
            if attr in data:obj[dest]=levels(data[attr])

        if data.get('Type')=='Magic':obj['magic']=True
        if obj.get('target')=='Passive':obj.pop('target')
        req=data.get('Requires',{})
        if req.get('Weapon'):obj['weaponTypes']=list(req['Weapon'])
        if req.get('State')=='Mado':obj['mado']=True
        if data.get('DamageFlags',{}).get('Critical'):obj['critical']=True
        if data.get('Unit',{}).get('Range'):obj['area']=levels(data['Unit']['Range'])
        if key.startswith(('NW_','RL_')) or key in 'NC_BOOSTKNUCKLE NC_VULCANARM NC_ARMSCANNON NC_AXEBOOMERANG MT_SPARK_BLASTER MT_TRIPLE_LASER MT_ENERGY_CANNONADE'.split():obj['ranged']=True
        if key in ('SO_PSYCHIC_WAVE','SO_CLOUD_KILL','EM_VENOM_SWAMP','EM_CONFLAGRATION','EM_LIGHTNING_LAND'):
            obj['tickMs']=data['Unit']['Interval']
            duration=obj['duration']
            obj['pulses']=[(v+obj['tickMs']-1)//obj['tickMs'] for v in duration] if isinstance(duration,list) else duration//obj['tickMs']
        upper[key]=obj
# kRO 285, rAthena PR 10116, 10121, 10127
v=upper['TR_FUGUE_DES_FLECHES']
v.update(owners=['trouvere','troubadour'],weapons=['활','채찍','악기'])
def add(k,name,owner,no,m,req,**kw):
    upper[k]=dict(key=k,name=name,id='ro_'+k.lower(),tier=4,owner=owner,label=jobs[owner.title()],expanded=True,kro=no,max=m,requires=req,**kw)
add('MT_OVERDRIVE_PROTOCAL','超載協定','meister',6610,4,dict(MT_A_MACHINE=3,MT_ABR_M=1),target='Attack',area=4,range=7,hits=2,element='Weapon',cast=1000,fixed=500,cd=1000,delay=700,critical=True,ranged=True)
add('EM_ELEMENTAL_INTEGRATION','元素整合','elemental_master',6615,5,{'EM_SUMMON_ELEMENTAL_'+x:1 for x in 'ARDOR DILUVIO PROCELLA TERREMOTUS SERPENS'.split()},target='Self',cast=5000,fixed=1000,cd=3000,delay=1000)
add('NW_TACTICAL_REPOSITIONING','戰術重定位','night_watch',6634,1,dict(NW_INTENSIVE_AIM=1),target='Ground',range=9,cd=300,delay=1200)
upper['MG_SRECOVERY']['owners']=list(dict.fromkeys(upper['MG_SRECOVERY']['owners']+['sage']))
for owner,key,label,m,req in [('sage','SA_CASTCANCEL','取消施法',5,dict(SA_ADVANCEDBOOK=2)),('blacksmith','MC_INCCARRY','負重量上升',10,{}),('blacksmith','MC_PUSHCART','手推車使用',10,dict(MC_INCCARRY=5)),('blacksmith','MC_CHANGECART','改裝手推車',1,{}),('gunslinger','GS_DISARM','卸除武器',5,dict(GS_TRACKING=7))]:
    upper[key]=dict(key=key,id='ro_'+key.lower(),name=label,owner=owner,tier=2,max=m,requires=req,expanded=True,label=label)
upper['GS_DISARM'].update({'range': -9, 'hits': 1, 'ranged': True, 'cast': 1600, 'fixed': 400, 'delay': 1000, 'duration': 30000, 'element': 'Weapon', 'target': 'Attack', 'weaponTypes': ['Revolver', 'Rifle']})
upper['SA_CASTCANCEL'].update({'target': 'Self'})
upper['RL_FLICKER'].update({'area': 0})
upper['EM_PSYCHIC_STREAM']['name']='心靈波流'
for k,hits in [('EM_PSYCHIC_STREAM',-5),('EM_ELEMENTAL_BUSTER',-3),('SO_VARETYR_SPEAR',-3),('MT_RUSH_STRIKE',1)]:upper[k]['hits']=hits
for k in ['NW_HIDDEN_CARD']:upper[k]['target']='Self'
for n,data in [('renewal-hp',hp),('renewal-aspd',aspd),('upper',upper)]:save(n,data)
