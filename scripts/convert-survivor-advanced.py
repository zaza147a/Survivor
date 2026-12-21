"""Adapt RAGX output from ro-assets-v1 to native Survivor layered sheets and STR.
Offline only. See docs/ADVANCED_ART.md for inputs. Requires RAGX, Pillow, numpy, PyYAML.
"""
import csv
import hashlib
import math
import json
import sys
from pathlib import Path

import numpy as np
import yaml
from PIL import Image
from ragx.commands.sprites_cmd import pack_sheet

source, dest = map(Path, sys.argv[1:3])
dest.mkdir(parents=True, exist_ok=True)
actions = 'idle walk sit pickup ready attack hurt freeze dead freeze2 attack2 attack3 cast'.split()
bodies = dict(zip(
    'lord_knight paladin sniper stalker assassin_cross star_emperor rune_knight royal_guard ranger guillotine_cross shadow_chaser'.split(),
    '로드나이트 팔라딘 스나이퍼 스토커 어쌔신크로스 성제 룬나이트 가드 레인져 길로틴크로스 쉐도우체이서'.split(), strict=True))
fourth = 'dragon_knight imperial_guard windhawk shadow_cross abyss_chaser sky_emperor'.split()
bodies.update({k:k for k in fourth})
jobs = 'Rune_Knight Royal_Guard Ranger Guillotine_Cross Shadow_Chaser Star_Emperor Dragon_Knight Imperial_Guard Windhawk Shadow_Cross Abyss_Chaser Sky_Emperor'.split()
labels = '盧恩騎士 皇家禁衛隊 遊俠 十字斬首者 魅影追蹤者 拳皇 龍爵 帝國聖衛軍 風鷹狩獵者 十字影武 深淵追跡者 天帝'.split()
catalog = dict(bodies={}, icons={}, str={}, jobs={})
if any(flag in sys.argv for flag in ('--genetic','--inquisitor','--arch-mage','--cardinal')):
    # Append only this route to a staged copy of the previously verified catalog.
    catalog = json.loads((dest/'catalog.json').read_text(encoding='utf8'))  # staged catalog
    bodies = {'creator':'크리에이터', 'genetic':'제네릭', 'biolo':'biolo'}
    fourth.append('biolo')
    jobs = ['Creator','Genetic','Biolo']
    labels = ['創造者','基因學者','生命締造者']
    if '--inquisitor' in sys.argv:
        bodies = {'champion':'챔피온','sura':'슈라','inquisitor':'inquisitor'}
        fourth.append('inquisitor')
        jobs = ['Champion','Sura','Inquisitor']
        labels = ['武術宗師','修羅','聖裁者']
    if '--arch-mage' in sys.argv:
        bodies = {'high_wizard':'하이위저드','warlock':'워록','arch_mage':'arch_mage'}
        fourth.append('arch_mage')
        jobs = ['High_Wizard','Warlock','Arch_Mage']
        labels = ['超魔導師','咒術士','禁咒魔導士']
    if '--cardinal' in sys.argv:
        bodies = dict(high_priest='하이프리', arch_bishop='아크비숍', cardinal='cardinal')
        fourth.append('cardinal')
        jobs = ['High_Priest','Arch_Bishop','Cardinal']
        labels = ['神官','大主教','樞機主教']
    if '--grf' in sys.argv:
        from ragx.grf import GrfArchive
        from ragx.commands import effects_cmd
        from ragx.sprite_build import export_sprite
        from ragx.textures import convert_texture
        folders = set("biolo adv_protection the_w_protection new_cart_cannon new_cart_tornado new_mandragora new_wallofthorn gn_illusiondoping.str helltree new_cartboost research_report wooden_fairy wooden_warrior".split())
        if '--inquisitor' in sys.argv:
            folders = set('inquisitor new_fallenempire new_gateofhell new_howlingoflion new_rampageblaster new_tigercannon sr_flashcombo.str 4iq_massivefblaster 4iq_secondflame 4iq_secondjudgement 4iq_thirdconsecration 4iq_thirdflamebomb 4iq_thirdpunish'.split())
        if '--arch-mage' in sys.argv:
            folders=set('new_soulexpansion new_chainlightning new_comet new_crimsonrock new_hellinferno new_jackfrost wl_telekinesis_intense.str rockdown frozen_slash crimsonarrow astralstrike destructive_hurricane climax allbloom rain_of_crystal mystery_illusion violent_quake tornado_storm storm_cannon deadly_projection'.split())
        if '--cardinal' in sys.argv:
            folders=set('arbitrium cardinal effligo new_adoramus new_judex new_pneumaticusprocella petitio'.split())
        (source/'out').mkdir(exist_ok=True)
        with GrfArchive(sys.argv[sys.argv.index('--grf')+1]) as grf:
            for name in bodies.values():
                for suffix in ('남','여'):
                    base = chr(92).join(('data','sprite','인간족','몸통',suffix,name+'_'+suffix))
                    export_sprite(grf,base+'.act',base+'.spr',source/'test')
                    if name == '아크비숍':
                        alt = base.replace(name, 'costume_1'+chr(92)+name)+'_1'
                        export_sprite(grf,alt+'.act',alt+'.spr',source/'test')
            for path in grf.namelist():
                if not path.startswith(effects_cmd.EFFECT_PREFIX) or not path.endswith('.str'):
                    continue
                parts = path.split(chr(92))
                if parts[-1].startswith('min_') or not (parts[3] in folders or '--genetic' in sys.argv and parts[3].startswith('acidified_zone_')):
                    continue
                effects_cmd.export_one(path,effects_cmd.strfmt.parse(grf.read(path)),grf,source/'test')
            for job in yaml.load((source/'skill_tree.yml').read_text(encoding='utf8'),Loader=yaml.CSafeLoader)['Body']:
                if job['Job'] not in jobs:
                    continue
                for row in job['Tree']:
                    key = row['Name'].lower()
                    if key == 'all_full_throttle':
                        continue
                    bmp = chr(92).join(('data','texture','유저인터페이스','item',key+'.bmp'))
                    (source/'out'/(key+'.png')).write_bytes(convert_texture(grf.read(bmp),bmp).png)


