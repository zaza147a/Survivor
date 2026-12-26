"""Import expanded job trees and Renewal data from rAthena 1c330583 db/re and TW names.csv."""
from pathlib import Path
import csv, json, re, sys
import yaml
root=Path(__file__).parent
src=Path(sys.argv[1])
def rows(name):
    return yaml.safe_load((src/(name+'.yml')).read_text(encoding='utf8'))['Body']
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
jobs=dict(zip('Super_Novice Super_Novice_E Hyper_Novice Gypsy Wanderer Trouvere Kagerou Oboro Shinkiro Shiranui'.split(),
              '超級初學者 進階超級初學者 終極初學者 冷豔舞姬 浪姬舞者 樂之舞靈 影狼 朧 流浪忍者 疾風忍者'.split(),strict=True))
hp=load('renewal-hp')
aspd=load('renewal-aspd')
aspd['source']['expanded']='db/re/job_aspd.yml @ 1c330583, Gypsy Shield from landgris official'
stats=rows('job_stats')
points=rows('job_basepoints')
speeds=rows('job_aspd')
base=load('ro-skill-tree')
base['jobs'].pop('super_novice_e',None)
skills=load('job-skills')
for key in ['al_teleport','al_warp','al_holywater','mc_inccarry']:
    skills['renewal'].pop('ro_'+key,None)
native={s['key']:s for j,g in base['jobs'].items() if j not in ('super_novice','super_novice_e') for s in g['skills']}
upper={k:v for k,v in load('upper').items() if not v.get('expanded')}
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
    if job=='gypsy':aspd['jobs'][job]['Shield']=-5
    tree=[]
    for skill in trees['Supernovice' if code=='Super_Novice' else code]:
        key=skill['Name']
        req={r['Name']:r['Level'] for r in skill.get('Requires',[])}
        obj=dict(key=key,max=skill['MaxLevel'],requires=req)
        if job=='super_novice' or job=='super_novice_e' and key in native:
            if key in native:
                obj['id']=native[key]['id']
                if job=='super_novice_e':obj.update(tier=3,owner=job)
                tree.append(obj)
            elif key in ('AL_TELEPORT','AL_WARP','AL_HOLYWATER','MC_INCCARRY'):
                obj['id']='sn_'+key.lower()
                tree.append(obj)
                record=load('renewal-skill-db')['skills'][key]
                assert record['rank']==obj['max'], key
                skills['renewal'][obj['id']]=dict(key=key,name=names[key],kind='highUtility',**record)
            continue
        if key=='ALL_FULL_THROTTLE':continue
        if key in upper:
            prev=upper[key]
            assert prev['requires']==req and prev['max']==obj['max'],key
            prev.setdefault('owners',[prev['owner']]).append(job)
            continue
        data=yaml.safe_load(db[key])[0]
        obj.update(expanded=True,label=label,id='ro_'+key.lower(),name=names.get(key,key),owner=job,
                   tier=2 if job=='gypsy' else 4 if code in ('Trouvere','Shinkiro','Shiranui','Hyper_Novice') else 3)
        for dest,attr in dict(range='Range',cast='CastTime',fixed='FixedCastTime',delay='AfterCastActDelay',cd='Cooldown',duration='Duration1',hits='HitCount',target='TargetType',element='Element',area='SplashArea').items():
            if attr in data:obj[dest]=levels(data[attr])
        pulses={'WM_SEVERE_RAINSTORM':12,'SS_FUUMASHOUAKU':20,'SS_KUNAIKAITEN':4,'SS_KUNAIKUSSETSU':8}
        if key in pulses:
            unit=data['Unit']
            obj.update(pulses=pulses[key],tickMs=unit['Interval'],area=levels(unit['Range']))
        if key=='HN_MEGA_SONIC_BLOW':obj.update(critical=True,duration2=data['Duration2'])
        if key=='HN_OVERCOMING_CRISIS':obj['name']='征服危機'
        if data.get('Type')=='Magic':obj['magic']=True
        if data.get('Type')=='Weapon' and isinstance(obj.get('range'),int) and obj['range']>3:obj['ranged']=True
        weapons=data.get('Requires',{}).get('Weapon',{})
        if weapons:obj['weapons']=[{'Bow':'활','Whip':'채찍','Musical':'악기','Huuma':'수리검','Dagger':'단검'}.get(k,k) for k in weapons if k!='Musical']
        if data.get('Requires',{}).get('State')=='Shield':obj['shield']=True
        upper[key]=obj
    if job=='super_novice':
        base['jobs'][job]=dict(inherits=[],skills=tree)
        skills['byJob'][job]=[r['id'] for r in tree]
    if job=='super_novice_e':base['jobs']['super_novice']['advancedSkills']=tree
for origin,owner,keys in [('Dancer','gypsy',['BD_ADAPTATION','DC_UGLYDANCE']),('Ninja','ninja',['NJ_NINPOU']),('Supernovice','super_novice',['MG_SRECOVERY'])]:
    for skill in trees[origin]:
        key=skill['Name']
        if key not in keys:continue
        obj=dict(key=key,id='ro_'+key.lower(),max=skill['MaxLevel'],name=names[key],expanded=True,
                 label=jobs['Gypsy'] if owner=='gypsy' else '忍者' if owner=='ninja' else '超級初學者',
                 owner=owner,tier=2,requires={r['Name']:r['Level'] for r in skill.get('Requires',[])})
        if owner=='ninja':obj['owners']=['ninja','ninja_f']
        upper[key]=obj
for j in ['super_novice','super_novice_e']:
    rows2=base['jobs']['super_novice']['skills' if j=='super_novice' else 'advancedSkills']
    have={r['key'] for r in rows2+base['jobs']['super_novice']['skills']}|set(upper)
    print(j,[(s['key'],k) for s in rows2 for k in s['requires'] if k not in have])
for n,data in [('renewal-hp',hp),('renewal-aspd',aspd),('ro-skill-tree',base),('job-skills',skills),('upper',upper)]:save(n,data)