def save(name, data):
    (dest / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False))


def body(job, sex, suffix, *, alternate=False):
    path = source / 'test/인간족/몸통' / suffix / (bodies[job]+'_'+suffix)
    if alternate:
        path = path.parent / 'costume_1' / (path.name + '_1')
    data = json.loads(path.with_suffix('.json').read_text())
    image = Image.open(path.with_suffix('.png')).convert('RGBA')
    indices = Image.open(path.with_suffix('.idx.png'))
    palette = np.zeros((1, 256, 4), dtype=np.uint8)
    palette[0, np.asarray(indices)] = np.asarray(image)
    assert len(data['actions']) == 104 and indices.size == image.size
    # Native frames encode origin, not per-pose transforms. Bake mirrored and
    # rotated poses once, keeping the red channel as the source palette index.
    cache, pixels, origins, animation = {}, [], [], {}
    for i, name in enumerate(actions):
        group = data['actions'][8*i:8*i+8]
        dirs = []
        for entry in group:
            frames = []
            for frame in entry['frames']:
                layer, = frame['layers']
                x, y, index, flip = layer[:4]
                key = tuple(layer)
                if key not in cache:
                    assert 0 <= index < data['indexed_count']
                    left, top, w, h = data['frames'][index]
                    pose = indices.crop((left, top, left+w, top+h))
                    if flip:
                        pose = pose.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                    if len(layer)>4:
                        assert layer[4:10] == [255,255,255,255,1,1]
                        pose = pose.rotate(-layer[10], expand=True)
                    red = np.asarray(pose)
                    rgba = np.zeros((*red.shape,4), dtype=np.uint8)
                    rgba[:,:,0] = red
                    rgba[:,:,3] = (red != 0)*255
                    cache[key] = len(pixels)
                    pixels.append(rgba)
                    origins.append([pose.width//2-x, pose.height//2-y])
                frames.append([cache[key], *(frame['anchor'] or [0,0])])
            assert frames
            dirs.append(frames)
        animation[name] = dict(delay=round(group[0]['delay']*25), dirs=dirs)
    sheet, rects = pack_sheet(pixels)
    if alternate:
        job += '_alt'
    base = job+'_'+sex
    Image.fromarray(sheet).save(dest/(base+'.png'))
    Image.fromarray(palette).save(dest/(base+'.pal.png'))
    save(base+'.json', dict(image=base+'.png', palette=base+'.pal.png', palettes=1,
         frames=[r+o for r,o in zip(rects,origins,strict=True)], actions=animation))
    catalog['bodies'].setdefault(job,{})[sex] = dict(json='advanced/'+base+'.json', palettes=1)


if '--second-costumes' in sys.argv:
    # Original GRF costume_1 outfits only. Respect the playable route's gender.
    from ragx.grf import GrfArchive
    from ragx.sprite_build import export_sprite
    catalog = json.loads((dest/'catalog.json').read_text(encoding='utf8'))
    bodies = dict(rune_knight='룬나이트', royal_guard='가드', ranger='레인져',
                  guillotine_cross='길로틴크로스', shadow_chaser='쉐도우체이서',
                  genetic='제네릭', sura='슈라', warlock='워록', wanderer='원더러',
                  kagerou='kagerou', oboro='oboro')
    with GrfArchive(sys.argv[sys.argv.index('--second-costumes')+1]) as grf:
        for job, name in bodies.items():
            for sex in catalog['bodies'][job]:
                suffix = {'m':'남','f':'여'}[sex]
                base = chr(92).join(('data','sprite','인간족','몸통',suffix,'costume_1',name+'_'+suffix+'_1'))
                export_sprite(grf,base+'.act',base+'.spr',source/'test')
                body(job,sex,suffix,alternate=True)
    save('catalog.json',catalog)
    sys.exit()

if '--expanded' in sys.argv or '--four' in sys.argv:
    from ragx.grf import GrfArchive
    from ragx.sprite_build import export_sprite
    from ragx.textures import convert_texture
    catalog = json.loads((dest/'catalog.json').read_text(encoding='utf8'))
    bodies = dict(super_novice='슈퍼노비스', hyper_novice='hyper_novice', gypsy='집시',
                  wanderer='원더러', trouvere='trouvere', kagerou='kagerou', oboro='oboro',
                  shinkiro='shinkiro', shiranui='shiranui')
    four='--four' in sys.argv
    if four:
        bodies=dict(clown='클라운',minstrel='민스트럴',troubadour='troubadour',professor='프로페서',sorcerer='소서러',elemental_master='elemetal_master',whitesmith='화이트스미스',mechanic='미케닉',meister='meister',rebellion='rebellion',night_watch='night_watch')
    with GrfArchive(sys.argv[sys.argv.index('--four' if four else '--expanded')+1]) as grf:
        for job, name in bodies.items():
            for sex, suffix in [('m','남'),('f','여')]:
                if job in ('gypsy','wanderer','trouvere','oboro','shiranui') and sex=='m': continue
                if job in ('kagerou','shinkiro','clown','minstrel','troubadour') and sex=='f': continue
                base = chr(92).join(('data','sprite','인간족','몸통',suffix,name+'_'+suffix))
                export_sprite(grf,base+'.act',base+'.spr',source/'test')
                body(job,sex,suffix)
        catalog['bodies']['super_novice_e'] = catalog['bodies']['super_novice']
        names = set(grf.namelist())
        for row in json.loads(Path('scripts/survivor-upper.json').read_text(encoding='utf8')).values():
            if not row.get('expanded'): continue
            if four and row['owner'] not in {*bodies,'sage','blacksmith','gunslinger','bard'}: continue
            key=row['key'].lower()
            bmp=chr(92).join(('data','texture','유저인터페이스','item',key+'.bmp'))
            if bmp in names:
                (dest/(key+'.png')).write_bytes(convert_texture(grf.read(bmp),bmp).png)
                catalog['icons'][key]='advanced/'+key+'.png'
            for owner in row.get('owners',[row['owner']]):
                group=catalog['jobs'].setdefault(owner,dict(label=row['label'],skills={}))
                group['skills'][key]=dict(name=row['name'],passive=not row.get('target'),target=row.get('target'),effects=[])
    save('catalog.json',catalog)
    sys.exit()

for job in bodies:
    body(job, 'm', '남')
    body(job, 'f', '여')
    if job == 'arch_bishop':
        body(job,'m','남',alternate=True)
        body(job,'f','여',alternate=True)


def rows(name):
    return yaml.load((source/name).read_text(), Loader=yaml.CSafeLoader)['Body']


tree = {row['Job']:row.get('Tree',[]) for row in rows('skill_tree.yml')}
db = {row['Name']:row for row in rows('skill_db.yml')}
names = dict(csv.reader((source/'skillnamemap.csv').read_text(encoding='utf-8-sig').splitlines()))
# Additional TW names in the calculator's skills.json and supportskills.json.
names.update({
    "IQ_BLAZING_FLAME_BLAST":"烈焰爆彈", "DK_DRAGONIC_PIERCE":"神龍貫刺", "IG_IMPERIAL_PRESSURE":"霸權震域",
    "WH_WILD_WALK":"狂野疾行", "ABC_ABYSS_FLAME":"深淵之焰",
    "SKE_SKY_SUN":"天氣神陽", "SKE_SKY_MOON":"天氣神月", "SKE_STAR_LIGHT_KICK":"天星地行",
})
paths = sorted(p for p in (source/'test').rglob('*.json')
               if p.relative_to(source/'test').parts[0] not in ('.ragx-cache','인간족')
               and not p.name.startswith('min_'))
aliases = {'wl_telekinesis_intense':'wl_telekinesis_intense.json','bo_advance_protection':'adv_protection','bo_the_whole_protection':'the_w_protection',
           'gn_illusiondoping':'gn_illusiondoping.json','dk_dragonic_aura':'dragonnic_ora', 'wh_hawkboomerang':'hawkvumerang',
           'abc_abyss_slayer':'4abc_abyss_slayer', 'sj_fallingstar':'falling_star',
           'sj_newmoonkick':'newmoon_kick', 'sj_prominencekick':'prominence_kick'}


def matching(key):
    suffix = key.split('_',1)[1].replace('_','')
    for path in paths:
        parts = path.relative_to(source/'test').parts
        folder = parts[1] if parts[0] in fourth else parts[0]
        if (key.startswith("iq_") and folder.replace("_","")=="4"+key.replace("_","")) or folder in (aliases.get(key), key) or folder.removeprefix('new_').replace('_','') == suffix:
            yield path


def effect(path):
    data = json.loads(path.read_text())
    atlas = Image.open(path.with_suffix('.png')).convert('RGBA')
    if not data['max_key'] or not atlas.getbbox():
        return None
    textures = []
    for x,y,w,h in data['textures']:
        image = atlas.crop((x,y,x+w,y+h))
        name = hashlib.sha256(str(image.size).encode()+image.tobytes()).hexdigest()[:24]+'.png'
        textures.append(name)
        if not (dest/'effects'/name).exists():
            image.save(dest/'effects'/name)
    layers = []
    for layer in data['layers']:
        keys = [dict(f=k[0],t=k[1],pos=k[2:4],xy=k[4:12],af=k[12],ani=k[13],
                     d=k[14] if math.isfinite(k[14]) else 0,a=k[15],c=k[16:20],add=k[20]!=0) for k in layer['keys']]
        if keys and layer['tex']:
            layers.append(dict(tex=[textures[i] for i in layer['tex']],keys=keys))
    if not layers:
        return None
    return dict(fps=data['fps'],maxKey=data['max_key'],layers=layers)


(dest/'effects').mkdir(exist_ok=True)
for job,label in zip(jobs,labels,strict=True):
    skills = {}
    for row in tree[job]:
        code = row['Name']
        if (any(flag in sys.argv for flag in ('--genetic','--inquisitor','--arch-mage','--cardinal'))) and code=='ALL_FULL_THROTTLE':continue
        key = code.lower()
        info = db[code]
        icon = (source/'out'/(key+'.png')).read_bytes()
        (dest/(key+'.png')).write_bytes(icon)
        catalog['icons'][key] = 'advanced/'+key+'.png'
        passive = info.get('TargetType','Passive') == 'Passive'
        effects = []
        def priority(p):
            return ('bottom' in p.stem or 'cast' in p.stem or 'end' in p.stem,
                    len(p.stem),str(p))
        for path in sorted(matching(key), key=priority):
            data = effect(path)
            if not data:
                continue
            fx = 'str_'+key+'_'+str(len(effects))
            save('effects/'+fx+'.json',data)
            catalog['str'][fx] = 'advanced/effects/'+fx+'.json'
            effects.append(dict(id=fx,source=path.relative_to(source/'test').with_suffix('.str').as_posix()))
        skills[key] = dict(name=names.get(code,info['Description']),passive=passive,
                           target=info.get('TargetType','Passive'),effects=effects)
    print(job,len(skills),sum(bool(s['effects']) for s in skills.values()))
    catalog['jobs'][job.lower()] = dict(label=label,skills=skills)
save('catalog.json',catalog)
