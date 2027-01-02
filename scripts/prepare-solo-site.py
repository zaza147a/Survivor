"""Build the browser-only Survivor site from the player client."""

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]

STARTER_STATS = {1101: (25, 0, 3), 1201: (17, 0, 3), 1301: (38, 0, 3),
                     1501: (23, 0, 3), 1601: (15, 30, 3), 1701: (15, 0, 3), 13101: (30, 0, 2)}

# Each variant uses the same identified resource as the listed icon source.
# Resource keys were compared against itemInfo.lua blob 82c46dcae9dab75731d9a211f1392d09b1fd256c.
# Slots, stats and jobs come from the variant's own data.
OPEN_GEAR_VARIANTS = {
    "Sword_": (1101, "weapon", "검", ("novice", "swordsman", "merchant", "thief")),
    "Dirk_": (1210, "weapon", "단검", ("novice", "swordsman", "merchant", "thief", "archer", "mage", "ninja", "soul_linker")),
    "Doom_Slayer_": (1370, "weapon", "양손도끼", ("swordsman", "merchant")),
    "Chain_": (1519, "weapon", "클럽", ("swordsman", "merchant", "acolyte")),
    "Wand_": (1604, "weapon", "롯드", ("novice", "mage", "acolyte", "soul_linker")),
    "Composite_Bow_": (1704, "weapon", "활", ("archer", "thief")),
    "Chain_Mail_": (2314, "armor", None, ("swordsman", "merchant", "thief")),
    "Plate_Armor_": (2316, "armor", None, ("swordsman",)),
    "Ring_": (2601, "acc", None, ()),
    "Glove_": (2604, "acc", None, ()),
}


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected one match for {old!r}")
    return text.replace(old, new, 1)


def replace_section(source, start, stop, replacement):
    """Patch a single bounded section of the bundled engine, retaining stop."""
    if source.count(start) != 1:
        raise ValueError(f"Expected one start marker {start!r}")
    left = source.index(start)
    right = source.index(stop, left + len(start))
    return source[:left] + replacement + source[right:]


def renewal_only_combat(source):
    # Remove the old two-rate element table and all consumers including hints.
    source = replace_section(source, 'const a8=1.5,s8=.75,vv=', 'function i8(a)', '')
    source = replace_section(source, 'hitElementMult(e,t){', 'elementFor(e,t){', '')
    source = replace_once(source, 'l=r?n8(r.element):[],c=r?o8(r.element):null',
                          '{weak:l,resist:c}=survivorElementGroups(a)')
    source = replace_once(source, '...c?[`${d("Resiste")}: ${d(_u[c])}`]',
                          '...c.length?[`${d("Resiste")}: ${c.map(h=>d(_u[h])).join(", ")}`]')
    # Six-stat affixes survive. The legacy skill-damage affix and refine
    # multiplier must not be reactivated by an old inventory snapshot.
    source = replace_section(source, 'function B_(a){const starter=', 'function kn(a,e=', '')
    source = replace_section(source, 'for(const{skill:k,dmg:M}of ME(v.affixes,ed(v.refine)))', 'for(const k of v.cards)', '')
    source = replace_once(source, 'if(y>0)coffeeImpact(this,e,t,s);for(const C of ns.hit)C(this,e,y,s);',
                          'if(y>0&&!s.survivorSecondary)coffeeImpact(this,e,t,s);')
    # Ranged basic hits use the same area resolver as other Survivor splash hits.
    source = replace_section(source, 'if(rule.bounces){', 'if(rule.pulses){', '')
    source = replace_section(source, 'const k=n.ext.critSplash??0;', 'if(e.flash=110,', '')
    # Run cards and explicit global buffs remain. Retire automatic +3% damage
    # per run level and the matching tooltip, including its old base damage.
    source = replace_once(source, 't.damageMult*=1+lg*r,t.maxHp*=', 't.maxHp*=')
    source = replace_once(source, 'dg as lg,', '')
    source = replace_once(source, 'this.runItems.apply(t);',
                          't.ext.skillMaxHp=t.maxHp,this.runItems.apply(t);survivorChestDamageRates(t.ext);')
    source = replace_once(source, 't.maxHp*=1+Qv*r,',
                          't.ext.skillMaxHp=Math.max(30,Math.round(t.ext.skillMaxHp)),t.maxHp*=1+Qv*r,')
    source = replace_section(source, 'gain:d("Nv {n}: +{d}% de daño', ',subtitle:d(i<a.maxSkills',
                             'gain:"本局 Lv."+(a.level-a.pendingLevelUps+1)+" · 最大 HP +"+Qe(Qv*100,1)+"%"')
    source = replace_section(source, 'm=[],f=((A=(O=r.cfg)', 'm.push(...survivorTimingRows(a,r));',
                             'm=[],g=(1+c.dmg)*a.damageMultiplier()*(coffeeEffects(a,e)?.damage??1);if(g!==1)m.push(["傷害加成",go(g-1)]);')
    source = replace_once(source, 'N>0&&m.push(["Crítico",', '(e===a.basicAttack||survivorSkillCanCrit(e))&&N>0&&m.push(["Crítico",')
    source = replace_section(source, 'const B=r.has("magic")?"MATK":', 'z=survivorUpgradeSummary(',
                             'const U=survivorSpreadKind(a,{src:e})==="echo"?"魔力回響 · 0.35 秒後，依各目標結算 50% 傷害":"",')
    source = replace_once(source, '<div class="st-note">${d("Daño")}: ${U.join(" · ")}</div>',
                          '${U?`<div class="st-note">${U}</div>`:""}')
    # Unclassified attacks cannot roll native fractional flee or subtract flat armor.
    source = replace_once(source, ',o=this.buffValue("flee"),i=o>0?1-(1-this.stats.flee)*(1-o):this.stats.flee;', ';')
    source = replace_once(source, 'bL as Jr,', '')
    source = replace_once(source, 'hJ as wq,', '')
    source = replace_once(source, 'Jr(ax+1)-Jr(ax)', 'survivorDefReduction(ax+1)-survivorDefReduction(ax)')
    # Renewal poison and bleeding own their timers. Discard stale native DOT
    # payloads, including saved damage multipliers and the old burn proc.
    source = replace_section(source, 'if(p.hiddenUntil>this.time&&this.holdDots(p,e)', 'if(p.coffeeDummy)', '')
    source = replace_section(source, ',s.woundMax&&s.bleed&&y>0', 'if(s.freezeNova&&', ';')
    source = replace_section(source, 's.burn&&s.burn>0&&y>0&&this.ignite(', 'f&&this.critFx(e)', '')
    source = replace_section(source, 'ignite(e,t,s,n=!1,o=H8){', 'logDamage(e,t,s', 'ignite(){}')
    source = replace_section(source, 'independentDamageScale(src){', 'applyStatus(e,t){', '')
    source = replace_once(source, '*this.independentDamageScale("endure")', '')
    source = replace_section(source, 'const poison=t.poison&&!t.poisonAlreadyScaled?', 'const s=!!e.def.boss;', '')
    source = replace_once(source, 'if(t.slow&&(e.slowUntil=', 't.slow&&(e.slowUntil=')
    source = replace_section(source, ',poison){this.dotSeen=!0;', 'if(t.weaken&&', ';')
    source = replace_section(source, 'addPoison(e,t,s,n,o,i=0){', 'deathEffects(e,t){', '')
    spread = 'this.stats.poisonSpread>0&&e.poisonUntil>this.time&&this.spreadPoison(e),'
    if source.count(spread) != 2:
        raise ValueError("Unexpected poison propagation hooks")
    source = source.replace(spread, '')
    return replace_section(source, 'function coffeeTargetMultiplier(stats,monster){',
                           '// Live ES imports', '')


def renewal_damage_engine(source):
    # MJ already adds Renewal status ATK/MATK. The old power curve, job jumps,
    # poison INT bonus and cooldown compensation would all scale the result again.
    source = replace_section(source, 'const uU=15.46,', 'const bU=.02,', '')
    source = replace_once(source, 'xJ as bL,', '')
    source = replace_once(source, 'SJ as dg,', '')
    source = replace_once(source, 'SJ=.03,', '')
    source = replace_once(source, 'vU as hJ,', '')
    source = replace_once(source, 'xr as hq,hU as hr,mU as hs,pU as ht,', '')
    source = replace_section(source, 't.powerMelee*=xr(t.atk,e)', 't.haste+=', '')
    source = replace_section(source, 'const d=i.cooldown();i.type!=="buff"', 'i.cdBase=l;', '')
    source = replace_section(source, 'power(e){const a=this.has("hybrid")?', 'piercesAll(){',
                             'power(){return 1}poisonX(){return 1}')
    source = replace_once(source, '_(this,"dmgScale",1);', '')
    source = replace_section(source, 'n=this.has("basic")&&this.mirrorMult===1&&e.buffValue("shadowBasic")', 'l=this.towerExtra(e)',
                             'n=1,r=0,i=a.dmg+_u(o.dmg,Ap.dmg),')
    return source


# Register drops independently of playable jobs.
MINE_WEAPONS = json.loads((ROOT / "scripts/survivor-mine-weapons.json").read_text())
# This catalog also holds clock tower weapons, which retain ordinary quality.
MINE_SPECIAL_IDS = {str(i) for w in MINE_WEAPONS.values() if w.get("plan") for i in (w["fromId"], w["id"])}
MAP_ART = ROOT / "assets/ragx-map-items"
MAP_IMAGES = json.loads((MAP_ART / "report.json").read_text())
JOB_LABELS = {"druid":"德魯伊","summoner":"召喚師","super_novice":"超級初學者","swordsman": "劍士", "mage": "魔法師", "archer": "弓箭手", "acolyte": "服事",
            "thief": "盜賊", "merchant": "商人", "taekwon": "跆拳少年", "ninja": "忍者",
            "gunslinger": "神槍手", "knight": "騎士", "crusader": "十字軍", "wizard": "巫師",
            "sage": "賢者", "hunter": "獵人", "bard": "吟遊詩人", "dancer": "舞孃",
            "priest": "祭司", "monk": "武僧", "assassin": "刺客", "rogue": "流氓",
            "blacksmith": "鐵匠", "alchemist": "鍊金術師", "star_gladiator": "拳聖", "soul_linker": "悟靈士"}

RAGX_EQUIPMENT = set(map(int, MAP_IMAGES)) | {
    1205, 1366, 1387, 1422, 1484, 1690, 1694, 2147, 2267, 5125, 13035, 16000, 21001,
    1363, 1523, 1552, 1916, 1917, 1967, 2106, 2146, 2279, 2313, 2326, 2347,
    5007, 5011, 5014, 5053, 15012, 28705,
}


def verified_ragx_images(directory):
    index = json.loads((ROOT / "scripts/survivor-ragx-items.json").read_text())
    report = json.loads((directory / "report.json").read_text(encoding="utf-8"))
    if report["ragx"] != index["ragx"]:
        raise ValueError("Unexpected RAGX revision")
    images = {}
    for item_id, source in index["items"].items():
        for field, suffix in (("item", ""), ("collection", "_art")):
            name = f"{item_id}{suffix}.png"
            data = (directory / name).read_bytes()
            info = report["files"][name]
            size = [int.from_bytes(data[i:i+4], "big") for i in (16, 20)]
            expected = [24, 24] if field == "item" else [72 if item_id == "13035" else 75, 100]
            if (not data.startswith(b"\x89PNG\r\n\x1a\n")
                    or data[12:16] != b"IHDR" or size != expected or info["size"] != size
                    or hashlib.sha256(data).hexdigest() != info["sha256"]
                    or info["sourceSha256"] != source[field]):
                raise ValueError(f"Corrupt RAGX output {name}")
            images[name] = data
    if set(images) != set(report["files"]):
        raise ValueError("Unexpected entries in RAGX report")
    return images


def register_ragx_items(directory, client, equipment, registrations):
    images = verified_ragx_images(directory)
    for id, pair in MAP_IMAGES.items():
        for key, suffix in (("item",""), ("collection","_art")):
            name = f"{id}{suffix}.png"
            data = (MAP_ART / name).read_bytes()
            size = [int.from_bytes(data[i:i+4],"big") for i in (16,20)]
            valid_sizes = [[24,24]] if key=="item" else [[72,100],[72,96],[75,100]]
            if name=="20748.png": valid_sizes = [[23,24]]
            if size not in valid_sizes or size != pair[key]["size"] or hashlib.sha256(data).hexdigest()!=pair[key]["sha256"]:
                raise ValueError(f"Invalid map item image {name}")
            images[name] = data
    locations = {"Right_Accessory":"acc","Garment":"garment","Shoes":"shoes","Both_Accessory":"acc","Head_Low": "head_low", "Left_Hand": "shield", "Head_Top": "head_top", "Head_Mid": "head_mid",
                 "Armor": "armor", "Both_Hand": "weapon", "Right_Hand": "weapon"}
    weapons = {"1hAxe":"도끼","Gatling":"개틀링건","Grenade":"그레네이드건","Shotgun":"샷건","Rifle":"라이플","Bow":"활", "Revolver":"권총", "Huuma":"수리검", "Knuckle":"너클", "2hStaff":"롯드", "Katar":"카타르","1hSword":"검","1hSpear":"창", "2hSpear":"양손창", "2hSword":"양손검", "Staff":"롯드", "2hAxe": "양손도끼", "Mace": "클럽", "Book": "책", "Musical": "악기",
               "Whip": "채찍", "Dagger": "단검"}
    jobs = {"Summoner":"summoner","Spirit_Handler":"summoner","SuperNovice":"super_novice","Novice":"super_novice","KagerouOboro":"ninja","Swordman": "swordsman", "StarGladiator": "star_gladiator",
            "SoulLinker": "soul_linker", "BardDancer": "bard", "Rebellion":"gunslinger"}
    items = {}
    for row in equipment.values():
        item_id = row["Id"]
        if item_id not in RAGX_EQUIPMENT:
            continue
        dual_head = len(row["Locations"]) > 1 and set(row["Locations"]) <= {"Head_Top","Head_Mid","Head_Low"}
        if len(row["Locations"]) != 1 and not dual_head:
            raise ValueError(f"Unsupported restrictions for {item_id}")
        slot = ("head_top" if "Head_Top" in row["Locations"] else "head_mid") if dual_head else locations[next(iter(row["Locations"]))]
        base = {"atk": row.get("Attack", 0), "matk": row.get("MagicAttack", 0),
                "def": row.get("Defense", 0), "elv": row.get("EquipLevelMin", 1)}
        restrictions = {}
        allowed = row.get("Jobs", {})
        if allowed and not allowed.get("All"):
            restrictions["jobs"] = [jobs.get(job, job.lower()) for job, enabled in allowed.items()
                                    if enabled]
            restrictions["jobs"] = list(dict.fromkeys(restrictions["jobs"]))
        if slot == "weapon":
            base["wlv"] = row["WeaponLevel"]
            restrictions["wtype"] = weapons[row["SubType"]]
            if row["SubType"] in {"Musical", "Whip"}:
                restrictions["gender"] = "m" if row["SubType"] == "Musical" else "f"
        entry = {"slots": row.get("Slots", 0)}
        for field, suffix in (("icon", ""), ("art", "_art")):
            name = f"{item_id}{suffix}.png"
            entry[field] = "items/" + name
            (client / "assets" / entry[field]).write_bytes(images[name])
        items[str(item_id)] = entry
        registrations.append(f'te({item_id},"{slot}",{entry["slots"]},'
                             f'{json.dumps(base)},{json.dumps(restrictions, ensure_ascii=False)});')
    if set(map(int, items)) != RAGX_EQUIPMENT:
        raise ValueError("Incomplete RAGX equipment definitions")
    return items


def released_map_rows(release):
    """Join audited monsters/cards to exact source spawns, without mixing nearby maps."""
    def data(key):
        return json.loads((ROOT / "scripts" / f"survivor-{key}.json").read_text(encoding="utf-8"))

    candidates = {row["id"]: row for row in data("region-monster-candidates")["maps"]}
    names = {"moc_pryd01": "金字塔 1F", "moc_prydn1": "夢魘金字塔 B1", "moc_prydn2": "夢魘金字塔 B2", "pay_dun00": "斐揚洞穴 1F", "gef_fild09": "吉芬原野 09"}
    spawns = data("renewal-spawns")
    regions = spawns["regions"]
    names["shadow_only"] = "影子專屬地圖"
    names.update({key: entry["name"] for key, entry in spawns["mapSources"].items()})
    catalog = data("renewal-monsters")["monsters"]
    native = {value: key for key, value in data("renewal-monster-map")["mapping"].items()}
    items = data("renewal-drop-items")["items"]
    result = []
    areas = data("areas")
    for region, keys in release["regions"].items():
        if areas.get(region, {}).get("bioCard"):
            continue
        for key in keys:
            if key == "moc_pryd06":
                result.append(candidates[key])
                continue
            rows = []
            # Custom shadow hunt uses the Lux arena and its eight combatants.
            origin = "ch1zero1" if key == "shadow_only" else region
            for spawn in regions[origin]["maps"]["ch1zero1" if key == "shadow_only" else key]:
                mid = spawn["id"]
                if mid not in release["monsters"]:
                    continue
                monster = catalog[str(mid)]
                cards = [item["Id"] for drop in monster["Drops"]
                         if (item := items.get(drop["Item"])) and item["Type"] == "Card"
                         and item["Id"] in release["cards"]]
                if not cards and any(items.get(drop["Item"],{}).get("Type")=="Card" for drop in monster["Drops"]):
                    raise ValueError(f"Missing released card for {key}/{mid}")
                rows.append(dict(id=mid, nativeId=native[mid], weight=spawn["count"],
                                 spawnType=spawn["spawnType"], level=monster["Level"],
                                 cardIds=cards, noCard=not cards, mvp=bool(monster["Modes"].get("Mvp")),
                                 **{"class": "Normal" if spawn.get("wave") else monster["Class"]}))
            name = names[key] if key in names else candidates[key]["name"]
            if region == "byalan":
                name = "普通" + name
            result.append(dict(region=region, id=key, name=name, monsters=rows))
    originals = {m["id"]:m for m in result}
    for key, area in areas.items():
        if "bioCard" not in area or key not in release["regions"]:
            continue
        cards = [area["bioCard"], 301061, 301062]
        rows = [dict(row, cardIds=cards, noCard=False, level=area["bioLevel"])
                for row in originals[area["terrain"]]["monsters"] if not row["mvp"]]
        result.append(dict(region=key, id=key, name=area["name"], monsters=rows))
    return result


def prepare_client(client, ragx_items=None):
    bundle = client / "build" / "main-B5fPZH1M.js"
    source = bundle.read_text(encoding="utf-8")
    cloud_url = os.environ.get("SURVIVOR_SUPABASE_URL", "").rstrip("/")
    cloud_key = os.environ.get("SURVIVOR_SUPABASE_PUBLISHABLE_KEY", "")
    if cloud_url or cloud_key:
        if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", cloud_url) or not re.fullmatch(r"sb_publishable_[\w-]+", cloud_key):
            raise ValueError("Expected a Supabase project URL and publishable key")
        shutil.copyfile(ROOT / "scripts/survivor-cloud.mjs", bundle.parent / "survivor-cloud.mjs")
        for name in ("survivor-room.mjs", "survivor-party.mjs"):
            shutil.copyfile(ROOT / "scripts" / name, bundle.parent / name)
        source = ('import {mountCloud,registerPostman} from "./survivor-cloud.mjs";\n'
                  'import {mountParty} from "./survivor-party.mjs";let survivorParty,survivorCloud;\n'
                  'import * as survivorSaveApi from "./survivor-solo-card-controls.mjs";\n'
                  'const survivorCloudConfig=' + json.dumps(dict(url=cloud_url, key=cloud_key)) + ';\n' + source)
    source = 'import {prepareTrainingAssets,prepareExpeditionAssets,createTimedSoloExpedition,supportsTimedSoloExpedition,timedSoloMvpIds,readySourceMaps,sourceMapFinalCandidates,adaptSourceMapExpedition,pickSourceMonster,ordinaryMonsterGrowth} from "./survivor-expedition.mjs";\n' + source
    release = json.loads((ROOT / "scripts" / "survivor-region-release.json").read_text(encoding="utf-8"))
    source = "const survivorRegionCandidates=" + json.dumps(released_map_rows(release), ensure_ascii=False, separators=(",", ":")) + ";\n" + source
    source += """
function survivorReadyMaps(region){
  const candidates=survivorRegionCandidates.filter(map=>map.region===region).map(map=>({...map,
    monsters:map.monsters.map(row=>{
      const boss=Xe[row.nativeId]?.boss;
      // iz_dun05 has 25 ordinary King Dramoh spawns despite Boss status immunity.
      if(map.id==="iz_dun05"&&row.nativeId==="king_dramoh"&&row.spawnType==="monster")
        return {...row,class:"Normal"};
      return boss?{...row,class:"Boss"}:row;
    })}));
  return readySourceMaps(candidates,region,{
    monsterReady:row=>!!Xe[row.nativeId]&&!!survivorMonsterCatalog[row.id],
    cardReady:id=>!!Zt[id]&&!!survivorOriginalCards[id]
  });
}
function survivorSourceRegion(region,sourceId){
  const owner=survivorRegionCandidates.find(x=>x.id===sourceId)?.region;
  return survivorAreas[owner]?.parent===region?owner:region;
}
function survivorRaidReductionLabel(m){
  return "革新減傷 "+(100-m.RaidDamageTaken)+"%（"+m.RaidDamageSource+"）";
}
function survivorRaidFor(options){
  if(!options?.raid)return;
  const raid=options.customRaid?(options.runeZone?runeRoute(options.runeZone,options.runeMods):gauntletRaid()):survivorRaids.find(r=>r.sourceId===options.sourceId);
  if(raid?.custom&&options.sourceId!==raid.sourceId)throw Error("無效的極限連戰地圖");
  if(raid&&raid.bosses.at(-1)===options.finalId)return raid;
  // Checkpoints from the first release use the old last boss as their route key.
  if(raid?.previousCount&&options.finalId===raid.bosses[raid.previousCount-1])
    return {...raid,bosses:raid.bosses.slice(0,raid.previousCount)};
  throw Error("無效的副本路線");
}
function survivorMapSheets(region,options){
  if(!options?.sourceId)return [];
  const source=survivorReadyMaps(survivorSourceRegion(region,options.sourceId)).find(map=>map.id===options.sourceId);
  if(!source)throw new Error("Unknown expedition source");
  return [...new Set([...source.monsters.map(row=>row.id),...(survivorRaidFor(options)?.bosses??[]),options.finalId].filter(Boolean).map(id=>Xe[id].sprite??id))];
}
// Only the final instance becomes a boss. Keep the shared definition unchanged
// so that normal enemies of the same species are still cleared at 600 s.
function survivorFinalDef(game,id){
  const final=game.script.survivorSourcePlan?.final;
  const def=survivorWaveDef(game,id);
  if(final?.kind==="boss"&&final.id===id)return {...def,boss:"mini"};
  return final?.kind==="elite"&&final.id===id?{...def,boss:"mini",survivorEliteFinal:true}:def;
}
// Stationary finals cannot follow the player back from an off-screen spawn.
function survivorFinalSpot(game,id,planned){
  const final=game.script.survivorSourcePlan?.final;
  const mvp=game.script.survivorRaid?true:final?final.id===id&&final.kind==="mvp":game.script.survivorExpeditionVersion===1&&Xe[id]?.boss==="mvp";
  const stationary=final?.id===id&&[6,10].includes(survivorMonsterCatalog[survivorMonsterMapping[id]]?.Ai);
  if(!mvp&&!stationary&&(!final||final.id!==id||planned&&game.spawnable(planned.x,planned.y)))return;
  const {x,y}=game.player;
  game.walk?.updateFlow(x,y);
  let nearby,reachable;
  for(const distance of [224,192,160,128,96]){
    for(let i=0;i<16;i++){
      const angle=Math.PI*(1+i/8),dx=distance*Math.cos(angle),dy=distance*Math.sin(angle);
      const spot={x:x+dx,y:y+dy};
      if(!game.spawnable(spot.x,spot.y))continue;
      reachable??=spot;
      let clear=true;
      for(let step=1;game.walk&&step<10;step++){
        if(!game.walk.walkable(x+step*dx/10,y+step*dy/10)){clear=false;break}
      }
      if(!clear)continue;
      nearby??=spot;
      const point=game.world3d.project(spot.x,spot.y),screen=game.app.screen;
      if(point.x>64&&point.x<screen.width-100&&point.y>120&&point.y<screen.height-100)return spot;
    }
  }
  return nearby??reachable??{x,y};
}
function survivorWaveDef(game,id){
  const source=game.script.survivorSourcePlan,def=Xe[id];
  if(!source||!def)return def;
  // Keep sprite geometry, never run the old encounter AI in a source-map wave.
  if(def.boss==="mvp"&&!survivorMonsterCatalog[survivorMonsterMapping[id]]?.Modes?.Mvp)return {...def,boss:undefined};
  if(id==="king_dramoh"&&source.sourceId==="iz_dun05")return {...def,boss:undefined};
  if(!def.hatch&&!def.fuse&&!def.sprout&&!def.flee&&!def.ranged&&!def.regen)return def;
  const {hatch,fuse,sprout,flee,ranged,regen,...clean}=def;
  return clean;
}
function survivorExpeditionBase(base,region){
  if(region!=="geffen"||!supportsTimedSoloExpedition(base)||base.bosses.some(boss=>boss.id==="orc_lord"))return base;
  return {...base,bosses:[{id:"orc_lord",t:600},...base.bosses]};
}
function survivorNewExpedition(region,options){
  if(options?.sourceId)return options;
  const source=survivorReadyMaps(region)[0];
  if(source)return {sourceId:source.id,finalId:sourceMapFinalCandidates(source)[0].id};
}
function survivorAdaptExpedition(base,region,options){
  if(options?.sourceId){
    const owner=survivorSourceRegion(region,options.sourceId);
    const route=survivorRaidFor(options);
    const maps=survivorReadyMaps(owner).map(m=>route&&m.id===route.sourceId?{...m,bosses:[],mvps:route.bosses}:m);
    const next=adaptSourceMapExpedition(base,owner,maps,options);
    if(route){
      next.survivorRaid=route;
      next.survivorExpedition.raid=true;
      if(route.custom)next.survivorExpedition.customRaid=true;
      if(route.custom&&route.routeId!=="gauntlet"){
        next.survivorExpedition.runeZone=route.routeId;
        if(route.mods)next.survivorExpedition.runeMods=route.mods.code;
      }
      next.bosses=route.bosses.map(id=>({id,t:route.bossOnly?0:600}));
    }
    next.fixedRewards=survivorFixedRewards(options.sourceId,next.survivorSourcePlan.monsters,route,options.finalId);
    const map="terrain/"+options.sourceId;
    return {...next,map,start:re.maps.get(map).start};
  }
  return createTimedSoloExpedition(survivorExpeditionBase(base,region),id=>Xe[id]?.boss==="mvp",options);
}
function survivorChooseWaveMonster(game,pool){
  const rows=game.script.survivorSourcePlan?.monsters;
  return rows?pickSourceMonster(rows,ge):pool[Math.floor(ge()*pool.length)];
}
"""
    raid = json.loads((ROOT / "scripts/survivor-raids.json").read_text())
    # Keep original mob_db values separate from the agreed instance rule.
    for mid, mob in raid["monsters"].items():
        # Only the boss's own verified card can be exchanged. Drop order is irrelevant.
        mob["RaidCard"] = raid["exchangeCards"].get(mid)
        if mob["RaidCard"] is not None:
            pool = [raid["items"].get(drop["Item"], {}) for drop in mob["Drops"] + mob.get("MvpDrops", [])]
            if not mob["Modes"].get("Mvp") or not any(row.get("category") == "card" and row["Id"] == mob["RaidCard"] for row in pool):
                raise ValueError(f"Invalid raid exchange card for {mid}")
        confirmed = raid["twDamageTaken"].get(mid)
        original = mob["DamageTaken"]
        rate = confirmed if confirmed is not None else original if original != 100 else raid["defaultRaidDamageTaken"]
        if type(rate) is not int or not 0 <= rate <= 100:
            raise ValueError(f"Invalid raid damage rate for {mid}")
        if mob.get("BlackFlame"):
            mob.update(RaidDamageTaken=0.01, RaidDamageSource="黑炎王座")
            continue
        mob["RaidDamageTaken"] = rate
        mob["RaidDamageSource"] = "台服已核實" if confirmed is not None else (
            "資料庫明列，台服未核實" if original != 100 else "暫定，台服未核實")

    source = replace_once(source,"cards:W.runCards,","cards:W.runCards,raidDrops:W.raidDrops,customRaid:!!W.script?.survivorRaid?.custom,raidFinal:W.script?.survivorRaid?.bosses.at(-1),runeZone:W.script?.survivorExpedition?.runeZone,runeMods:W.script?.survivorRaid?.mods?.code,runeBonus:W.script?.survivorRaid?.mods?runeBonus(W):0,")
    source = replace_once(source,"cards:a.runCards,","cards:a.runCards,raidDrops:a.raidDrops,customRaid:!!(a.survivorExpedition?.customRaid||a.script?.survivorRaid?.custom),raidFinal:a.script?.survivorRaid?.bosses.at(-1),runeZone:a.script?.survivorExpedition?.runeZone,runeMods:a.script?.survivorRaid?.mods?.code,runeBonus:a.script?.survivorRaid?.mods?runeBonus(a):0,")
    source = replace_once(source,"this.runCards=[...e.runCards]","this.survivorRolls=e.survivorRolls,this.survivorZenyClock=e.survivorZenyClock,this.raidDrops=e.raidDrops?.slice(),this.runCards=[...e.runCards]")
    shadow = json.loads((ROOT / "scripts/survivor-shadow.json").read_text(encoding="utf8"))
    raid["materials"].update({k:v["name"] for k,v in shadow.items()})
    raid["materials"]["1001253"]="影子附魔能源石"
    raid["materials"].update({"980200":"極限勳章","980201":"符文砂","980202":"封印晶核","980203":"工匠石"})
    raid["materials"].update({str(t["plan"]):t["material"] for t in MINE_WEAPONS.values() if "plan" in t})
    source = "const survivorMineWeapons="+json.dumps(MINE_WEAPONS,ensure_ascii=False,separators=(",",":"))+";\n"+source
    source = "const survivorRaids=" + json.dumps(raid["routes"], ensure_ascii=False) + ",survivorRaidMaterials=" + json.dumps(raid["materials"], ensure_ascii=False) + ";\n" + source
    source = replace_once(source, 'if(t&&!s&&this.time-this.hostLag>=t.t){',
                          'if(t&&!s&&this.time-this.hostLag>=t.t&&(!this.script.survivorRaid||(!this.bosses.some(b=>!b.dead)&&(!this.nextBoss||this.mvpsKilled.includes(this.script.bosses[this.nextBoss-1].id))))){')
    source = replace_once(source, 'this.script.bosses.length-this.nextBoss-(this.rareId&&h.id!==this.rareId?1:0)<=0&&!this.script.throne?',
                          '(this.script.survivorRaid||this.script.bosses.length-this.nextBoss-(this.rareId&&h.id!==this.rareId?1:0)<=0)&&!this.script.throne?')
    source = replace_once(source, 'this.bossArena=!this.script.throne&&e.nextBoss>=this.script.bosses.length',
                          'this.bossArena=!this.script.throne&&(this.script.survivorRaid?e.nextBoss>0:e.nextBoss>=this.script.bosses.length)')
    # Each gauntlet spawn resets the native, persisted MVP deadline. Give legacy
    # saves without a per-wave clock a fresh interval the first time they resume.
    source = replace_once(source, 'this.mvpUntil=h.id===this.rareId||y?fr:this.time+tb',
                          'this.mvpUntil=gauntletMode(this)==="gauntlet"?this.time+gauntletWaveSeconds:h.id===this.rareId||y?fr:this.time+tb')
    source = replace_once(source, 'mvpUntil:this.mvpUntil,nextEliteAt:',
                          'mvpUntil:this.mvpUntil,...(gauntletMode(this)==="gauntlet"?{gauntletClock:true}:{}),nextEliteAt:')
    source = replace_once(source, 'this.mvpUntil=e.mvpUntil??-1',
                          'this.mvpUntil=gauntletMode(this)==="gauntlet"&&e.nextBoss>0&&!e.gauntletClock?e.time+gauntletWaveSeconds:e.mvpUntil??-1')
    monster_catalog = json.loads((ROOT / "scripts" / "survivor-renewal-monsters.json").read_text(encoding="utf-8"))["monsters"] | raid["monsters"]
    resistance = json.loads((ROOT / "scripts/survivor-resistance.json").read_text())
    for mid, mon in monster_catalog.items():
        if mon["Level"] >= 200:
            if mon.get("Modes", {}).get("Mvp") and mid not in resistance:
                # Player-provided TW #21943, Lv.260. Only estimate missing MVP values.
                delta = mon["Level"] - 260
                mon.update(Res=900 + 10 * delta, Mres=712 + 8 * delta, ResistanceLinear=True)
            else:
                mon.update(resistance[mid])
    source = (
        'import {survivorNativeBoltFx,survivorNativeFrostFx,survivorNativeBlitzFx,survivorNativeTrapBlastFx} from "./soul_linker-JI7_ZzFw.js";\n'
        'import {throneDrops,isSpecialDrop,isCapsuleEquipment,soloGridClear,soloChestPoint,soloBlockedAspects,bindSoloControls,zenyAvailable,spendZeny,bankSurplusZeny,redeemZenyToken,keepByAffix,saleStats,runZenyIncome,retryLootSnapshot,autoSellRunLoot,chooseSoloBuild,pickSoloBuild,soloAllowsSkill,soloChestAllowed,soloChestBans,soloSetChestBans,soloMovement,soloWarningClear,bossWarningMargin,soloPriority,soloRules,pickSkillUpgrade} from "./survivor-solo-card-controls.mjs";\n'
        'import {renewalMonsterRecord,renewalEffectiveMonsterStats,renewalAttributeRate} from "./survivor-renewal-stats.mjs";\n'
        "const survivorMonsterCatalog = "
        + json.dumps(monster_catalog, ensure_ascii=False, separators=(",", ":"))
        + ";\nconst survivorMonsterMapping = "
        + json.dumps(json.loads((ROOT / "scripts" / "survivor-renewal-monster-map.json").read_text(encoding="utf-8"))["mapping"] | raid["mapping"], separators=(",", ":"))
        + ";\n"
        "const survivorAttributeTable = "
        + json.dumps(json.loads((ROOT / "scripts" / "survivor-renewal-attributes.json").read_text(encoding="utf-8"))["table"], separators=(",", ":"))
        + ";\n"
        "const survivorSolo = true;\n"
        "const survivorStarterBases="
        + json.dumps({str(item_id): {"atk": atk, "matk": matk, "slots": slots} for item_id, (atk, matk, slots) in STARTER_STATS.items()}, separators=(",", ":"))
        + ";\n"
        "const survivorWeaponAttackKeys = new Set("
        + json.dumps(json.loads((ROOT / "scripts" / "survivor-renewal-skill-db.json").read_text(encoding="utf-8"))["weaponAttackKeys"])
        + ");\n"
        "const survivorSkillCatalog = "
        + (ROOT / "scripts" / "survivor-job-skills.json").read_text(encoding="utf-8").strip()
        + ";\nconst survivorLegacySkillNames = "
        + json.dumps({key: row["name"] for key, row in json.loads((ROOT / "admin" / "skill-library.json").read_text(encoding="utf-8"))["skills"].items()}, ensure_ascii=False)
        + ";\n" + source
    )
    # Use exact original equipment IDs; unmapped items retain legacy behavior.
    drop_data = json.loads((ROOT / "scripts" / "survivor-renewal-drop-items.json").read_text(encoding="utf-8"))
    equipment = drop_data["items"]
    equipment.update(raid["items"])
    capsule_dir = ROOT / "scripts"
    capsule_info = json.loads((capsule_dir / "survivor-capsule-info.json").read_text())
    catalog = (capsule_dir / "survivor-tw-gacha.mjs").read_text()
    prizes = [json.loads(row) for row in re.findall(r"^  Object.freeze\((\{.*?\})\),", catalog, re.M)]
    if set(capsule_info) != {str(item["id"]) for item in prizes}:
        raise ValueError("MVP prize roster and descriptions disagree")
    # Keep the prize preview, inventory and Wiki on the same per-item exclusions.
    pending = json.loads((capsule_dir / "survivor-capsule-pending.json").read_text())
    for key, reasons in pending.items():
        if key not in capsule_info or not reasons:
            raise ValueError(f"Invalid capsule review entry {key}")
        for kind, detail in reasons.items():
            label = kind + "未開放"
            capsule_info[key][0] += f"。〔{label}〕{detail}"
    lt_gear = json.loads(catalog.split("ltGear = Object.freeze(")[1].split(");")[0])
    lt_info = json.loads((capsule_dir / "survivor-lt-info.json").read_text())
    assert set(lt_info) == {str(item["id"]) for item in lt_gear}
    capsule_info.update(lt_info)
    locations = {"頭上":"Head_Top", "頭中":"Head_Mid", "頭下":"Head_Low", "披肩":"Garment",
                 "盾牌":"Left_Hand", "靴子":"Shoes", "鎧甲":"Armor", "飾品":"Both_Accessory",
                 "飾品(左)":"Left_Accessory", "飾品(右)":"Right_Accessory"}
    # Staged equipment is separate from the selectable draw list.
    shadow_gear = json.loads((capsule_dir / "survivor-shadow-gear.json").read_text())
    frontier = json.loads((capsule_dir / "survivor-frontier.json").read_text(encoding="utf8"))
    frontier += json.loads((capsule_dir / "survivor-depth-gear.json").read_text(encoding="utf8"))
    shadow_gear += frontier
    for item in shadow_gear:
        assert str(item["id"]) not in capsule_info
        capsule_info[str(item["id"])] = [item["note"], item["weight"], item.get("mdef",0)]
    for item in frontier:
        if "subtype" in item:
            locations[item["slot"]] = "Both_Hand" if item["subtype"] in ("2hSword","2hSpear","2hStaff","Katar","Bow","Huuma","2hAxe","Rifle","Revolver","Gatling","Shotgun","Grenade") else "Right_Hand"
    for item in prizes + lt_gear + shadow_gear:
        key = str(item["id"])
        loc = locations[item["slot"]]
        note, weight, mdef = capsule_info[key]
        equipment["TW_Capsule_" + key] = dict(Id=item["id"], Type="Armor", Name=item["name"],
            AegisName="TW_Capsule_"+key, Slots=item["sockets"], Defense=item["defense"],
            ArmorLevel=item["armorLevel"] or 1, EquipLevelMin=item["level"] or 1,
            Locations={loc: True}, Weight=weight, MagicDefense=mdef,
            Refineable=item["id"]!=2541 and (item.get("series") in ("ring","black","curse") or item["id"] in (490818,490866,490867) or loc in ("Head_Top","Garment","Left_Hand","Shoes","Armor")))
    for item_id, job in [(460118,"SuperNovice"),(460119,"SuperNovice"),(480944,"StarGladiator"),(480830,"Ninja")]:
        equipment[f"TW_Capsule_{item_id}"]["Jobs"] = {job:True}
    equipment["TW_Capsule_420323"]["Jobs"] = {"Rogue":True}
    for item in frontier:
        row = equipment["TW_Capsule_"+str(item["id"])]
        if item.get("series") in ("yorscalp","morocc","garnet","asprika","black","curse"):continue  # all jobs
        row["Jobs"] = {{"super_novice":"SuperNovice","swordsman":"Swordman","star_gladiator":"StarGladiator","soul_linker":"SoulLinker"}.get(j,j.title()):True for j in item["jobs"]}
        if item.get("upper")=="spirit_handler":
            row["Jobs"]={"Spirit_Handler":True}
        if "subtype" in item:
            row.update(Type="Weapon",SubType=item["subtype"],Attack=item["atk"],MagicAttack=item["matk"],
                       Range={"Bow":5,"Rifle":9,"Revolver":7,"Gatling":9,"Shotgun":9,"Grenade":9,"1hSpear":3,"2hSpear":3}.get(item["subtype"],1),WeaponLevel=5,Refineable=True)
            row.pop("ArmorLevel")
    # Only register skills with a native cast path. Leave learned ranks untouched.
    for key, script in {
        "420425": 'skill "SA_SPELLBREAKER",2;',
        "460133": 'skill "SA_MAGICROD",5;',
        "460115": 'skill "AL_DECAGI",10; skill "WZ_QUAGMIRE",3;',
        "28502": 'skill "SA_SPELLBREAKER",2;',
        "460114": 'skill "AL_DECAGI",5; skill "WZ_QUAGMIRE",1;',
        "480454": 'skill "MO_CALLSPIRITS",5;',
        "480149": 'skill "MO_CALLSPIRITS",5;',
    }.items():
        equipment["TW_Capsule_" + key]["Script"] = script
    for item in equipment.values():
        if item.get("Type") in ("Weapon", "Armor", "Card") and item.get("npcSell") == 0:
            item["npcSell"] = 1
    source = replace_once(source, 'ce.addNpc("chronicle","npc_minister",d("Cronista de hazañas"),d("Hablar con el cronista"),-153,384,6,()=>RG(()=>ce==null?void 0:ce.setNpcAlert("chronicle",!1))),ce.setNpcAlert("chronicle",AI().length>0),', '')
    source = "const survivorRecoveryGroup=" + json.dumps(drop_data["recoveryGroup"]) + ";\n" + source
    source = 'import {attemptRenewalSteal,grantRenewalStealReward,rollRenewalEquipmentQuality,difficultyDrop,rollRenewalDrops,renewalHuntingSpearDrop,mvpCardLimit,mvpCardId,mvpCardMisses,settleMvpCards} from "./survivor-renewal-drops.mjs";\nconst survivorOriginalDropItems=' + json.dumps({key: {k: row[k] for k in ("Id", "category", "npcSell") if k in row} for key,row in equipment.items()}, ensure_ascii=False, separators=(",", ":")) + ";\n" + source
    # Older saves can own cards outside the current drop pools. Keep the pools unchanged.
    legacy_cards = json.loads((ROOT / "scripts" / "survivor-legacy-cards.json").read_text(encoding="utf-8"))["items"]
    equipment.update(legacy_cards)
    # Sealed cards are obtained only at the recycler. Never add a monster drop.
    sealed_meta = json.loads((capsule_dir / "survivor-sealed-active.json").read_text())
    sealed_cards = {row["record"]["AegisName"]:row["record"] for row in sealed_meta}
    equipment.update(sealed_cards)
    vt_cards = json.loads((capsule_dir / "survivor-vt-cards.json").read_text(encoding="utf8"))
    for cid, info in vt_cards.items():
        key = "ZongZi_Horn_Card" if cid=="300671" else "VT_Festival_" + cid
        equipment[key] = {"Id":int(cid), "Type":"Card", "Name":info["name"], "AegisName":key,
                          "Locations":{("Shoes" if cid in ("300933","300671") else "Head_Top"):True}, "Script":"// VT festival conditions evaluated in capsuleGearEffects"}
    card_slots = {}
    for row in equipment.values():
        if row["Type"] != "Card":
            continue
        locations = {{"Right_Hand":"weapon", "Left_Hand":"shield", "Both_Accessory":"accessory", "Left_Accessory":"accessory", "Right_Accessory":"accessory",
                      "Head_Top":"headgear", "Head_Mid":"headgear", "Head_Low":"headgear",
                      "Armor":"armor", "Shoes":"shoes", "Garment":"garment"}[key]
                     for key, enabled in row["Locations"].items() if enabled}
        if len(locations) != 1:
            raise ValueError(f"Ambiguous card location {row['Id']}")
        card_slots[row["Id"]] = locations.pop()
    source = ('import {renewalWeaponCatalog,renewalEquippedWeaponStats,renewalQualityBase,renewalRefineBonus} from "./survivor-renewal-stats.mjs";\n'
              + 'const survivorOriginalEquipment=' + json.dumps({str(row["Id"]): row for row in equipment.values() if row["Type"] in ("Weapon", "Armor")}, ensure_ascii=False, separators=(",", ":"))
              + ';\nconst survivorWeaponRecords=renewalWeaponCatalog(survivorOriginalEquipment);\n' + source)
    source = replace_once(source, 's=Tt(a),n=(qi[a]??[]).slice().sort((h,m)=>m.rate-h.rate),o=dg[a]', 's=Tt(a),pool=mapId==="gauntlet"?{equipment:[],cards:[]}:survivorDropPreview(a,mapId),n=pool.equipment.map(id=>({id})),o=pool.cards[0]')
    source = replace_once(source, 'SG(b.dataset.mob)', 'SG(b.dataset.mob,b.dataset.lootMap)')
    source = replace_once(source, 'function SG(a){const e=Xe[a],', 'function SG(a,mapId){const db=survivorMonsterCatalog[survivorMonsterMapping[a]],e=db?{...Xe[a],hp:db.Hp,level:db.Level,ranged:db.AttackRange>3,speed:db.WalkSpeed}:Xe[a],')
    source = replace_once(source, 'r=jr[a],l=r?n8(r.element)', 'r=db?{race:db.Race.toLowerCase(),element:db.Element==="Dark"?"shadow":db.Element.toLowerCase(),size:db.Size.toLowerCase()}:jr[a],l=r?n8(r.element)')
    source = replace_once(source, 'd(_u[r.element])}', 'd(_u[r.element])}${db?.ElementLevel??""}')
    source = replace_once(source, '<b>${jo(uu(a))}</b>', '<b>${jo(a==="goblin_1"?"哥布靈（1122）":uu(a))}</b>')
    for expr, var in (("ua.find(l=>l.gear===t.slot).name","t"),("ua.find(Ce=>Ce.gear===X.slot).name","X"),("ua.find(N=>N.gear===Ae[T.itemId].slot).name","Ae[T.itemId]")):
        source = replace_once(source, expr, f'(survivorSlotLabel({var})||{expr})')
    source = replace_once(source, '${P?ot(l(P)):"—"}', '${P?ot(l(P)):survivorOccupiedHead(t,I.id)}')
    source = "const survivorJobLabels=" + json.dumps(JOB_LABELS,ensure_ascii=False) + ";\n" + source
    source = replace_once(source, '${I.name}${k(I.gear)?E:""}', '${I.name}${survivorGradeBadge(P)}${k(I.gear)?E:""}')
    for name,tail in [("P","${y(X)}"),("ae.g","${y(ae.s,ae.s-X)}"),("ae","<small>${de?")]:
        title='${ot(l('+name+'))}</b>'
        source = replace_once(source, title+tail, title+'${survivorGradeBadge('+name+')}' +tail)
    source = replace_once(source, 'function cl(){ah("ok");','function cl(){ah("ok");survivorReleaseRun();')
    # The original lobby walks every unlocked stage four seconds after each
    # return, including the dummy. Load assets on stage entry instead.
    source = replace_once(source, 'xV(e),ce.addNpc("vendor"', 'ce.addNpc("vendor"')
    source = replace_section(source, "const wV=4e3;let _o=null;function kV(a)", "function w3(){", "let _o=null;")
    # Preserve slot filters and the original detail view for playable cards.
    source = replace_once(source,'ht=rt("cards",()=>{const I=Object.entries(t.cards).map(([Pe,Je])=>({id:Number(Pe),n:Je})).filter(({id:Pe,n:Je})=>Je>0&&Zt[Pe]),P=(Pe,Je)=>!Pe.slot||Zt[Je].compound===Pe.slot',
        'cardFamily={value:"all"},ht=rt("cards",()=>{const I=survivorAlbumRows(t.cards,Pt().capsuleState?.sealedCollection,cardFamily.value,k=>{cardFamily.value=k;e$="all";oe=null;ht()}),P=(Pe,Je)=>!Pe.slot||Zt[Je]?.compound===Pe.slot')
    source = replace_once(source,'e$=Pe.dataset.f,ht()', 'e$=Pe.dataset.f,oe=null,ht()')
    source = replace_once(source,'ae.innerHTML=Z.map(({id:Pe,n:Je})=>`<div class="item-cell card-cell',
        'ae.innerHTML=Z.map(({id:Pe,n:Je,locked})=>locked?survivorAlbumLockedCell({id:Pe,n:Je,locked},oe===Pe):`<div class="item-cell card-cell')
    source = replace_once(source,'const pe=Se("cp-card-detail"),de=oe!==null?', 'const lockedCard=I.find(row=>row.id===oe&&row.locked);if(lockedCard)return survivorAlbumLockedDetail(lockedCard);const pe=Se("cp-card-detail"),de=oe!==null?')
    # Both inventory and comparison must avoid the legacy first-job fallback.
    for gear, job in (("t","l"),("X","Ce")):
        source = replace_once(source, f"{gear}.jobs.map({job}=>_e({job}).name)", f"survivorGearJobNames({gear})")
    # The skill sandbox uses only job/gender eligibility. Real gear also requires Base level.
    source = replace_once(source, 'function Ao(a,e){var t;return(!e.jobs',
                          'function survivorJobCanEquip(a,e){var t;return(!e.jobs')
    source = replace_once(source, '(!e.gender||e.gender===a.look.gender)',
                          '(!e.gender||e.gender===(a.job==="bard"&&e.wtype==="악기"?"m":a.job==="dancer"&&e.wtype==="채찍"?"f":a.look.gender))')
    source = replace_once(source, 'n.id==="bard"&&e==="f"?"dancer":n.id', 'n.id')
    source = replace_once(source, 'O.id==="bard"&&t.gender==="f"?"dancer":O.id', 'O.id')
    for item in ("X", "Ae[P.itemId]"):
        source = replace_once(source, 'Ao(t,' + item + ')?"":`<div class="error">${d("Tu job no puede usar este objeto.")}',
                              'Ao(t,' + item + ')?"":`<div class="error">${survivorEquipReason(t,' + item + ')}')
    source = replace_once(source, 'function au(a){return R5(a)}',
                          'function au(a){const row=survivorOriginalEquipment[a?.id];return [490818,490866,490867].includes(a?.id)||["ring","black","curse"].includes(frontierById[a?.id]?.series)?"armor":row&&!row.Refineable?null:R5(a)}')
    source = replace_once(source, 'a.equipped[i]=e,i==="weapon"',
                          'survivorEquipHeadSlots(a,i,n),a.equipped[i]=e,i==="weapon"')
    source = replace_once(source, 'const i=n.inventory.find(r=>r.uid===n.equipped.weapon);n.equipped.shield&&Vo(i&&Ae[i.itemId])&&(delete n.equipped.shield,s=!0)',
                          'if(survivorCleanEquipment(n,survivorWorn))s=!0;for(const uid of Object.values(n.equipped))survivorWorn.add(uid)')
    source = replace_once(source, 'for(const t of a.inventory){const s=ig(t.itemId,t.quality??0);',
                          'for(const t of a.inventory){if(t.cards==null){t.cards=[];e=!0}const s=ig(t.itemId,t.quality??0);')
    source = replace_once(source,'const s=ig(t.itemId,t.quality??0);if(t.cards.length===s)continue;',
        'const s=ig(t.itemId,t.quality??0),gear=Ae[t.itemId];if(gear)for(const [index,id] of t.cards.entries()){if(id&&survivorOriginalCards[id]&&Zt[id]&&Zt[id].compound!==LE(gear.slot)){a.cards[id]=(a.cards[id]??0)+1;t.cards[index]=null;e=true}}if(t.cards.length===s)continue;')
    source += """
function survivorRestoreStarterBases(){
  for(const [id,row] of Object.entries(survivorStarterBases)){
    const def=Ae[id];
    if(!def)continue;
    def.cardSlots=row.slots;
    def.base={...def.base,atk:row.atk,matk:row.matk,def:0,wlv:1,elv:1};
  }
}
// A multi-slot headgear has one UID and contributes stats once.
const survivorHeadParts={head_top:"Head_Top",head_mid:"Head_Mid",head_low:"Head_Low"};
function survivorHeadPartsFor(def,slot){
  const locations=survivorOriginalEquipment[def.id]?.Locations;
  return Object.keys(survivorHeadParts).filter(k=>k===slot||locations?.[survivorHeadParts[k]]);
}
function survivorSlotLabel(def){
  if(def?.slot!=="acc")return def?survivorHeadLabel(def):"";
  const side=capsuleAccessorySide(def.id);
  return side==="acc1"?"飾品(左)":side==="acc2"?"飾品(右)":"通用飾品";
}
function survivorHeadLabel(def){
  if(!survivorHeadParts[def.slot])return "";
  const parts=survivorHeadPartsFor(def,def.slot);
  return parts.length>1?"頭"+parts.map(k=>({head_top:"上",head_mid:"中",head_low:"下"})[k]).join(""):"";
}
function survivorGradeBadge(item){
  const grade=item?.equipmentGrade;
  return ["A","B","C","D"].includes(grade)?'<span class="gear-grade grade-'+grade+'">'+grade+' 階</span>':"";
}
function survivorOccupiedHead(character,slot){
  if(survivorHeadParts[slot])for(const key of Object.keys(survivorHeadParts)){
    const def=Y5(character,key);
    if(def&&survivorHeadPartsFor(def,key).includes(slot))return survivorHeadLabel(def)+"占用";
  }
  return "—";
}
function survivorEquipHeadSlots(character,slot,def){
  if(!survivorHeadParts[slot])return;
  const wanted=survivorHeadPartsFor(def,slot);
  for(const other of Object.keys(survivorHeadParts)){
    const worn=Y5(character,other);
    if(worn&&survivorHeadPartsFor(worn,other).some(k=>wanted.includes(k)))delete character.equipped[other];
  }
}
function survivorCleanEquipment(character,occupied=nu(character)){
  const seen=new Set(),slots=character.equipped;
  let changed=false;
  for(const [slot,uid] of Object.entries(slots)){
    const item=character.inventory.find(row=>row.uid===uid),def=item&&Ae[item.itemId];
    if(!def||occupied.has(uid)||seen.has(uid)||!Lo(character,item)||!Ao(character,def)||!W5(character.job,def,slot)){
      delete slots[slot];changed=true;
    }else seen.add(uid);
  }
  const claimed=new Set();
  for(const slot of Object.keys(survivorHeadParts)){
    const def=Y5(character,slot);
    if(!def)continue;
    const parts=survivorHeadPartsFor(def,slot);
    if(parts.some(k=>claimed.has(k))){delete slots[slot];changed=true;}
    else for(const k of parts)claimed.add(k);
  }
  if(slots.shield&&slots.weapon&&Vo(Y5(character,"weapon"))){
    delete slots.shield;changed=true;
  }
  return changed;
}
"""
    source += """
function survivorEquipLevel(def){
  return survivorWeaponRecords.get(def.id)?.EquipLevelMin??survivorOriginalEquipment[def.id]?.EquipLevelMin??1;
}
function Ao(character,def){
  return !survivorUnavailableGear(def,character)&&survivorJobCanEquip(character,def)&&(character.level??1)>=survivorEquipLevel(def);
}
function survivorGearJobNames(def){
  if([400540,400986,491016,986617,401174].includes(Number(def.id)))return [upperNames.troubadour,upperNames.trouvere];
  if(frontierById[def.id]?.upper==="shinkiro")return [upperNames.shinkiro,upperNames.shiranui];
  if(frontierById[def.id]?.upper)return [upperNames[frontierById[def.id].upper]];
  if(def.id===420323)return ["流氓系列"];
  const row=survivorOriginalEquipment[def.id];
  if(row?.Jobs?.Spirit_Handler||row?.Jobs?.Summoner)return [row.Jobs.Summoner?"召喚師系":"魂靈師"];
  if(row?.Jobs?.SuperNovice&&survivorMineWeapons[def.id])return ["超級初學者系"];
  if(row?.Jobs?.KagerouOboro&&!row.Jobs.Ninja&&survivorMineWeapons[def.id])return ["忍者進階系"];
  if([1148,2521,5119,5125,500007].includes(def.id))return ["超級初學者系"];
  const special={rebellion:"反叛者（尚未開放）",novice:"初學者（尚未開放）",super_novice:"超級初學者"};
  return [...new Set((def.jobs??[]).map(id=>special[id]??survivorJobLabels[id]??"未開放職業"))];
}
function survivorUnavailableGear(def,character){
  const required=frontierById[def.id]?.upper;
  if(def.slot==="weapon"){
    const classes=survivorWeaponRecords.get(def.id)?.Classes;
    if(classes?.Fourth&&!classes.All_Third&&!classes.Upper&&!Object.values(upperRoutes).some(pair=>pair[1]===character.upperJob))return "需四轉職業";
  }
  if([400540,400986,491016,986617,401174].includes(Number(def.id))&&!["troubadour","trouvere"].includes(character.upperJob))return "限天籟頌者或樂之舞靈";
  if(required&&![400540,400986,491016,986617,401174].includes(Number(def.id))&&character.upperJob!==required&&!(required==="shinkiro"&&character.upperJob==="shiranui"))return "限"+upperNames[required];
  if(def.id===420323&&character.job!=="rogue")return "限流氓系列";
  if(def.id===480830&&character.job!=="ninja")return "限忍者系列";
  if(def.id===480944&&character.job!=="star_gladiator")return "限拳聖系列";
  if([460118,460119].includes(def.id)&&character.job!=="super_novice")return "限初學者系列";
  if(def.id===22222&&(!character.upperJob||!["monk","priest"].includes(character.job)))return "限三轉以上服事系列";
  const row=survivorOriginalEquipment[def.id];
  if(row?.Jobs?.Sage&&Object.keys(row.Jobs).length===1&&character.job!=="sage")return "限賢者系";
  if(row?.Classes?.All_Third&&!row.Classes.Upper&&!row.Classes.Normal&&!character.upperJob&&!character.emperor)return "需三轉職業";
  if(row?.Classes?.Upper&&!row.Classes.Normal&&!advancedActive(character)&&!character.upperJob&&!character.emperor)return "需進階職業";
  if(row?.Jobs?.BardDancer&&Object.keys(row.Jobs).length===1&&!["bard","dancer"].includes(character.job))return "限吟遊詩人或舞孃系";
  if(row?.Jobs?.Summoner&&character.job!=="summoner")return "需召喚師系";
  if(row?.Jobs?.Spirit_Handler&&!row.Jobs.Summoner&&character.upperJob!=="spirit_handler")return "需魂靈師";
  if(survivorMineWeapons[def.id]){
    if(row.Jobs?.SuperNovice&&character.job!=="super_novice")return "需超級初學者系";
    if(row.Jobs?.KagerouOboro&&!row.Jobs?.Ninja&&!(character.job==="ninja"&&character.upperJob))return "需忍者進階系";
    if(row.Jobs?.Rebellion&&!row.Jobs?.Gunslinger&&!["rebellion","night_watch"].includes(character.upperJob))return "需反叛者或夜行使";
    if(row.WeaponLevel===5&&!Object.values(upperRoutes).some(pair=>pair[1]===character.upperJob))return "需四轉職業";
  }
  if([1148,2521,5119,5125,500007].includes(def.id)&&character.job!=="super_novice")return "需超級初學者系";
}
function survivorEquipReason(character,def){
  if(survivorUnavailableGear(def,character))return survivorUnavailableGear(def,character);
  if(!survivorJobCanEquip(character,def))return "目前職業或性別無法穿戴此裝備。";
  return "角色等級需達 "+survivorEquipLevel(def)+" 級。";
}
"""
    source += """
function survivorOriginalGearStats(item,refine){
  const id=Number(item.itemId),quality=item.quality??0;
  const weapon=survivorWeaponRecords.get(id);
  if(weapon){
    const w=renewalEquippedWeaponStats(weapon,{quality,refine,equipmentGrade:item.equipmentGrade});
    if(w)return {atk:w.itemAtk+w.refineAtk,matk:w.itemMatk+w.refineMatk,def:0,armorRefine:0};
    return null;
  }
  const armor=survivorOriginalEquipment[id];
  if(armor?.Type!=="Armor")return null;
  const def=renewalQualityBase(armor.Defense??0,quality);
  const row=renewalRefineBonus("Armor",armor.ArmorLevel??1,refine);
  if(def===null||!row)return null;
  return {atk:0,matk:0,def,armorRefine:row.bonusHundredths};
}
"""
    source = replace_section(source, 'function kn(a,e=a.refine??0){', 'function au(a){',
                             'function kn(a,e=a.refine??0){const gear=survivorOriginalGearStats(a,e);return gear?{atk:gear.atk,matk:gear.matk,def:gear.def+gear.armorRefine/100}:{atk:0,matk:0,def:0}}')
    # Accumulate original armor refine DEF once, not one rounded value per slot.
    source = replace_once(source, 'for(const{inst:v}of zo(a)){const x=kn(v);',
                          'let survivorArmorRefineTotal=0;for(const{inst:v}of zo(a)){const original=survivorOriginalGearStats(v,v.refine??0);const x=original??{atk:0,matk:0,def:0};if(original){survivorArmorRefineTotal+=original.armorRefine;const row=survivorOriginalEquipment[v.itemId],extra=renewalEquipmentRefineBonuses(row,v.refine??0,a.level).effects,flat={...renewalEquipmentFlatBonuses(row).effects,...regionalGear(row,v.refine??0,a)},learned=renewalEquipmentLearnedBonuses(row,survivorSkillTree.jobs[a.job]?inheritedSkills(a):{});o.push(stats=>{for(const key of ["str","agi","vit","int","dex","luk","maxHp","def","matk"])if(Number.isFinite(stats[key]))stats[key]+=(flat[key]??0)+(extra[key]??0)+(learned[key]??0);if(Number.isFinite(stats.maxHpPct))stats.maxHpPct+=(flat.maxHpRate??0)/100;if(Number.isFinite(stats.atk))stats.atk+=(flat.baseAtk??0)+(extra.baseAtk??0);if(Number.isFinite(stats.critChance))stats.critChance+=(flat.critical??0)/100})};')
    source = replace_once(source, 'const m=Zn(a);if(m)for(const v of F5(m))',
                          'if(survivorArmorRefineTotal)o.push(v=>{v.def+=Math.floor((survivorArmorRefineTotal+50)/100)});const m=Zn(a);if(m)for(const v of F5(m))')
    # Apply audited original card flat stats only; retain unsupported effects as metadata.
    source = ('import {renewalCardEffects} from "./survivor-renewal-stats.mjs";\n'
              + 'const survivorOriginalCards=' + json.dumps({str(row["Id"]): row for row in equipment.values() if row["Type"] == "Card"}, ensure_ascii=False, separators=(",", ":"))
              + ';\n' + source)
    source += (ROOT / "scripts/survivor-card-effects.js").read_text()
    review = json.loads((ROOT / "scripts/survivor-card-review.json").read_text())
    source = "const survivorCollectionOnly=new Set(" + json.dumps([int(k) for k,v in review.items() if v.get("collection")]) + ");\n" + source
    source = replace_once(source,'i.compound!==LE(o.slot)?','survivorCollectionOnly.has(Number(s))?d("目前無可用效果，僅供收藏。"):!capsuleCardFits(a,n,s)?d(capsuleCardSide(Number(s))==="acc2"?"此卡片限右飾品，不能插在通用飾品。":"此卡片限左飾品，不能插在通用飾品。"):i.compound!==LE(o.slot)?')
    source = replace_once(source,'return wt>0&&((ha=Zt[Ce])','return wt>0&&!survivorCollectionOnly.has(Ce)&&capsuleCardFits(t,P,Ce)&&((ha=Zt[Ce])')
    source = replace_once(source,'!r||l<0||(n.cards[l]=r','!r||survivorCollectionOnly.has(Number(r))||!capsuleCardFits(a,n,r)||l<0||(n.cards[l]=r')
    source = replace_once(source,'Zt[id].compound!==LE(gear.slot)','(survivorCollectionOnly.has(Number(id))||Zt[id].compound!==LE(gear.slot))')
    source += """
function survivorApplyOriginalCard(stats,id,refine,character,host){
  if(Number(id)===4240&&Number.isInteger(refine)&&refine>=0&&refine<=5){if(Number.isFinite(stats.def))stats.def+=2;}
  if(Number(id)===4373)stats.luk+=(refine??0)-5;
  const card=survivorResolveCard(survivorOriginalCards[id],character,host,character?.equipped&&[4488,300202,300205].includes(id)?zo(character):undefined);
  const parsed=renewalCardEffects(card);
  if(!parsed)return;
  const direct={str:"str",agi:"agi",vit:"vit",int:"int",dex:"dex",luk:"luk",maxHp:"maxHp",baseAtk:"atk",matk:"matk",def:"def"};
  for(const [key,value] of Object.entries(parsed.effects)){
    const field=direct[key];
    if(field&&Number.isFinite(stats[field]))stats[field]+=value;
    else if(key==="maxHpRate"&&Number.isFinite(stats.maxHpPct))stats.maxHpPct+=value/100;
    else if(key==="critical"&&Number.isFinite(stats.critChance))stats.critChance+=value/100;
  }
}
"""
    source = replace_once(source, 'for(const k of v.cards){const M=k?Zt[k]:void 0;if(M)for(const E of M.bonuses)o.push($=>E.apply($,1))}',
                          'for(const k of v.cards){if(k)o.push(stats=>{survivorApplyOriginalCard(stats,k,v.refine??0,a,v);if(Number(k)===4524&&["swordsman","knight","crusader"].includes(a.promotion??a.job))stats.str+=Math.floor(Math.max(0,v.refine??0)/3)})}')
    source = 'import {twEdpModifiers,twRate,twHitDamageRate,twPhysical,twMagic,twWeaponAtk,twWeaponMatk,twStatusMatk,twBasicHand,twMonsterPhysicalResistance,twEffectiveHardPhysicalDefense} from "./survivor-taiwan-renewal.mjs";\n' + source
    # Preserve audited Renewal stats on the real loadout, separate from native fractions.
    source = 'import {renewalCriticalMultiplier,traitResistanceDamage,dummySkillResistance,renewalJobBaseHp} from "./survivor-renewal-stats.mjs";\nconst survivorHpGrowth=' + json.dumps(json.loads((ROOT / "scripts" / "survivor-renewal-hp.json").read_text(encoding="utf-8"))["jobs"], separators=(",", ":")) + ';\n' + source
    source = "const survivorAspdTable=" + json.dumps(json.loads((ROOT / "scripts" / "survivor-renewal-aspd.json").read_text(encoding="utf-8"))["jobs"], separators=(",", ":")) + ";\n" + source
    source = 'import {regionalGear,renewalBaseStats,renewalAmonRaKyrieRate,renewalCardReflection,renewalPlayerDerivedStats,renewalCollectCardFlatBonuses,renewalWeaponHitResult,renewalRankedSkillHitChance,renewalDefenseDamage,renewalCollectDefensePenetration,renewalTargetDefensePenetration,renewalTargetIgnoresPhysicalDefense,renewalNormalAttackAvoidance,renewalScaledMonsterNormalAttack,renewalMonsterAttackRoll,renewalEquippedWeaponRoll,renewalWeaponSizeRate,renewalResearchHitChance,renewalVariableCastFactor,renewalBaseAspd,renewalAspdInterval,renewalAttackRecoveryReady,renewalCommitAttackRecovery,renewalRestoreAttackRecovery,renewalPriorityWeaponUpdate,renewalCanUseAttackChannel,renewalEquipmentAspd,renewalEquipmentAspdBonuses,renewalEquipmentRefineBonuses,renewalEquipmentFlatBonuses,renewalCollectDamageRates,renewalApplyDefenseRates,renewalCollectAffinityRates,renewalAffinityMultiplier,renewalEquipmentElement,renewalCanonicalElement,renewalCollectStatusRates,renewalEffectiveWeaponStatusRates,renewalNaturalStatus,renewalWeaponStatusHit,renewalApplyPlayerStatus,renewalPlayerStatusBlocks,renewalCollectEquipmentSkills,renewalRollEquipmentAutocasts,renewalConditionalEquipmentBonuses,renewalEquipmentLearnedBonuses,renewalWeaponKillHeal,renewalWeaponSelfStatus,renewalSkillWeaponBonuses,renewalEquipmentSkillDamageRate,renewalEquipmentCastHeal,renewalEquipmentRaceUtility,renewalMonsterSpecificRates,renewalGearMovementRate} from "./survivor-renewal-stats.mjs";\n' + source
    source += """
function survivorAncientMummyOnHurt(game,enemy,damage,fixed,normal,ranged,kind){
  if(fixed||!enemy||damage<=0||game.hp<=0||!(normal||ranged||kind==="weapon")||kind==="magic"||kind==="singleMagic")return false;
  const count=game.stats.ext?.renewalLoadout?.cardSpecial?.ancientMummyCount??0;
  if(count<=0||ge()>=Math.min(1,count*.03))return false;
  const targets=survivorSignumTargets(game);
  for(const target of targets)if(ge()<.43)target.survivorSignumDef=30;
  return targets.length>0;
}
function survivorAmonRaOnHurt(game,enemy,damage,fixed,normal,ranged,kind){
  if(fixed||!enemy||damage<=0||game.hp<=0||!(normal||ranged||kind==="weapon")||kind==="magic"||kind==="singleMagic")return false;
  const chance=renewalAmonRaKyrieRate(game.stats.int,game.stats.ext?.renewalLoadout?.cardSpecial?.amonRaCount??0);
  if(chance<=0||ge()>=chance)return false;
  return survivorApplyKyrieShield(game,"ro_pr_kyrie",10,10,true);
}
function survivorApplyCardReflection(game,enemy,damage,fixed,normal,ranged,kind){
  if(fixed||!enemy||enemy.dead||enemy.removed||enemy.hp<=0)return;
  const type=kind==="magic"||kind==="singleMagic"?"magic":normal&&!ranged?"shortWeapon":null;
  // Survivor represents immobilising card reactions through the enemy control timer.
  const cards=game.stats.ext?.renewalLoadout?.cardSpecial;
  if(damage>0&&normal&&!survivorEnemyStatusImmune(enemy)){
    if(cards?.[4656]&&ge()<.03*cards[4656]){
      for(const target of game.priorityEnemies(32,5*32))
        if(!survivorEnemyStatusImmune(target))target.survivorSleepUntil=Math.max(target.survivorSleepUntil??0,game.time+2);
    }
  }
  const amount=survivorRaidDamage(enemy,renewalCardReflection(damage,type,kind==="singleMagic"&&cards?.sealedReflect?{...cards,magicReflect:(cards.magicReflect??0)+cards.sealedReflect}:cards,ge),game);
  if(amount<=0)return;
  game.logDamage("card_reflect","卡片反射",amount,enemy.hp);
  enemy.hp-=amount;
  if(game.fxRoom?.())game.addNumber(amount,enemy.x,enemy.y,50*(enemy.def.scale??1),16756832,1.4);
  if(enemy.hp<=0)game.killEnemy(enemy);
}
function survivorRenewalLoadout(character,meal){
  const equipped=zo(character),cards=[];
  let hardDef=0,hardMdef=0,refine=0,complete=true;
  let equipAtk=0,otherMatk=0;
  const gearFlat={hit:0,flee:0,perfectFlee:0,critical:0};
  for(const {inst} of equipped){
    const gear=survivorOriginalGearStats(inst,inst.refine??0);
    if(gear){hardDef+=gear.def;refine+=gear.armorRefine;}
    else complete=false;
    const row=survivorOriginalEquipment[inst.itemId];
    if(row?.Type==="Armor"&&Number.isFinite(row.MagicDefense))hardMdef+=row.MagicDefense;
    if(gear){
      const flat={...renewalEquipmentFlatBonuses(row).effects,...regionalGear(row,inst.refine??0,character)};
      const extra=renewalEquipmentRefineBonuses(row,inst.refine??0,character.level).effects;
      equipAtk+=(flat.baseAtk??0)+(extra.baseAtk??0);
      otherMatk+=(flat.matk??0)+(extra.matk??0);
      hardDef+=(renewalEquipmentRefineBonuses(row,inst.refine??0,character.level).effects.def??0)+(flat.def??0);
      hardMdef+=flat.mdef??0;
      const learned=renewalEquipmentLearnedBonuses(row,survivorSkillTree.jobs[character.job]?inheritedSkills(character):{});
      for(const key of Object.keys(gearFlat))gearFlat[key]+=(flat[key]??0)+(learned[key]??0);
    }
    for(const id of inst.cards??[]){if(!id)continue;const card=survivorResolveCard(survivorOriginalCards[id],character,inst,equipped);if(card){cards.push(card);if(card.Id===4240&&Number.isInteger(inst.refine??0)&&(inst.refine??0)>=0&&(inst.refine??0)<=5){hardDef+=2;hardMdef+=3;}if(card.Id===4287&&(inst.refine??0)<=5)hardMdef+=8;if(card.Id===4210&&["thief","rogue","assassin"].includes(character.promotion??character.job))gearFlat.flee+=20;if(card.Id===4159&&Number.isInteger(inst.refine)&&inst.refine>=9)gearFlat.flee+=20;}else complete=false;}
  }
  for(const card of cards){const effects=renewalCardEffects(card)?.effects??{};equipAtk+=effects.baseAtk??0;otherMatk+=effects.matk??0;}
  const cardSpecial={srophoCount:0,greatestGeneral:false,bongunCount:0,cramp:false,marinCount:0,giantWhisperCount:0,osirisRevive:false,amonRaCount:0,mimicCount:0,ancientMummyCount:0,meleeReflect:0,magicReflect:0,magicImmunity:0,hpRecoveryRate:0,speedRate:0,noSizeFix:false,noWalkDelay:false};
  for(const card of cards){
    const parsed=renewalCardEffects(card);
    if([4115,4208,4224,4232,4262,4265,4282,4656].includes(card.Id))
      cardSpecial[card.Id]=(cardSpecial[card.Id]??0)+1;
    if(card.Id===4144)cardSpecial.osirisRevive=true;
    if(card.Id===4236)cardSpecial.amonRaCount++;
    if(card.Id===4205)cardSpecial.mimicCount++;
    if(card.Id===4196)cardSpecial.marinCount++;
    if(card.Id===4296)cardSpecial.cramp=true;
    if(card.Id===4212)cardSpecial.bongunCount++;
    if(card.Id===4283)cardSpecial.greatestGeneral=true;
    if(card.Id===4522)cardSpecial.srophoCount++;
    if(card.Id===4303)cardSpecial.giantWhisperCount++;
    if(card.Id===4248)cardSpecial.ancientMummyCount++;
    for(const key of ["meleeReflect","magicReflect","magicImmunity","hpRecoveryRate","speedRate"])cardSpecial[key]+=parsed?.effects?.[key]??0;
    cardSpecial.noSizeFix||=parsed?.flags?.noSizeFix===true;
    cardSpecial.noWalkDelay||=parsed?.flags?.noWalkDelay===true;
  }
  const bonuses=renewalCollectCardFlatBonuses(cards);
  for(const key of Object.keys(gearFlat))bonuses[key]=(bonuses[key]??0)+gearFlat[key];
  const equipmentIds=equipped.map(({inst})=>inst.itemId);
  const originalItems=[...equipmentIds.map(id=>survivorOriginalEquipment[id]),...cards];
  cardSpecial.speedRate+=renewalGearMovementRate(originalItems);
  const damageRates=renewalCollectDamageRates(originalItems);
  const affinityRates=renewalCollectAffinityRates(originalItems);
  for(const {inst} of equipped){
    const refine=inst.refine??0;
    for(const id of inst.cards??[]){
      const addRate=(group,key,value)=>{
        const rates=affinityRates[group]??={};
        rates[key]=(rates[key]??0)+value;
      };
      if(id===27124)for(const race of ["brute","player_doram"])addRate("magicDamageRace",race,refine>=9?15:10);
      if(id===27160)bonuses.flee+=2*refine;
      if(id===27159)addRate("magicDamageRace","demon",refine>=9?15:10);
      if(id===27121)for(const group of ["damageRace","magicDamageRace"])addRate(group,"fish",refine>=9?15:10);
      if(id===300147){
        addRate("resistElement","water",10);
        if(refine>=9)addRate("magicDamageElement","water",10);
      }
      if(id===300149)addRate("magicAttackElement","wind",3*refine);
      if(id===4373){bonuses.critical+=Math.min(10,refine);cardSpecial.refineCri=(cardSpecial.refineCri??0)+10*Math.min(10,refine);}
      if(id===4375){
        const amount=refine>=9?15:10;
        bonuses.flee+=amount;
        affinityRates.resistElement.neutral=(affinityRates.resistElement.neutral??0)+amount;
      }
      if(id===4658)damageRates.matkRate+=refine>=9?10:refine>=7?8:5;
    }
  }
  const hurricane=equipped.find(({inst})=>Number(inst.itemId)===1377);
  if(hurricane){
    const rank=Math.max(0,Math.min(20,hurricane.inst.refine??0));
    bonuses.aspdRate=(bonuses.aspdRate??0)+rank;
    affinityRates.resistSize.medium=(affinityRates.resistSize.medium??0)+10+rank;
  }
  const katarMastery=equipmentIds.some(id=>Number(id)===1285)?inheritedSkills(character).ro_as_katar??0:0;
  const statusRates=renewalCollectStatusRates(originalItems);
  const castHeal=renewalEquipmentCastHeal(originalItems);
  const growth=renewalJobGrowth(character,survivorHpGrowth);
  const upperRanks=character.upperJob||["summoner","druid"].includes(character.job)?inheritedSkills(character,survivorHighTree(character)):undefined;
  const allocatedTraits=traitAllocation(character).values;
  const prizeFx=capsuleGearEffects({...character,activePet:Zn(character),traits:allocatedTraits,capsuleRanks:upperRanks,capsuleShadow:upperRanks?.ro_sc_autoshadowspell,capsuleGarment2:equipped.some(({slot,inst})=>slot==="garment"&&survivorOriginalEquipment[inst.itemId]?.ArmorLevel===2)},equipped,growth.traits);
  shadowApply(character,Object.values(shadowGear(Pt(),character)),prizeFx);
  costumeApply(costumeState(Pt(),character).stones,prizeFx,upperRanks??(survivorSkillTree.jobs[character.job]?inheritedSkills(character):{}));
  const petId=Zn(character);
  if(petId&&Object.hasOwn(petBook,petId))petApply(petId,mg(petId).intimacy,prizeFx,statusRates);
  tabletApply(Pt().capsuleState?.tablets,prizeFx);
  if(prizeFx.traits){growth.traits={...growth.traits};capsuleMerge(growth.traits,prizeFx.traits)}
  // Renewal 5402, 5449/5450, 5349. Learned passives do not change allocated points.
  if(character.upperJob==="night_watch")growth.traits.CON+=Math.min(10,upperRanks?.ro_nw_grenade_mastery??0);
  const traits=traitBonuses(character,growth.traits);
  if(character.upperJob==="hyper_novice"){
    traits.patk+=Math.min(10,upperRanks?.ro_hn_selfstudy_tatics??0);
    traits.smatk+=Math.min(10,upperRanks?.ro_hn_selfstudy_socery??0);
  }
  capsuleMerge(traits,prizeFx.special);
  traits.crate+=cards.filter(c=>c.Id===300366||c.Id===300368).length;
  survivorApplyMeal(meal,growth.bonus,prizeFx);
  capsuleMerge(growth.bonus,prizeFx.stats);
  capsuleMerge(bonuses,prizeFx.flat);
  capsuleMerge(damageRates,prizeFx.rates);
  for(const [k,values] of Object.entries(prizeFx.affinity))capsuleMerge(affinityRates[k]??={},values);
  const prize=prizeFx.extra;
  if(prizeFx.pet?.speed)cardSpecial.speedRate+=prizeFx.pet.speed;
  if(prizeFx.pet?.kyrie&&survivorSkillTree.jobs[character.job])
    prizeFx.pet.kyrie=Math.max(prizeFx.pet.kyrie,inheritedSkills(character).ro_pr_kyrie??0);
  if(prize.petIgnoreSize)cardSpecial.noSizeFix=true;
  for(const {inst} of equipped)for(const id of inst.cards??[]){
    const r=inst.refine??0;
    if([300378,300193,300192].includes(id)){
      traits.patk+=id===300378?20:1;
      traits.smatk+=id===300378?20:1;
    }
    if(id===4601||id===4602)cardSpecial.amdaraisPeriod=id===4601?4:6;
    if(id===4610)cardSpecial.damageCapPercent=40;
    if(id===300099||id===300100)prize.receivedHeal=(prize.receivedHeal??0)+(id===300099?15:30);
    if(id===300151)prize.perfectHit=(prize.perfectHit??0)+5;
    if(id===300014)cardSpecial.ingrid=(cardSpecial.ingrid??0)+1;
    if(id===300377){
      traits.patk+=2*Math.floor(r/3);
      traits.smatk+=2*Math.floor(r/3);
      if(r>=11)prize.fixed=(prize.fixed??0)+500;
    }
    if(id===300246&&r>=9){
      const rates=affinityRates.magicResistSize??={};
      rates.small=(rates.small??0)+(r>=11?3:1);
    }
  }
  equipAtk+=prize.atk??0;
  otherMatk+=prize.matk??0;
  growth.hpRate*=1+(prize.hpRate??0)/100;
  if(prize.fixed)castHeal.fixedMs=prize.fixed;
  castHeal.fixedCastRate=Math.min(castHeal.fixedCastRate,1-(prize.fixedRate??0)/100);
  if(prize.healOnly)castHeal.healOnly=prize.healOnly;
  if(prize.receivedHeal)castHeal.receivedHeal=prize.receivedHeal;
  castHeal.healRate+=(prize.heal??0)/100;
  for(const {inst} of equipped)survivorTraitRefine(traits,survivorOriginalEquipment[inst.itemId],inst.refine);

  const raceUtility=renewalEquipmentRaceUtility(originalItems);
  const skillWeapons=renewalSkillWeaponBonuses(equipped,survivorOriginalEquipment);
  survivorConfigureCardEffects(cards,cardSpecial,skillWeapons,character);
  for(const card of cards)if(card.Id===4480)skillWeapons.delay+=card.sealedDelay;
  skillWeapons.delay+=prize.delay??0;
  skillWeapons.cast+=prize.cast??0;
  if(prize.hpRecoveryRate)cardSpecial.hpRecoveryRate+=prize.hpRecoveryRate;
  capsuleMerge(skillWeapons.skills,prize.skills);
  capsuleMerge(skillWeapons.cooldowns,prize.cooldowns);
  for(const field of ["skillFixedMs","skillFixedRate","skillVariableMs"])if(prize[field])capsuleMerge(skillWeapons[field]??={},prize[field]);
  if(prize.noSizeFix)cardSpecial.noSizeFix=true;
  if(prize.intravision)cardSpecial.intravision=true;
  if(prize.procs?.astraStone)(cardSpecial.reactions??=[]).push(["stone",3000,false,450385]);
  if(prize.procs?.astraLex)(cardSpecial.hurtSkills??=[]).push(["ro_pr_lexaeterna",1,100,450385]);
  if(prize.waterBall)(cardSpecial.hurtSkills??=[]).push(["ro_wz_waterball",3,10,300200]);
  const regionalProcs=[];
  for(const {inst} of equipped){
    const fx=regionalGear(survivorOriginalEquipment[inst.itemId],inst.refine??0,character);
    if(fx.proc)regionalProcs.push(fx.proc);
    if(fx.stun)statusRates.attack.stun=(statusRates.attack.stun??0)+fx.stun;
    if(fx.cooldowns)capsuleMerge(skillWeapons.cooldowns,fx.cooldowns);
    if(fx.rangedResistance)damageRates.rangedResistance=(damageRates.rangedResistance??0)+fx.rangedResistance;
    if(fx.book!==undefined)cardSpecial.cursedBook=fx.book;
    for(const key of ["aspdFlat","aspdRate"])bonuses[key]+=fx[key]??0;
    for(const key of ["matkRate","atkRate","criticalDamage","rangedDamage"])damageRates[key]+=fx[key]??0;
    for(const [key,n] of Object.entries(fx.resist??{}))statusRates.resist[key]=(statusRates.resist[key]??0)+n;
    if(fx.archbishop)for(const race of ["angel","demon"]){
      const group=fx.archbishop==="cloak"?"magicDamageRace":"damageRace";
      const rates=affinityRates[group]??={};
      rates[race]=(rates[race]??0)+Math.floor((inst.refine??0)/2);
      affinityRates.resistRace[race]=(affinityRates.resistRace[race]??0)+Math.floor((inst.refine??0)/3);
    }
    if(fx.largeResist)affinityRates.resistSize.large=(affinityRates.resistSize.large??0)+fx.largeResist;
    if(fx.neutralResist)affinityRates.resistElement.neutral=(affinityRates.resistElement.neutral??0)+fx.neutralResist;
    if(fx.size)affinityRates.resistSize.all=(affinityRates.resistSize.all??0)+fx.size;
    if(fx.elements)affinityRates.magicAttackElement??={};
    if(fx.elements)for(const k of ["fire","earth","water","holy"])affinityRates.magicAttackElement[k]=(affinityRates.magicAttackElement[k]??0)+fx.elements;
    for(const [key,n] of Object.entries(fx.skills??{}))skillWeapons.skills[key]=(skillWeapons.skills[key]??0)+n;
    skillWeapons.delay+=fx.delay??0;
    skillWeapons.cast+=fx.cast??0;
    castHeal.healRate+=(fx.heal??0)/100;
  }
  castHeal.healRate*=1+traits.hplus/100;
  equipAtk+=skillWeapons.atk;
  otherMatk+=skillWeapons.matk;
  bonuses.aspdRate+=skillWeapons.aspd;
  raceUtility.variableCastRate=Math.max(0,raceUtility.variableCastRate-skillWeapons.cast/100);
  const equipmentSkills=renewalCollectEquipmentSkills(originalItems);
  if(equipmentIds.includes(2980))equipmentSkills.granted.PF_SPIDERWEB=1;
  if(equipped.some(({inst})=>inst.itemId===490866&&["D","C","B","A"].includes(inst.equipmentGrade)))
    equipmentSkills.granted.WL_RECOGNIZEDSPELL=3;
  if(cards.some(card=>card.Id===4217)){
    const level=survivorSkillTree.jobs[character.job]&&inheritedSkills(character).heal===10?10:1;
    equipmentSkills.unsupported=equipmentSkills.unsupported.filter(id=>id!==4217);
    for(const card of cards)if(card.Id===4217)equipmentSkills.autocasts.push({skill:"AL_HEAL",level,rate:20});
  }
  bonuses.def+=hardDef+Math.floor((refine+50)/100);
  bonuses.mdef+=hardMdef;
  const weapon=equipped.find(entry=>entry.slot==="weapon");
  const type=weapon?survivorWeaponRecords.get(Number(weapon.inst.itemId))?.SubType:"Fist";
  if(["trouvere","troubadour"].includes(character.upperJob)&&["Bow","Musical","Whip"].includes(type)){
    const bonus=3*Math.min(5,upperRanks?.ro_tr_stage_manner??0);
    traits.patk+=bonus;
    traits.smatk+=bonus;
  }
  if(!type)complete=false;
  const attackElement=renewalEquipmentElement(weapon?[survivorOriginalEquipment[weapon.inst.itemId],...(weapon.inst.cards??[]).map(id=>survivorOriginalCards[id])]:[],"attack");
  const defenseElement=renewalCanonicalElement(prize.armorChoice)??renewalEquipmentElement(originalItems,"defense");
  const defenseElementLevel=1; // bDefEle (Angeling, Ghostring, etc.) grants level 1.
  const mainWeapon=weapon?{itemId:Number(weapon.inst.itemId),quality:weapon.inst.quality??0,refine:weapon.inst.refine??0,equipmentGrade:weapon.inst.equipmentGrade}:null;
  const dualWield=equipped.some(entry=>entry.slot==="shield"&&survivorWeaponRecords.has(Number(entry.inst.itemId)));
  const shield=equipped.find(entry=>entry.slot==="shield");
  const offhand=dualWield?survivorWeaponRecords.get(Number(shield.inst.itemId))?.SubType:null;
  const offhandWeapon=dualWield?{itemId:Number(shield.inst.itemId),quality:shield.inst.quality??0,refine:shield.inst.refine??0,equipmentGrade:shield.inst.equipmentGrade}:null;
  const offhandGear=offhandWeapon?renewalEquippedWeaponStats(survivorWeaponRecords.get(offhandWeapon.itemId),offhandWeapon):null;
  const offhandSkillAtk=offhandGear?offhandGear.itemAtk+offhandGear.refineAtk:null;
  // TWRO 2020 case 4: both hands share offensive affinity rates.
  // Landgris SizeAtkPercent / SizeMatkPercent stack with equipped size bonuses.
  for(const [key,group,allowed] of [["CD_MACE_BOOK_M","damageSize",["Mace","2hMace","Book"]],["ABC_DAGGER_AND_BOW_M","damageSize",["Dagger","Bow"]],["ABC_MAGIC_SWORD_M","magicDamageSize",["Dagger","1hSword"]]]){
    const rank=upperRanks?.[upperId(key)];
    if(!rank||!allowed.includes(type))continue;
    for(const Size of ["Small","Medium","Large"]){
      const id=Size.toLowerCase();
      affinityRates[group][id]=(affinityRates[group][id]??0)+upperSizeRate(key,rank,{Size});
    }
  }
  const rightAffinityRates=affinityRates;
  const leftAffinityRates=dualWield?affinityRates:null;
  const defensePenetration=renewalCollectDefensePenetration(originalItems);
  for(const [k,values] of Object.entries(prize.pen))capsuleMerge(defensePenetration[k],values);
  const itemEffects=({inst})=>[survivorOriginalEquipment[inst.itemId],...(inst.cards??[]).map(id=>survivorOriginalCards[id])];
  const rightDefenseIgnore=dualWield?renewalCollectDefensePenetration(equipped.filter(entry=>entry!==shield).flatMap(itemEffects),{fullIgnoreOnly:true}):defensePenetration;
  const leftDefenseIgnore=dualWield?renewalCollectDefensePenetration(itemEffects(shield),{fullIgnoreOnly:true}):null;
  const offhandElement=dualWield?renewalEquipmentElement([survivorOriginalEquipment[shield.inst.itemId],...(shield.inst.cards??[]).map(id=>survivorOriginalCards[id])],"attack"):null;

  return {jobLevel:character.jobLevel,aspdPotion:survivorSpeedPotion(character),plagiarismSpeed:character.job==="rogue"?(inheritedSkills(character).ro_rg_plagiarism??0):0,angelMagic:prize.angelMagic,tabletKillHeal:prizeFx.tabletKillHeal,petEffects:prizeFx.pet,capsuleCri:prizeFx.flat.critical??0,capsuleAtk:prize.atk??0,capsuleMatk:prize.matk??0,sealedThanatos:equipped.some(e=>e.slot==="weapon"&&e.inst.cards?.some(id=>id===27210||id===4399)),sealedThanatosLeft:equipped.some(e=>e.slot==="shield"&&e.inst.cards?.some(id=>id===27210||id===4399)),capsulePerfectHit:prize.perfectHit??0,strategySlide:prize.strategySlide,shadowResPierce:prize.shadowResPierce,shadowMresPierce:prize.shadowMresPierce,enchantPierce:prize.enchantPierce??0,capsuleProcs:prize.procs,capsuleAutoStorm:prize.autoStorm,formulaSp:prize.formulaSp??0,capsuleHp:prize.hp??0,resolvedCards:cards,regionalProcs,traits,upperRanks,katarMastery,skillWeapons,thirdJobLevel:character.upperJob==='shadow_cross'?70:undefined,upperJob:character.upperJob??(character.emperor&&character.job==="star_gladiator"?"star_emperor":undefined),allocatedStats:{...character.stats},allocatedTraits,traitValues:growth.traits,jobBonus:growth.bonus,growthJob:growth.job,hpRate:growth.hpRate,level:character.level,job:character.promotion??character.job,mounted:cC(character),weaponType:type??"",equipAtk,otherMatk,cardSpecial,bonuses,equipmentIds,cardIds:cards.map(card=>card.Id),damageRates,affinityRates,statusRates,castHeal,raceUtility,equipmentSkills,attackElement,defenseElement,defenseElementLevel,complete,mainWeapon,dualWield,shield:!!shield&&!dualWield,shieldGear:shield&&!dualWield?{weight:(survivorOriginalEquipment[shield.inst.itemId]?.Weight??0)/10,refine:shield.inst.refine??0}:null,offhand,offhandWeapon,offhandSkillAtk,offhandElement,rightAffinityRates,leftAffinityRates,defensePenetration,rightDefenseIgnore,leftDefenseIgnore};
}
// db/re/skill_db.yml DamageFlags.Critical, restricted to available skill keys.
// Basic double/chain attacks use the shared accuracy roll instead.
// Renewal db/re 1c330583, status_calc_critical and is_attack_critical.
// twRO descriptions override the generic database. ROCalculator halves CRI
// before target LUK and floors to 0.01 percentage points (not 0.1).
function survivorCriticalEnabled(game,key){
  if(survivorUpperData[key]?.druid)return survivorUpperData[key].form==="wolf"?drMadness(game)===3:!!game.stats.ext.upper?.druid?.[6585];
  const ext=game.stats.ext;
  if(key==="MT_OVERDRIVE_PROTOCAL")return upperActive(game,"MT_SUMMON_ABR_INFINITY");
  if(key==="SHC_IMPACT_CRATER")return ext?.renewalLoadout?.weaponType==="Katar";
  if(key==="WH_GALESTORM")return !!ext?.upper?.gale;
  if(key==="SH_CHUL_HO_SONIC_CLAW")return spiritLinked(game,"CHUL_HO");
  if(key==="SKE_NOON_BLAST"||key==="SKE_SUNSET_BLAST")
    return !!ext?.upper?.sky||upperStacks(game,"sunPhase")===(key==="SKE_NOON_BLAST"?2:3);
  return true;
}
function survivorCriticalBase(stats){
  const ext=stats.ext,ctx=ext?.renewalLoadout;
  const cri=Math.round((stats.critChance??0)*10000)/100+(ext?.additionalCri??0)/10;
  return cri*(ctx?.weaponType==="Katar"?2:1);
}
function survivorCriticalChance(game,enemy,hit,monster=null,mode="skill"){
  const stats=game.stats,ctx=stats.ext?.renewalLoadout;
  const basic=mode==="basic",key=mode==="rune"?"RK_STORMBLAST":basic?"":survivorRenewal[hit.src]?.key;
  if(stats.ext?.upper?.venomIgnition||key==="IQ_BROKENHEAVEN"&&(stats.ext?.upper?.judgeChapter||stats.ext?.upper?.flameChapter))return 0;
  if(mode==="skill"&&(!survivorSkillCanCrit(hit.src)||!survivorCriticalEnabled(game,key)))return 0;
  if(key==="LG_PINPOINTATTACK"||key==="KN_AUTOCOUNTER")return 1;
  if(key==="NJ_KIRIKAGE")return (25+5*(hit.survivorCritRank??game.loadout?.survivorAttackRanks?.[hit.src]??1))/100;
  const target=monster??(enemy?survivorOriginalMonster(enemy):null);
  const race=ctx?.raceUtility?.critical?.[target?.Race]??0;
  const arrow=basic&&survivorPhysicalRanged(hit.src)?ctx?.cardSpecial?.longCrit??0:0;
  const blessing=basic&&stats.ext?.blessCrit&&game.buffValue("blessing")>0?stats.ext.blessCrit:0;
  let cri=survivorCriticalBase(stats)+race+100*(game.buffValue("crit")+(hit.critBonus??0)+arrow+blessing);
  if(survivorHalfCritical.has(key)||key==="LG_CANNONSPEAR"&&survivorGrandJudgement(game))cri/=2;
  if(key==="SN_SHARPSHOOTING")cri+=50;
  if(enemy){
    if(!(enemy.survivorCurseUntil>game.time))cri-=target?.RequiredCri!=null?target.RequiredCri-100:(target?.Luk??0)/5;
    if(enemy.survivorSleepUntil>game.time)cri*=2;
  }
  if(game.runes)cri+=100*runeGemCrit(game,hit.runeLink??runeSkill(game,hit.src));
  if(game.runeAura)cri+=15*runeAura(game,"準");
  return Math.max(0,Math.min(10000,Math.floor(cri*100+1e-8)))/10000;
}
function survivorTraitRefine(traits,row,refine){
  if(!Number.isInteger(refine)||refine<1||refine>20)return;
  if(row?.Type==="Weapon"&&row.WeaponLevel===5){
    traits.patk+=2*refine;
    traits.smatk+=2*refine;
  }
  if(row?.Type==="Armor"&&row.ArmorLevel===2){
    traits.res+=2*refine;
    traits.mres+=2*refine;
  }
}
// Native bows, firearms and instruments use projectile, whips use ranged_strike.
function survivorPhysicalRanged(id){
  const tags=we[id]?.tags;
  return !!(tags?.includes("ranged")||tags?.includes("ranged_strike")||
    (tags?.includes("projectile")&&tags.includes("physical")));
}
function survivorDoubleStrike(game,roll){
  const weaponType=game.loadout?.weapon?.wtype,ext=game.stats.ext;
  const dbl=game.runes&&runeBy(game,67)&&weaponType==="단검"&&ext.renewalDoubleAttack?
    (runeRoll(game,67,ext.renewalDoubleAttack*.07,roll)?0:1):roll();
  if(game.shadowBlocks>0&&weaponType&&dbl<ext.upper?.warrior/10)return {multiplier:2,hits:2,hitBonus:0};
  return survivorDoubleAttackProfile(ext.renewalDoubleAttack,weaponType,dbl);
}
// Keep the bolt source for MATK, skill bonuses, runes and Magic Echo. Only
// physical contact effects see a normal weapon hit, once per attack.
function survivorContactHit(game,hit){
  if(!hit.survivorFistRatio||hit.final||hit.survivorSecondary)return hit;
  return {...hit,src:game.weaponBasic,survivorAttackKind:undefined,survivorWeaponRange:"melee",survivorCritical:false};
}
function survivorSpellFistDouble(game,roll=ge){
  const ext=game.stats.ext;
  if(!(ext.renewalDoubleAttack>0&&game.loadout?.weapon?.wtype==="단검")&&!(game.shadowBlocks>0&&ext.upper?.warrior))return false;
  return survivorDoubleStrike(game,roll).multiplier===2;
}
function survivorBasicAccuracy(game,enemy,damage,hit,roll=ge){
  if(damage<=0||!hit.src||hit.src!==game.basicAttack||hit.src!==game.weaponBasic||hit.final||hit.part||hit.survivorFireExtra)return null;
  if(!survivorPhysicalRanged(hit.src)&&!we[hit.src]?.tags?.includes("melee"))return null;
  const derived=survivorAilmentStats(game,game.stats.ext?.renewalDerived);
  if(!derived?.complete)return null;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  if(!monster)return null;
  const defender=survivorMvpEffectiveDefender(game,enemy,monster);
  const triple=game.stats.ext.renewalTripleAttack>0?survivorTripleAttackProfile(game.stats.ext.renewalTripleAttack,roll()):null;
  const critical=survivorFusionWeaponHit(game,hit)||(!triple&&roll()<survivorCriticalChance(game,enemy,hit,monster,"basic"));
  const research=game.stats.ext.renewalWeaponResearch??0;
  const weaponType=game.loadout?.weapon?.wtype;
  const eChain=game.stats.ext?.upper?.eChain;
  const chain=!triple&&(eChain&&["Revolver","Rifle","Shotgun","Gatling","Grenade"].includes(game.stats.ext.renewalLoadout?.weaponType)?roll()<.05*eChain:survivorChainActionProc(game.skillLevel("chain_action"),weaponType,roll()));
  const profile=triple??(chain?{multiplier:2,hits:2,hitBonus:0}:survivorDoubleStrike(game,roll));
  const attacker={...derived,hit:derived.hit+profile.hitBonus};
  const vulture=game.stats.ext.renewalLoadout?.weaponType==="Bow"?game.stats.ext.renewalVultureRank:0;
  if(vulture)attacker.hit+=vulture;
  const landed=survivorFusionActive(game)||(!critical&&capsulePerfectHit(game,roll))?true:research>0?(critical||roll()<renewalResearchHitChance(attacker.hit,defender.flee,research)):renewalWeaponHitResult(attacker,defender,{critical,roll:roll()});
  if(chain&&landed)game.quickDraw={until:game.time+1.5,e:enemy};
  const ctx=game.stats.ext?.renewalLoadout;
  // Separate rolls only for dual weapons supported by the TWRO lane.
  const dual=!!(ctx?.complete&&ctx.dualWield&&ctx.mainWeapon&&ctx.offhandWeapon);
  if(!dual)return {critical,landed,profile,chain,triple:!!triple};
  const leftLanded=survivorFusionActive(game)||capsulePerfectHit(game,roll)?true:research>0?roll()<renewalResearchHitChance(derived.hit,defender.flee,research):renewalWeaponHitResult(derived,defender,{critical:false,roll:roll()});
  return {critical,landed:landed||leftLanded,rightLanded:landed,leftLanded,profile,chain,triple:!!triple};
}
// Record the original weapon component separately; do not multiply native
// damage as a whole by size, or silently discard the existing run upgrades.
function survivorTaiwanWeaponRoll(game,item,gear,sizeRate,critical){
  const stats=game.stats,ctx=stats.ext.renewalLoadout;
  const ranged=["Bow","Musical","Whip","Revolver","Rifle","Gatling","Shotgun","Grenade"].includes(item.SubType);
  const over=gear.overrefine>0?1+Math.floor(ge()*gear.overrefine):0;
  const result=twWeaponAtk({base:gear.itemAtk,primary:ranged?stats.dex:stats.str,level:gear.weaponLevel,
    refineAtk:gear.refineAtk,overrefineAtk:over,size:stats.ext.renewalIgnoreSize||ctx.cardSpecial?.noSizeFix?1:sizeRate/100,
    roll:ge(),maximize:!!stats.ext.renewalMaximize,critical,bow:item.SubType==="Bow"});
  return stats.ext.crestWeapon?{...result,damage:Math.floor(result.damage*1.1)}:result;
}
function survivorTaiwanSkillWeaponDelta(game,monster,hit){
  const equipped=game.stats.ext.renewalLoadout?.mainWeapon;
  if(!equipped||hit.survivorWeaponRearRate<=0)return 0;
  const item=survivorWeaponRecords.get(equipped.itemId);
  const gear=renewalEquippedWeaponStats(item,equipped);
  if(!gear)return 0;
  const equippedAtk=gear.itemAtk+gear.refineAtk;
  const rearAtk=hit.survivorWeaponBaseAtk*(1-hit.survivorWeaponFrontShare)-(hit.survivorSkillOffhandAtk??0);
  const sizeRate=renewalWeaponSizeRate(item.SubType,monster.Size);
  if(sizeRate===null||equippedAtk>rearAtk+1e-9)return 0;
  const weapon=survivorTaiwanWeaponRoll(game,item,gear,sizeRate,hit.survivorWeaponCritical===true);
  return weapon?twRate(Math.max(0,weapon.damage+(game.crescentAtk??0)),1+(hit.survivorWeaponExtraRate??0))-equippedAtk:0;
}
// Shared percentage points. Non-critical hits and critical hits are mutually exclusive.
function survivorHitDamagePoints(ext){
  const ignition=ext.upper?.venomIgnition;
  return (ext.renewalLoadout?.damageRates?.hitDamage??0)+(ext.runHitDamage??0)+(ignition?25+15*ignition:0)+10*(ext.upper?.noboru??0);
}
// Fists use only status and equipment ATK. Use the pinned refine table at all
// supported levels without inferring an additional weapon tier at +16.
function survivorTaiwanBasicDamage(game,enemy,hit,accuracy){
  const ctx=game.stats.ext?.renewalLoadout,stats=game.stats;
  if(!accuracy||!ctx?.complete||ctx.dualWield&&(!ctx.mainWeapon||!ctx.offhandWeapon))return null;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  const item=ctx.mainWeapon?survivorWeaponRecords.get(ctx.mainWeapon.itemId):null;
  const gear=item?renewalEquippedWeaponStats(item,ctx.mainWeapon):null;
  if(!monster||ctx.mainWeapon&&!gear)return null;
  const target=survivorEnemyElementOverride(game,enemy,monster)??monster;
  const element=renewalCanonicalElement(hit.element??ctx.attackElement??"Neutral");
  const statusElement=renewalCanonicalElement(game.survivorMildWind??"Neutral");
  const attr=hit.survivorIgnoreElement?100:survivorOutgoingRate(game,element,target,enemy)+survivorFourElementBonus(game,enemy,element);
  const neutral=hit.survivorIgnoreElement?100:survivorOutgoingRate(game,statusElement,target,enemy)+survivorFourElementBonus(game,enemy,statusElement);
  const sizeRate=item?renewalWeaponSizeRate(item.SubType,monster.Size):100;
  if(attr===null||neutral===null||sizeRate===null)return null;
  const ranged=survivorPhysicalRanged(hit.src)||["Bow","Musical","Whip","Revolver","Rifle","Gatling","Shotgun","Grenade"].includes(item?.SubType);
  const weapon=gear?survivorTaiwanWeaponRoll(game,item,gear,sizeRate,accuracy.critical):{damage:0};
  if(!weapon)return null;
  const rates=(ctx.dualWield?ctx.rightAffinityRates:ctx.affinityRates)??{},damageRates=ctx.damageRates??{};
  const group=(key,value,source=rates)=>{const row=source[key]??{},id=String(value??"").replace(/_/g,"").toLowerCase();return (row[id]??0)+(id==="all"?0:row.all??0);};
  const defender=survivorEffectiveMonsterStats(game,enemy,monster);
  const gun=stats.ext.survivorMadnessCancel||stats.ext.survivorGatlingFever||stats.ext.survivorMagicalBullet;
  const equipAtk=survivorFixedAtk(stats,game)+(gun?survivorGunslingerAttackBonus(game,enemy):0);
  const dragon=monster.Race==="Dragon"?4*(stats.ext.renewalDragonology??0):0;
  const chaos=stats.ext.songChaos&&!enemy.def?.boss&&!enemy.def?.t3;
  const fusion=survivorFusionWeaponHit(game,hit);
  const extraRate=property=>hit.survivorIgnoreElement?1:Math.max(0,survivorOutgoingRate(game,property,target,enemy))/100;
  const edp=twEdpModifiers(stats.ext.edpRank,hit.src,game.survivorFireEnd>game.time,extraRate("Poison"),extraRate("Fire"));
  const inputs={hitDamage:survivorHitDamagePoints(stats.ext),piercing:ctx.sealedThanatos,weaponExtraRate:edp.weaponExtraRate,patk:ctx.traits?.patk??0,crate:ctx.traits?.crate??0,statusAtk:renewalBaseStats(ctx.level,stats,ctx.weaponType).statusAtk,weaponAtk:Math.max(0,weapon.damage+(game.crescentAtk??0))*(game.stats.ext.upper?.earthCharm?2.5:1),equipAtk,masteryAtk:survivorTargetMastery(game,monster,hit.src)+(stats.ext.renewalBasicMastery??0),statusElement:Math.max(0,neutral)/100,element:Math.max(0,attr+(hit.survivorIgnoreElement?0:capsuleWindBonus(game,element)))/100,race:group("damageRace",monster.Race)+dragon,size:group("damageSize",monster.Size)+(stats.ext.runePower??0),targetElement:group("damageElement",target.Element),enemyClass:group("damageClass",monster.Class),rearSkillRate:edp.multiplier*renewalMonsterSpecificRates(rates,monster).reduce((a,b)=>a*b,1),debuffRate:capsuleMagicPoison(game,enemy,hit),atkRate:(damageRates.atkRate??0)+(stats.ext.highAtkRate??0)-(game.survivorPlayerStatuses?.curse>game.time?25:0),rangeRate:survivorNoboruRangeBonus(stats.ext)+(ranged?(damageRates.rangedDamage??0)+upperRangedBonus(stats.ext):damageRates.meleeDamage??0)+(stats.ext.runePower??0),criticalRate:(stats.ext.runePower??0)+10*(stats.ext.upper?.noboru??0)+(damageRates.criticalDamage??0)+(stats.ext.runCritical??0)+100*(stats.ext.songCritDamage??0),critical:accuracy.critical,hardDef:defender.hardDef,softDef:defender.softDef,ignoreHardDefRate:renewalTargetDefensePenetration(ctx.defensePenetration,monster,"weapon"),ignoreDefense:fusion||chaos||renewalTargetIgnoresPhysicalDefense(ctx.rightDefenseIgnore,monster)};
  // ATK multipliers precede defense, matching the legacy skill ATK branch.
  inputs.skillRatio=(stats.ext.songAtkMultiplier??1)*(survivorAutoBerserkActive(game)?1.32:1);
  const result=ctx.dualWield?twBasicHand(inputs):twPhysical(inputs);
  if(!result)return null;
  let settled=result.damage;
  if(ctx.dualWield){
    const leftItem=survivorWeaponRecords.get(ctx.offhandWeapon.itemId);
    const leftGear=renewalEquippedWeaponStats(leftItem,ctx.offhandWeapon);
    if(!leftGear)return null;
    const leftSize=renewalWeaponSizeRate(leftItem.SubType,monster.Size);
    const leftElement=renewalCanonicalElement(game.survivorMildWind??(hit.element&&element!==renewalCanonicalElement(ctx.attackElement??"Neutral")?hit.element:ctx.offhandElement??"Neutral"));
    const leftAttr=hit.survivorIgnoreElement?100:survivorOutgoingRate(game,leftElement,target,enemy);
    if(leftSize===null||leftAttr===null)return null;
    const leftOver=leftGear.overrefine>0?1+Math.floor(ge()*leftGear.overrefine):0;
    const leftWeapon=twWeaponAtk({base:leftGear.itemAtk,primary:stats.str,level:leftGear.weaponLevel,refineAtk:leftGear.refineAtk,overrefineAtk:leftOver,size:stats.ext.renewalIgnoreSize||ctx.cardSpecial?.noSizeFix?1:leftSize/100,roll:ge(),maximize:!!stats.ext.renewalMaximize,critical:false});
    if(!leftWeapon)return null;
    const leftRates=ctx.leftAffinityRates??{};
    const left=twBasicHand({...inputs,hand:"left",critical:false,piercing:ctx.sealedThanatosLeft,ignoreDefense:fusion||chaos||renewalTargetIgnoresPhysicalDefense(ctx.leftDefenseIgnore,monster),weaponAtk:leftWeapon.damage,element:Math.max(0,leftAttr+(hit.survivorIgnoreElement?0:capsuleWindBonus(game,leftElement)))/100,race:group("damageRace",monster.Race,leftRates)+dragon,size:group("damageSize",monster.Size,leftRates),targetElement:group("damageElement",target.Element,leftRates),enemyClass:group("damageClass",monster.Class,leftRates),rearSkillRate:edp.multiplier*renewalMonsterSpecificRates(leftRates,monster).reduce((a,b)=>a*b,1)});
    if(!left)return null;
    const ninja=["kagerou","oboro","shinkiro","shiranui"].includes(ctx.growthJob);
    const hands=survivorDualHandDamage(result.damage,left.damage,ninja?stats.ext.upper?.ninjaRight:stats.ext.renewalRightMastery,ninja?stats.ext.upper?.ninjaLeft:stats.ext.renewalLeftMastery,ninja);
    settled=(accuracy.rightLanded===false?0:hands.right*accuracy.profile.multiplier)+(accuracy.leftLanded===false?0:hands.left);
  }
  const activeWeapon=game.weapons?.find(weapon=>weapon.id===game.basicAttack);
  const upgradeRate=1+(activeWeapon?.mod(game).dmg??0);
  if(monster.Res>0)settled=dummySkillResistance(settled,capsuleResistance(ctx,upperResistance(game,enemy,monster.Res,false),false,stats.ext),null,true);
  const kihop=stats.ext.renewalKihop?survivorKihopMultiplier(game,{...hit,survivorCritical:accuracy.critical}):1;
  return settled*kihop*(hit.survivorReactRate??1)*(stats.ext.newPoison===12722?1.15:1)*(ctx.dualWield?1:accuracy.profile.multiplier)*upgradeRate*survivorTaiwanRunDamageMultiplier(game,enemy,hit)*survivorCelestialDamage(game,enemy,hit,true);
}
// Target-dependent rates are evaluated at impact, even for a delayed echo.
// This function never spawns attacks, spends buffs or triggers on-hit effects.
function survivorTargetDamage(game,enemy,{hit,raw,accuracy,critical}){
  if(hit.final||!(raw>0))return {damage:raw,elementRate:1};
  const stats=game.stats,ctx=stats.ext?.renewalLoadout;
  const rate=hit.survivorIgnoreElement?100:survivorOriginalHitElement(game,enemy,hit);
  const elementRate=Math.max(0,rate??100)/100;
  const split=rate!==null&&Number.isFinite(hit.survivorWeaponFrontShare)&&stats.ext?.renewalDerived?.complete;
  const front=split&&!hit.survivorIgnoreElement?survivorOriginalHitElement(game,enemy,{...hit,element:game.survivorMildWind??"Neutral"}):100;
  if(split)hit={...hit,survivorWeaponFrontRate:Math.max(0,front??100)/100,survivorWeaponRearRate:elementRate,survivorWeaponCritical:critical};
  if(hit.survivorSoulRatio!==undefined){
    const undead=survivorOriginalMonster(enemy)?.Element==="Undead"||enemy.def.undead;
    hit={...hit,survivorTaiwanRatio:hit.survivorSoulRatio+(undead?hit.survivorSoulBonus:0)};
  }
  const damageSkillKey=hit.survivorElementalBoltKey??survivorRenewal[hit.src]?.key;
  // ATK-based skills add percentage points of base ATK, never a fraction of the finished hit.
  const ratioBase=hit.survivorRatioBase??hit.survivorWeaponBaseAtk;
  if(!accuracy&&hit.survivorAttackKind==="weapon"&&ratioBase>0){
    raw+=ratioBase*survivorPhysicalRatioBonus(stats.ext)/100;
  }
  const symphony=survivorSymphonySkillBonus(stats.ext,damageSkillKey);
  const skillRate=symphony/100+renewalEquipmentSkillDamageRate([...(ctx?.equipmentIds??[]).map(id=>survivorOriginalEquipment[id]),...(ctx?.resolvedCards??(ctx?.cardIds??[]).map(id=>survivorOriginalCards[id]))],damageSkillKey,ctx?.katarMastery)+((ctx?.skillWeapons?.skills?.[damageSkillKey]??0)+(hit.survivorClimaxBonus??0)+drIceSkillBonus(game,damageSkillKey)+(game.gunTrigger?.until>game.time&&game.gunTrigger.target===damageSkillKey?game.gunTrigger.rate:0)+(upperActive(game,"ABC_ABYSS_SLAYER")&&["ABC_ABYSS_FLAME","ABC_ABYSS_SQUARE"].includes(damageSkillKey)?ctx?.capsuleProcs?.slayerBonus??0:0)+(game.ruberUntil>game.time&&["SM_BASH","KN_BOWLINGBASH"].includes(damageSkillKey)?20:0))/100;
  const basicDamage=survivorTaiwanBasicDamage(game,enemy,hit,accuracy);
  const magicDamage=basicDamage===null?survivorTaiwanMagicDamage(game,enemy,hit,skillRate):null;
  let damage=basicDamage??magicDamage;
  let finalCrit=magicDamage!==null&&critical&&survivorFusionCritical(game,hit)?renewalCriticalMultiplier(ctx?.traits?.crate??0):1;
  if(damage===null){
    if(!split&&!elementRate)return {damage:0,elementRate};
    let factor=game.damageMultiplier()*survivorRaidMultiplier(game,enemy)*survivorCelestialDamage(game,enemy,hit);
    if(!split)factor*=elementRate;
    if(!hit.coffeeExtra&&!hit.coffeeUtility)factor*=coffeeEffects(game,hit.src)?.damage??1;
    const traits=ctx?.traits;
    // TWRO: bonus critical damage is applied before DEF. C.RATE modifies
    // the separate final multiplier. Already-settled hits never enter here.
    const physical=accuracy||hit.survivorAttackKind==="weapon";
    const special=hit.survivorAttackKind==="magic"?traits?.smatk:physical?traits?.patk:0;
    let bonusRate=0;
    if(critical){
      const bonus=(split?(stats.ext.runePower??0)/100:0)+(stats.critMult??1.4)-1.4+game.buffValue("trueSight")+(hit.critDmg??0)+(ctx?.damageRates?.criticalDamage??0)/100+(stats.ext?.songCritDamage??0)+.10*(stats.ext?.upper?.noboru??0);
      bonusRate=bonus*(accuracy?1:.5);
      finalCrit=renewalCriticalMultiplier(traits?.crate??0);
    }
    const hitDamage=twHitDamageRate(survivorHitDamagePoints(stats.ext),physical,critical,accuracy?null:survivorRenewal[hit.src]?.key);
    hit={...hit,survivorSpecialRate:special??0,survivorCritRate:bonusRate,survivorHitDamage:hitDamage};
    if(accuracy&&survivorPhysicalRanged(hit.src)&&hit.survivorWeaponRange!=="ranged")factor*=Math.max(0,1+((ctx?.damageRates?.rangedDamage??0)+upperRangedBonus(stats.ext))/100);
    if(game.survivorPlayerStatuses?.curse>game.time&&(accuracy||hit.survivorAttackKind==="weapon"))factor*=.75;
    if(enemy.guardUntil>game.time)factor*=1-enemy.guard;
    if(enemy.markUntil>game.time)factor*=1+enemy.markSum(game.time);
    damage=survivorDamageAfterDefense(game,enemy,raw*factor*game.petrifiedMult(enemy),hit);
  }
  if(damage>0&&magicDamage===null)damage*=skillRate;
  if(damage>0&&(accuracy||hit.survivorAttackKind==="weapon")){
    if(stats.ext?.renewalBerserk&&hit.src===game.basicAttack&&!hit.part)damage*=3;
    damage=damage*(stats.ext?.highPhysical??1)*(stats.ext?.highKatar??1)+(stats.ext?.highAura??0)*(stats.ext.renewalLoadout?.level??1);

  }
  if(finalCrit!==1&&damage>0)damage=Math.max(1,twRate(damage,finalCrit));
  if(damage>0&&!hit.survivorFireExtra&&!hit.survivorEquipmentProc)damage+=stats.ext?.songDissonance??0;
  const settled=upperOutgoing(game,enemy,hit,damage);
  return {damage:hit.survivorFistDouble?settled*2:settled,elementRate};
}
function survivorTaiwanRunDamageMultiplier(game,enemy,hit){
  const definitionRate=coffeeEffects(game,hit.src)?.damage??1;
  const runRate=game.damageMultiplier?.()??1;
  return definitionRate*runRate*survivorRaidMultiplier(game,enemy);
}
// Explicit per-hit skill ratio; never infer a ratio from Coffee total damage.
function survivorTaiwanMagicDamage(game,enemy,hit,skillRate=1){
  const ctx=game.stats.ext?.renewalLoadout,stats=game.stats;
  if(hit.final||hit.survivorAttackKind!=="magic"||!Number.isFinite(hit.survivorTaiwanRatio)||!ctx?.complete||ctx.dualWield)return null;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  if(!monster)return null;
  const item=ctx.mainWeapon?survivorWeaponRecords.get(ctx.mainWeapon.itemId):null;
  const gear=item?renewalEquippedWeaponStats(item,ctx.mainWeapon):null;
  if(ctx.mainWeapon&&!gear)return null;
  const weapon=gear?twWeaponMatk({base:gear.itemMatk,level:gear.weaponLevel,refineMatk:gear.refineMatk,overrefine:gear.overrefine,maximize:capsuleMaxMatk(game),roll:ge(),overroll:ge()}):{damage:0};
  if(!weapon)return null;
  const target=survivorEnemyElementOverride(game,enemy,monster)??monster;
  const element=renewalCanonicalElement(hit.element);
  const attr=hit.survivorIgnoreElement?100:survivorOutgoingRate(game,element,target,enemy)+survivorFourElementBonus(game,enemy,element);
  if(attr===null)return null;
  const rates=ctx.affinityRates??{},damageRates=ctx.damageRates??{};
  const group=(key,value)=>{const row=rates[key]??{},id=String(value??"").replace(/_/g,"").toLowerCase();return (row[id]??0)+(id==="all"?0:row.all??0);};
  const defender=survivorEffectiveMonsterStats(game,enemy,monster);
  const result=twMagic({constant:stats.ext.upper?.elemental?.size===1?survivorLittleSpiritDamage(stats,hit.src):0,amplificationLevel:stats.ext.magicPower??0,resist:monster.Mres>0?value=>dummySkillResistance(value,capsuleResistance(ctx,upperResistance(game,enemy,monster.Mres,true),true),survivorRenewal[hit.src]?.key):undefined,debuffRate:capsuleMagicPoison(game,enemy,hit),hits:hit.survivorTaiwanHits??1,skillBonus:(skillRate-1)*100,split:hit.survivorMagicSplit??1,statusMatk:twStatusMatk(ctx.level,stats)+(ctx.traits?.matk??0),smatk:ctx.traits?.smatk??0,weaponMatk:weapon.damage,otherMatk:(ctx.otherMatk??0)+(stats.ext.upperMatk??0)+(stats.ext.impositio??0)+(stats.ext.volcanoAtk??0)+(hit.survivorSkillMatk??0),matkRate:damageRates.matkRate??0,raceRate:group("magicDamageRace",monster.Race)+(monster.Race==="Dragon"?2*(stats.ext.renewalDragonology??0):0),sizeRate:group("magicDamageSize",monster.Size),classRate:group("magicDamageClass",monster.Class),targetElementRate:group("magicDamageElement",target.Element),attackElementRate:group("magicAttackElement",element)+survivorElementMagicBonus(stats,element)+(game.drStomp?.until>game.time&&element.toLowerCase()==="earth"?15:0),skillRatio:(Math.floor(hit.survivorTaiwanRatio*100+1e-8)/100+(game.survivorCrest===hit.element+"3"?.25:0))*(hit.src==="frost_diver"?1+.05*(ctx.cardSpecial?.[4208]??0):1),hardMdef:hit.ignoreDefense?0:defender.hardMdef,softMdef:hit.ignoreDefense?0:defender.softMdef,ignoreHardMdefRate:renewalTargetDefensePenetration(ctx.defensePenetration,monster,"magic"),element:hit.survivorIgnoreElement?1:Math.max(0,attr+capsuleWindBonus(game,element)+survivorCrystalElementBonus(game,enemy,"magic",element))/100});
  return result?result.damage*(hit.survivorRunDamageRate??1)*survivorTaiwanRunDamageMultiplier(game,enemy,hit):null;
}
// Native Geffen variants share the original Kobold group, including the
// enlarged melee variants and runner. The banner is a separate object.
const survivorNativeKobolds=new Set(["kobold","kobold_2","kobold_3","kobold_archer",
  "kobold_axe","kobold_hammer","kobold_mace","kobold_leader","kobold_runner"]);
function survivorSkillRates(base,hit){
  if(hit.survivorCritRate)base=twRate(base,1+hit.survivorCritRate);
  else if(hit.survivorHitDamage)base=twRate(base,1+hit.survivorHitDamage/100);
  if(hit.survivorSpecialRate)base=twRate(base,1+hit.survivorSpecialRate/100);
  return base;
}
function survivorTargetMastery(game,monster,id){
  const ext=game.stats.ext;
  return survivorWeaponMasteryBonus(ext)+3*survivorCardSpiritSpheres(game).length+
    survivorAcolyteMonsterBonus(monster,ext.renewalDemonBane,ext.renewalLoadout?.level)+
    survivorBeastBaneBonus(monster,ext.renewalBeastBane,game)+
    (id==="cart_revolution"?0:4*(ext.renewalHiltBinding??0));
}
function survivorDamageAfterDefense(game,enemy,damage,hit){
  if(damage<=0||hit.final||hit.survivorFireExtra)return damage;
  const derived=survivorAilmentStats(game,game.stats.ext?.renewalDerived);
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  if(!monster||!derived?.complete){
    damage=survivorSkillRates(damage,hit);
    const physical=hit.survivorAttackKind==="weapon"||
      (hit.survivorAttackKind==null&&!hit.part&&hit.src&&hit.src===game.basicAttack&&hit.src===game.weaponBasic);
    if(physical&&hit.survivorWeaponRange==="ranged")damage*=1+((game.stats.ext?.renewalLoadout?.damageRates?.rangedDamage??0)+upperRangedBonus(game.stats.ext))/100;
    if(monster||!physical||!survivorNativeKobolds.has(enemy?.def?.id))return damage;
    const rate=game.stats.ext?.renewalLoadout?.affinityRates?.damageRaceGroup?.kobold??0;
    return damage*Math.max(0,1+rate/100);
  }
  const kind=hit.survivorAttackKind??(hit.survivorCritical!==undefined?"weapon":null);
  if(!kind)return survivorSkillRates(damage,hit);
  const defender=survivorEffectiveMonsterStats(game,enemy,monster);
  const rank=game.stats.ext?.renewalDragonology;
  const ctx=game.stats.ext?.renewalLoadout;
  const existingRates=ctx?.affinityRates;
  const override=existingRates?survivorEnemyElementOverride(game,enemy,monster):null;
  const affinityTarget=override&&override!==monster?{...monster,...override}:monster;
  const split=kind==="weapon"&&Number.isFinite(hit.survivorWeaponFrontRate);
  const hasBaseAtk=split&&Number.isFinite(hit.survivorWeaponBaseAtk)&&hit.survivorWeaponBaseAtk>0;
  const mastery=kind==="weapon"?survivorTargetMastery(game,monster,hit.src):0;
  let adjusted;
  if(hasBaseAtk){
    // TWRO pp. 2–3: rear cards round separately, then add the ATK% branch.
    // Mastery and the two elemental parts are combined before skill scaling.
    const base=hit.survivorWeaponBaseAtk;
    const front=base*hit.survivorWeaponFrontShare;
    const rateFor=el=>hit.survivorIgnoreElement?1:Math.max(0,survivorOutgoingRate(game,el,affinityTarget,enemy))/100;
    const edp=twEdpModifiers(game.stats.ext.edpRank,hit.src,game.survivorFireEnd>game.time,rateFor("Poison"),rateFor("Fire"));
    hit={...hit,survivorWeaponExtraRate:edp.weaponExtraRate};
    // Only add the ATK missing from the source attack. The front/rear split
    // still uses the original base so the skill ratio and flat addends survive.
    const rear=Math.max(0,base-front-(hit.survivorSkillOffhandAtk??0)+survivorTaiwanSkillWeaponDelta(game,monster,hit)+(game.stats.ext.upperSkillAtk??0));
    const runeRates=game.stats.ext.runePower?{...existingRates,damageSize:{...existingRates?.damageSize,all:(existingRates?.damageSize?.all??0)+game.stats.ext.runePower}}:existingRates;
    const cardAtk=twRate(survivorDragonAffinity(runeRates,affinityTarget,rank,{kind,weaponAtk:rear}),edp.multiplier*capsuleMagicPoison(game,enemy,hit));
    const percentAtk=Math.floor(rear*((ctx?.damageRates?.atkRate??0)+(game.stats.ext.highAtkRate??0))/100);
    const frontAtk=hit.survivorWeaponFrontRate===1?front:twRate(front,hit.survivorWeaponFrontRate);
    const rearAtk=hit.survivorWeaponRearRate===1?cardAtk+percentAtk:twRate(cardAtk+percentAtk,hit.survivorWeaponRearRate);
    adjusted=survivorSkillRates(frontAtk+rearAtk+mastery,hit)*(damage/base);
  }else{
    const debuff=kind==="weapon"||kind==="magic"?capsuleMagicPoison(game,enemy,hit):1;
    const affinity=(existingRates||(rank&&monster.Race==="Dragon")?survivorDragonAffinity(existingRates,affinityTarget,rank,{kind}):1)*debuff;
    const front=split?damage*hit.survivorWeaponFrontShare:0;
    adjusted=split?front*hit.survivorWeaponFrontRate+(damage-front)*hit.survivorWeaponRearRate*affinity:damage*affinity;
  }
  if(split&&adjusted<=0)return 0;
  const prepared=kind==="weapon"&&survivorAutoBerserkActive(game)?adjusted*1.32:adjusted;
  const range=kind==="weapon"?hit.survivorWeaponRange:null;
  // Rune 22540 shares the range bonus with equipment.
  const runeRange=split?(game.stats.ext.runePower??0):0;
  const rangeRate=(range?survivorNoboruRangeBonus(game.stats.ext):0)+(range==="ranged"?(ctx?.damageRates?.rangedDamage??0)+upperRangedBonus(game.stats.ext)+runeRange:
    range==="melee"?(ctx?.damageRates?.meleeDamage??0)+runeRange:0);
  const scaled=(hasBaseAtk?prepared:survivorSkillRates(prepared,hit))*Math.max(0,1+(rangeRate??0)/100);
  const afterDefense=value=>monster.Res>0||monster.Mres>0?dummySkillResistance(value,kind==="magic"?capsuleResistance(ctx,upperResistance(game,enemy,monster.Mres,true),true):kind==="weapon"?capsuleResistance(ctx,upperResistance(game,enemy,monster.Res,false),false,game.stats.ext):0,survivorRenewal[hit.src]?.key,hit.src===game.basicAttack&&!hit.part):value;
  const penetration=renewalTargetDefensePenetration(ctx?.defensePenetration,monster,kind);
  // Renewal battle.cpp: pierced attacks skip both DEF stages and gain
  // effective hard DEF * skill ATK multiplier / 2. Fixed damage stays native.
  // ROCalculator skills.json: both Dragonic Breath modes set transWeaponDEF.
  const flatWeaponDef=kind==="weapon"&&survivorRenewal[hit.src]?.key==="DK_DRAGONIC_BREATH";
  if(ctx?.sealedThanatos&&sealedPierce(ctx,kind,survivorRenewal[hit.src]?.key)){
    // WeaponOccult bypasses DEF but adds no ATK for transWeaponDEF.
    if(flatWeaponDef)return afterDefense(scaled)+(hasBaseAtk?0:mastery);
    const ratio=hasBaseAtk?damage/hit.survivorWeaponBaseAtk:1;
    return afterDefense(scaled+Math.floor(twEffectiveHardPhysicalDefense(defender.hardDef,penetration)*ratio/2))+(hasBaseAtk?0:mastery);
  }
  const ignoreDefense=hit.ignoreDefense===true||kind==="weapon"&&(renewalTargetIgnoresPhysicalDefense(ctx?.rightDefenseIgnore,monster)||survivorFusionWeaponHit(game,hit)||game.stats.ext?.songChaos&&!enemy.def?.boss&&!enemy.def?.t3);
  return afterDefense(renewalDefenseDamage(scaled,defender,kind,{ignoreDefense,penetration,flatWeaponDef})??scaled)+(hasBaseAtk?0:mastery);
}
function survivorSkinTemperMultiplier(stats,element,normal){
  const rank=stats.ext?.renewalSkinTemper??0;
  const type=String(element??(normal?"neutral":"")).toLowerCase();
  return type==="fire"?1-rank*.05:type==="neutral"?1-rank*.01:1;
}
function survivorBindBasicInterval(game,weapon){
  if(!weapon||weapon.survivorIntervalBound)return;
  // Report the same interval as the shared gate; the two timers run concurrently.
  weapon.finalCooldown=function(g){return survivorSharedAttackInterval(g);};
  const start=weapon.startCooldown;
  weapon.startCooldown=function(g){
    start.call(this,g);
    // Keep the personal timer aligned with the shared gate after a fractional frame.
    this.timer=Math.max(0,this.timer-(g.survivorBasicCarry??0)-1e-9);
  };
  weapon.survivorIntervalBound=true;
}
function survivorEffectiveRunAspd(game){
  const seconds=survivorSharedAttackInterval(game);
  return Number.isFinite(seconds)?Number((200-seconds*50).toFixed(2)):null;
}
const survivorRunAspdCap=50;
function survivorRunAspdRate(game){
  if(game.stats.ext?.overedBoost)return 0;
  const native=game.weapons.find(w=>w.id===game.basicAttack);
  // Cards and chest haste are fractions. Convert 5% haste to 1% ASPD rate.
  const haste=(native?.mod(game)?.cd??0)+(game.stats.haste??0);
  return Math.min(survivorRunAspdCap,Math.round(Math.max(0,haste)*20*1e8)/1e8);
}
function survivorSharedAttackInterval(game){
  if(game.stats.ext?.overedBoost)return renewalAspdInterval(190);
  let base=game.stats.ext?.renewalDerived?.equipmentAspd;
  if(!Number.isFinite(base)){
    const loadout=game.stats.ext?.renewalLoadout;
    const job=loadout?.upperJob??loadout?.job??game.classDef?.id;
    base=renewalBaseAspd(survivorAspdTable,job,"Fist",game.stats);
  }
  const seconds=renewalAspdInterval(base);
  return seconds===null?Infinity:seconds/(1+survivorRunAspdRate(game)/100)/runeActionSpeed(game);
}
function survivorAttachRecovery(game){
  game.survivorShowGuard=()=>{
    if(!game.fxRoom?.())return;
    const fx=survivorCombatMessage("guard",game.player,95);
    if(fx)game.addFx(fx);
  };
  game.survivorSlugLands=(enemy,rank)=>{
    const monster=survivorOriginalMonster(enemy),attacker=survivorAilmentStats(game,game.stats.ext?.renewalDerived);
    if(!monster||!attacker?.complete||capsulePerfectHit(game,ge))return true;
    const cells=Math.round(Math.max(Math.abs(game.player.x-enemy.x),Math.abs(game.player.y-enemy.y))/32);
    const hit=attacker.hit-(11-rank)*Math.max(0,cells-3);
    return renewalWeaponHitResult({hit},survivorMvpEffectiveDefender(game,enemy,monster),{roll:ge()});
  };
  game.survivorRankedSkillLands=(enemy,rank)=>{
    const attacker=survivorAilmentStats(game,game.stats.ext?.renewalDerived);
    const monster=survivorOriginalMonster(enemy);
    if(!Number.isFinite(attacker?.hit)||!monster)return true;
    const defender=survivorMvpEffectiveDefender(game,enemy,monster);
    const chance=renewalRankedSkillHitChance(attacker.hit,defender.flee,rank);
    if(chance===null||capsulePerfectHit(game,ge)||ge()<chance)return true;
    if(game.fxRoom?.())game.addFx(survivorCombatMessage("miss",enemy,50));
    return false;
  };
  game.survivorApplyStatus=(status,duration,rate=10000,source=null)=>{
    if(source?.def&&(source.def.boss==="mvp"||!["poison","bleeding","blind"].includes(status)))return false;
    if(game.runeAura&&["freeze","stone","frozen","petrify"].includes(status)&&runeAura(game,"淨"))return false;
    if(status==="silence"&&game.stats.ext?.songLoki)return false;
    return renewalApplyPlayerStatus(game,status,duration,rate,ge,Number.isFinite(source)?source:source?survivorOriginalMonster(source)?.Level:null);
  };
  game.survivorSupportChannel=survivorUsesSupportChannel;
  game.survivorCanAttack=weapon=>!survivorBerserkBlocks(game,weapon.id)&&(!game.survivorPermanentSkills?.has(weapon.id)||weapon.casting||doramSupportNeeded(game,weapon.id))&&(weapon.casting||!survivorAutoHealingIds.has(weapon.id)||survivorNeedsHealing(game))&&survivorBladeStopAllows(game,weapon.id)&&survivorSteelBodyAllows(game,weapon.id)&&!renewalPlayerStatusBlocks(game,weapon.id===game.basicAttack?"basic":"skill")&&renewalCanUseAttackChannel(game,weapon,id=>survivorAttackCard(id)||survivorAutomaticSupport(id));
  game.survivorStartCastArt=w=>survivorStartCastArt(game,w);
  game.survivorCastTargeted=aim=>{
    const enemy=aim?.kind==="enemy"?aim.e:null;
    if(enemy)enemy.survivorMvpCastTargetedAt=game.time;
  };
  game.survivorCommitAttack=weapon=>{
    if(weapon.id!==game.basicAttack&&!survivorAttackCard(weapon.id)&&!survivorAutomaticSupport(weapon.id))return;
    if(typeof survivorReportCast==="function")survivorReportCast(game,weapon.id);
    const key=weapon.id===game.basicAttack?"basic":weapon.id;
    if(game.loadout?.survivorCastRules?.[key]?.interval)(game.survivorLastCast??={})[key]=game.time;
    const delay=survivorSkillSharedDelay(game,weapon);
    if(typeof survivorInspectRecovery==="function")survivorInspectRecovery(game,weapon.id,delay);
    survivorFusionCost(game,weapon);
    if(survivorUsesSupportChannel(weapon.id)){
      game.survivorSupportSpan=Math.max(survivorSupportInterval,delay);
      game.survivorSupportReadyAt=game.time+game.survivorSupportSpan;
      return;
    }
    const interval=survivorActionInterval(game);
    const basic=weapon.id===game.basicAttack;
    if(renewalCommitAttackRecovery(game,interval,delay,basic,runeActionSpeed(game)))game.survivorRecoverySpan=Math.max(interval,delay);
  };
}
function survivorMvpWeaponPower(game,enemy){
  return (enemy.gospelAtk>game.time?0:1)*(enemy.survivorMvpPowerUntil>game.time?3:1)*(enemy.survivorCurseUntil>game.time?.75:1);
}
// Damage-specific size reductions share the size stage with general resistance.
function survivorPhysicalResists(game,rates){
  const n=game.stats.ext?.renewalLoadout?.cardSpecial?.bossPhysicalResist;
  if(!rates||(!n&&!rates.physicalResistClass&&!rates.physicalResistTargetElement&&!rates.physicalResistElement))return rates;
  const resistClass={...rates.resistClass},resistTargetElement={...rates.resistTargetElement};
  capsuleMerge(resistClass,rates.physicalResistClass);
  capsuleMerge(resistTargetElement,rates.physicalResistTargetElement);
  if(n)resistClass.boss=(resistClass.boss??0)+n;
  const resistElement={...rates.resistElement};
  capsuleMerge(resistElement,rates.physicalResistElement);
  return {...rates,resistClass,resistTargetElement,resistElement};
}
function survivorSizeResistance(rates,bonus){
  if(!bonus)return rates;
  const resistSize={...rates.resistSize};
  capsuleMerge(resistSize,bonus);
  return {...rates,resistSize};
}
function survivorIncomingPhysicalSplit(game,monster,original,raw,scaled,split){
    if(!split||!(raw>0)||!Number.isFinite(scaled)||scaled<0)return scaled;
    const baseRates=petResists(game,game.stats.ext?.renewalLoadout?.affinityRates);
    const rates=survivorSizeResistance(survivorPhysicalResists(game,baseRates),baseRates?.physicalResistSize);
    const rank=Math.min(5,survivorTenRank(game.stats.ext?.renewalDragonology));
    const group=(name,value)=>{
      if(typeof value!=="string"||!value)return 0;
      const key=value.replace(/_/g,"").toLowerCase(),row=rates?.["resist"+name]??{};
      return (row[key]??0)+(key==="all"?0:row.all??0);
  }
    const attackElement=split.element==null?"Neutral":renewalCanonicalElement(split.element);
    const resistance={
      resistRace:group("Race",monster.Race)+(monster.Race==="Dragon"?4*rank:0),
      resistSize:group("Size",monster.Size),resistClass:group("Class",monster.Class),
      resistAttackElement:group("Element",attackElement),resistTargetElement:group("TargetElement",monster.Element)};
    // Preserve fractional MVP scaling until the original defense stage when no
    // affinity modifier applies; only the TWRO resistance lane rounds early.
    if(Object.values(resistance).every(rate=>rate===0)){
      split.applied=true;
      return scaled*survivorIncomingArmorAffinity(game,split.element);
    }
    const rounded=Math.round(scaled);
    const frontAtk=Math.round(rounded*original.statusAtk/raw),rearAtk=rounded-frontAtk;
    const result=twMonsterPhysicalResistance({frontAtk,rearAtk,...resistance});
    if(!result)return scaled;
    split.applied=true;
    return result.total*survivorIncomingArmorAffinity(game,split.element);
  };
function survivorIncomingBaseDamage(game,enemy,nativeDamage,roll=ge,split=null){
  if(!enemy||game.endless||enemy.trap)return nativeDamage;
  const power=survivorMvpWeaponPower(game,enemy);
  if(!game.script?.survivorSourcePlan&&!game.stats.ext?.renewalDerived?.complete)return nativeDamage*power;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  if(!monster)return game.script?.survivorSourcePlan?0:nativeDamage*power;
  const original=survivorEffectiveMonsterStats(game,enemy,monster);
  const settle=(raw,scaled)=>survivorIncomingPhysicalSplit(game,monster,original,raw,scaled,split);
  if(game.script?.survivorSourcePlan){
    const raw=renewalMonsterAttackRoll(original,"weapon",enemy.survivorMvpMaximize?1-Number.EPSILON:roll());
    return raw===null?0:settle(raw,Math.max(1,Math.round(raw*game.mobDmg*(enemy.survivorGrowth??1)*power)));
  }
  if(survivorExpeditionMonster(game,enemy)?.Modes?.Mvp){
    nativeDamage=enemy.def.damage*game.mobDmg;
  }
  const sample=enemy.survivorMvpMaximize?1-Number.EPSILON:roll();
  const raw=renewalMonsterAttackRoll(original,"weapon",sample);
  const scaled=renewalScaledMonsterNormalAttack(original,enemy.def.damage,nativeDamage,sample)??nativeDamage;
  return Number.isFinite(enemy.def.damage)&&enemy.def.damage>0?settle(raw,scaled*power):scaled*power;
}
function survivorCardSpiritSpheres(game){
  return (game.survivorCardSpiritSpheres??[]).filter(until=>until>game.time);
}
function survivorCrystalized(enemy,time){
  return (enemy.survivorCrystalUntil??0)>time;
}
function survivorCrystalElementBonus(game,enemy,kind,element){
  return kind==="magic"&&element==="Wind"&&survivorCrystalized(enemy,game.time)?50:0;
}
function survivorSrophoProc(game,enemy,hit,damage,rng=ge){
  const loadout=game.stats.ext?.renewalLoadout;
  const count=loadout?.cardSpecial?.srophoCount??0;
  if(!count||damage<=0||hit.survivorRightLanded===false||hit.final||hit.survivorEquipmentProc||enemy.hp<=0||
     survivorEnemyStatusImmune(enemy)||survivorCrystalized(enemy,game.time))return false;
  const shortBasic=hit.src===game.weaponBasic&&hit.survivorCritical!==undefined&&!hit.part&&
    !survivorPhysicalRanged(hit.src);
  if(!shortBasic&&!hit.survivorShortWeapon)return false;
  if(rng()>=Math.min(1,.05*count))return false;
  // Pandas subtracts base VIT in tenths of a second. Monsters do not pay HP/SP.
  const vit=survivorOriginalMonster(enemy)?.Vit??0;
  enemy.survivorCrystalUntil=game.time+Math.max(.001,3-.1*vit);
  return true;
}
function survivorGreatestGeneralProc(game,hit,damage,rng=ge){
  const loadout=game.stats.ext?.renewalLoadout;
  if(!loadout?.cardSpecial?.greatestGeneral||damage<=0||hit.survivorRightLanded===false||game.player.dead||hit.src!==game.weaponBasic||
     hit.survivorCritical===undefined||hit.final||hit.part||hit.survivorEquipmentProc)return false;
  // BaseClass == Job_Acolyte includes Priest and Monk in the current roster.
  const rate=["acolyte","priest","monk"].includes(loadout.job)?20:2;
  if(rng()>=rate/1000)return false;
  const spheres=survivorCardSpiritSpheres(game);
  if(spheres.length>=5)spheres.shift();
  spheres.push(game.time+600);
  game.survivorCardSpiritSpheres=spheres;
  return true;
}
function survivorRegionalTick(game){
  if(game.stats.ext?.renewalLoadout?.regionalProcs?.includes(22076)&&game.hp>0){
    const tick=Math.floor(game.time/10);
    if(tick>(game.clogTick??0)){game.clogTick=tick;game.healPlayer(2)}
  }
  const r=game.stats.ext?.renewalLoadout?.cardSpecial?.cursedBook;
  if(!r||game.hp<=1)return;
  const tick=Math.floor(game.time/5);
  if(tick>0&&tick!==(game.bookTick??0)){game.bookTick=tick;game.hp=Math.max(1,game.hp-r)}
}
function survivorRegionalHit(game,hit,damage,random=ge){
  if(damage>0&&!hit.final&&!hit.survivorSecondary&&["magic","singleMagic"].includes(hit.survivorAttackKind)&&game.stats.ext?.renewalLoadout?.regionalProcs?.includes(550009)&&random()<.001)game.foxtailGuardUntil=game.time+5;
  if(!(damage>0)||hit.final||hit.survivorSecondary||hit.survivorRightLanded===false)return;
  if(hit.survivorAttackKind!=="weapon"&&!(hit.src===game.basicAttack&&!hit.part&&hit.survivorAttackKind==null))return;
  const ctx=game.stats.ext?.renewalLoadout;
  for(const id of ctx?.regionalProcs??[]){
    if(id===1587&&random()<.03)game.encyclopediaUntil=game.time+3;
    if(id===2389&&random()<.005)game.nagaUntil=game.time+10;
    if(id===13421&&random()<.005)game.ruberUntil=game.time+15;
  }
}
function survivorHunterFlyDrain(game,hit,damage,random=ge){
  const copies=game.stats.ext?.renewalLoadout?.cardSpecial?.[4115]??0;
  const rank=game.stats.ext?.renewalLoadout?.cardSpecial?.cursedBook;
  if((!copies&&rank===undefined)||!(damage>0)||game.hp<=0||hit.final||hit.survivorSecondary||hit.survivorRightLanded===false)return;
  if(hit.survivorAttackKind!=="weapon"&&!(hit.src===game.basicAttack&&!hit.part&&hit.survivorAttackKind==null))return;
  const book=rank!==undefined;
  if(random()<copies*.03+(book?.04:0))game.stealLife(Math.floor(damage*(15*copies+(book?4+Math.floor(rank/2):0))/100));
}
function survivorEquipmentAutocast(game,enemy,hit,damage,random=ge){
  if(damage<=0||hit.survivorRightLanded===false||enemy.hp<=0||enemy.dead||enemy.removed||game.player.dead||hit.survivorEquipmentProc||hit.survivorSecondary||hit.final)return;
  const ctx=game.stats.ext?.renewalLoadout;
  if(!ctx?.complete)return;
  const ids={SO_PSYCHIC_WAVE:"ro_so_psychic_wave",WM_VOICEOFSIREN:"ro_wm_voiceofsiren",CG_ARROWVULCAN:"ro_cg_arrowvulcan",MG_LIGHTNINGBOLT:"lightning",MG_THUNDERSTORM:"thunderstorm",WZ_HEAVENDRIVE:"heavens_drive",AS_SONICBLOW:"sonic_blow",PR_LEXAETERNA:"ro_pr_lexaeterna",PR_IMPOSITIO:"impositio",AL_HEAL:"heal",MG_COLDBOLT:"coldbolt",MG_FIREBOLT:"firebolt",SM_BASH:"bash",WZ_JUPITEL:"jupitel_thunder",SM_MAGNUM:"magnum",WZ_METEOR:"meteor_storm",MG_FIREBALL:"ro_mg_fireball",MG_FROSTDIVER:"frost_diver",WZ_STORMGUST:"storm_gust"};
  const rows=(game.runes&&liftBlocked(game,hit))||hit.part||hit.survivorCritical===undefined
    ?[]:renewalRollEquipmentAutocasts(ctx.equipmentSkills?.autocasts,new Set(Object.keys(ids)),random);
  if(!(game.runes&&liftBlocked(game,hit))&&!hit.part&&hit.survivorCritical!==undefined&&ctx.capsuleProcs?.electricEel&&random()<.05)
    rows.push({skill:"CG_ARROWVULCAN",level:ctx.capsuleProcs.electricEel});
  if(!(game.runes&&liftBlocked(game,hit))){
    rows.push(...capsuleAutocasts(ctx,hit,game.basicAttack,random));
    if(ctx.capsuleProcs?.celine===5&&game.capsuleUntil?.celine>game.time&&hit.survivorAttackKind==="magic")
      rows.push({skill:"AB_VITUPERATUM",level:1,celine:true});
    if(ctx.capsuleProcs?.jeweliant&&survivorCoatedMelee(game,hit)&&random()<.10)
      rows.push({skill:"SO_PSYCHIC_WAVE",level:1});
  }
  if(ctx.petEffects?.firebolt&&survivorCoatedMelee(game,hit)&&random()<.05)
    rows.push({skill:"MG_FIREBOLT",level:ctx.petEffects.firebolt});
  for(const row of rows){
    if(row.celine){survivorGearSpell(game,enemy,row.skill,row.level);continue}
    if(row.ltCape||row.flameAnima||row.skill.startsWith("WL_")||row.skill==="SO_DIAMONDDUST"||row.skill==="SO_EARTHGRAVE"){
      game.schedule(.01,()=>capsuleSpell(game,enemy,row.skill,random,true));
      continue;
    }
    const id=ids[row.skill],skill=survivorRenewal[id];
    if(!skill||row.level>skill.rank)continue;
    if(id==="ro_so_psychic_wave"||id==="ro_wm_voiceofsiren"||id==="ro_cg_arrowvulcan"){
      game.schedule(.01,()=>{
        if(game.player.dead||enemy.dead||enemy.removed||game.state==="over")return;
        const w={id,survivorCastRank:row.level,reach:()=>9*32,element:"neutral",mod:()=>({dmg:0,hit:{survivorEquipmentProc:true}})};
        survivorUpperCast(game,w,skill,{kind:"enemy",e:enemy});
      });
      continue;
    }
    if(id==="ro_pr_lexaeterna"){
      survivorRenewalSupport(game,{id,survivorCastRank:row.level,reach:()=>9*32},skill,{e:enemy});
      continue;
    }
    if(id==="heal"||id==="impositio"){
      game.schedule(.01,()=>{if(!game.player.dead&&game.state!=="over")survivorRenewalSupport(game,{id,survivorCastRank:row.level},skill,null)});
      continue;
    }
    const weapon={id,survivorEquipmentProcRank:row.level,element:ctx.attackElement?.toLowerCase()??"neutral",mod:()=>({dmg:0,hit:{survivorEquipmentProc:true}})};
    // Schedule outside the current damage stack; never enter the active cast gate.
    game.schedule(.01,()=>{if(!game.player.dead&&!enemy.dead&&!enemy.removed&&enemy.hp>0&&game.state!=="over")survivorRenewalAttack(game,weapon,skill,{e:enemy});});
  }
}
// The tooltip and combat both use the selected ten-element, four-level table.
function survivorElementGroups(id){
  const monster=survivorOriginalMonster({def:{id}});
  const weak=[],resist=[];
  if(monster)for(const key of Object.keys(_u)){
    const attack=renewalCanonicalElement(key);
    const rate=attack?renewalAttributeRate(survivorAttributeTable,attack,monster.Element,monster.ElementLevel):null;
    if(rate>100)weak.push(key);
    else if(rate!==null&&rate<100)resist.push(key);
  }
  return {weak,resist};
}
function survivorOriginalHitElement(game,enemy,hit){
  if(hit.final||hit.survivorFireExtra)return null;
  const ctx=game.stats.ext?.renewalLoadout;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  if(!monster)return null;
  const target=survivorEnemyElementOverride(game,enemy,monster)??monster;
  const kind=hit.survivorAttackKind??(hit.survivorCritical!==undefined?"weapon":null);
  const attack=hit.element!=null?renewalCanonicalElement(hit.element):kind==="weapon"?(ctx?.attackElement??"Neutral"):null;
  const rate=attack?survivorOutgoingRate(game,attack,target,enemy):null;
  const extra=survivorFourElementBonus(game,enemy,attack);
  return rate===null?null:rate+extra+capsuleWindBonus(game,attack)+survivorCrystalElementBonus(game,enemy,kind,attack);
}
function survivorFourElementBonus(game,enemy,attack){
  let extra=0;
  if(game.enemyInsignia&&attack&&fourWeak[fourEnemyCrest(game,enemy)?.slice(0,-1)]===attack.toLowerCase())extra+=50;
  if(attack==="Neutral"&&enemy.upperEffects?.RL_AM_BLAST?.until>game.time)extra+=10*enemy.upperEffects.RL_AM_BLAST.r;
  return extra;
}
function survivorIncomingArmorAffinity(game,element){
  const attackElement=element==null?"Neutral":renewalCanonicalElement(element);
  const defenseElement=game.stats.ext?.renewalArmorEndowElement??game.stats.ext?.renewalLoadout?.defenseElement;
  const defenseLevel=game.stats.ext?.renewalArmorEndowElement?(game.stats.ext?.renewalArmorEndowLevel??1):(game.stats.ext?.renewalLoadout?.defenseElementLevel??1);
  const rate=attackElement&&defenseElement?renewalAttributeRate(survivorAttributeTable,attackElement,defenseElement,defenseLevel):null;
  const extra=game.survivorCrest&&fourWeak[game.survivorCrest.slice(0,-1)]===attackElement?.toLowerCase()?50:0;
  return rate===null?1:Math.max(0,rate+extra)/100;
}
function survivorIncomingAffinity(game,enemy,element,physical=false,magic=false){
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  if(game.enemyInsignia&&physical&&(!element||element.toLowerCase()==="neutral")){
    const mark=fourEnemyCrest(game,enemy);
    if(mark?.endsWith("2"))element=mark.slice(0,-1);
  }
  const baseRates=petResists(game,game.stats.ext?.renewalLoadout?.affinityRates);
  const rates=survivorSizeResistance(physical?survivorPhysicalResists(game,baseRates):baseRates,physical?baseRates?.physicalResistSize:magic?baseRates?.magicResistSize:null);
  const rank=game.stats.ext?.renewalDragonology;
  if(!rates&&!rank)return survivorIncomingArmorAffinity(game,element);
  const attackElement=element==null?"Neutral":renewalCanonicalElement(element);
  const fromElement=monster?.Element?(rates?.resistTargetElement?.all??0)+(rates?.resistTargetElement?.[monster.Element.toLowerCase()]??0)+(magic&&!physical?(rates?.magicResistTargetElement?.[monster.Element.toLowerCase()]??0):0):0;
  return Math.max(0,1-fromElement/100)*survivorDragonAffinity(rates,monster,rank,{incoming:true,attackElement})*survivorIncomingArmorAffinity(game,element);
}
function survivorBongunIncomingWeaponMultiplier(game,enemy){
  const count=game.stats.ext?.renewalLoadout?.cardSpecial?.bongunCount??0;
  return count>0&&survivorOriginalMonster(enemy)?.Id===1026?1+count:1;
}
function survivorDefReduction(hard){
  return 1-(4000+hard)/(4000+10*hard);
}
function survivorPlayerDefense(game){
  const ext=game.stats.ext;
  return ext?.renewalDerived??renewalPlayerDerivedStats(ext?.renewalLoadout?.level??game.charExp?.level??1,game.stats);
}
function survivorIncomingWeaponDefense(game,enemy,damage){
  damage=traitResistanceDamage(damage,game.stats.ext?.renewalLoadout?.traits?.res);
  let derived=survivorAilmentStats(game,survivorPlayerDefense(game));
  if(game.runeAura&&derived)derived={...derived,hardDef:Math.floor(derived.hardDef*(1+.4*runeAura(game,"定")))};
  const rank=game.stats.ext?.renewalDivineProtection;
  const extra=rank?survivorAcolyteMonsterBonus(survivorOriginalMonster(enemy),rank,game.stats.ext.renewalLoadout?.level,true):0;
  // NPC level 10 Provoke removes soft DEF and grants no attack bonus.
  const softDef=game.mobProvokeUntil>game.time?0:derived.softDef+extra;
  const berserk=survivorAutoBerserkActive(game);
  return renewalDefenseDamage(damage,extra||berserk||game.mobProvokeUntil>game.time?{...derived,softDef:berserk?softDef-Math.trunc(.55*softDef):softDef}:derived,"weapon")??damage;
}
function survivorIncomingNormal(game,enemy){
  const derived=survivorAilmentStats(game,game.stats.ext?.renewalDerived);
  if(!derived?.complete||!enemy)return null;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  if(!monster)return null;
  const original=survivorEffectiveMonsterStats(game,enemy,monster);
  const attacker=enemy.survivorMvpQuickenUntil>game.time?{...original,hit:original.hit+60}:original;
  if(game.runeAura){
    if(runeAura(game,"雅")&&ge()<.15*runeAura(game,"雅"))return "miss";
    if(runeAura(game,"旗")&&Math.hypot(enemy.x-game.player.x,enemy.y-game.player.y)<=192)
      return renewalNormalAttackAvoidance({...attacker,hit:attacker.hit-40*runeAura(game,"旗")},derived,{luckyRoll:ge(),hitRoll:ge()});
  }
  return renewalNormalAttackAvoidance(attacker,derived,{luckyRoll:ge(),hitRoll:ge()});
}
function survivorExpeditionMonster(game,enemy){
  if(game.script?.survivorExpeditionVersion!==1)return null;
  return renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
}
function survivorApplyMonsterSpawnStats(game,enemy,saved){
  const original=survivorExpeditionMonster(game,enemy);
  if(!original)return;
  if(game.script?.survivorSourcePlan){
    const final=game.script.survivorSourcePlan.final;
    const isFinal=game.scriptSecs()>=600&&enemy.def.id===final.id;
    enemy.survivorGrowth=isFinal||original.Modes?.Mvp||enemy.def.boss==="mvp"?1:ordinaryMonsterGrowth(game.scriptSecs());
    const eliteScale=isFinal&&final.kind==="elite"?5:enemy.elite?5:1;
    enemy.maxHp=enemy.hp=Math.max(1,Math.round(original.Hp*game.mobHp*enemy.survivorGrowth*eliteScale));
    const raw=renewalMonsterAttackRoll(renewalEffectiveMonsterStats(original,game.time),"weapon",.5);
    if(raw!==null)enemy.damage=Math.max(1,Math.round(raw*game.mobDmg*enemy.survivorGrowth));
    if(original.WalkSpeed>0)enemy.survivorWalkSpeed=32000/original.WalkSpeed;
    if(game.script.survivorExpedition?.runeZone)runeSpawn(game,enemy,saved);
    return;
  }
  const scale=original.Modes?.Mvp ? game.mobHp : enemy.maxHp/Math.max(1,enemy.def.hp);
  enemy.maxHp=enemy.hp=Math.max(1,Math.round(original.Hp*scale));
  if(original.WalkSpeed>0)enemy.survivorWalkSpeed=32000/original.WalkSpeed;
}
function survivorMonsterExperience(game,enemy){
  if(game.script?.survivorRaid?.custom)return;
  const original=expMonster(enemy.def.id,survivorMonsterCatalog,survivorMonsterMapping);
  const multiplier=(enemy.elite?5:1)*survivorCelestialExp(game,enemy)*Math.max(0,1+(game.stats?.ext?.renewalLoadout?.petEffects?.exp??0)/100+(game.stats?.ext?.renewalLoadout?.raceUtility?.exp?.[original?.Race]??0)/100);
  // Only custom enemies outside the official expedition pools need native fallback.
  const base=original?.BaseExp??enemy.def.exp;
  const job=original?.JobExp??enemy.def.jobExp??base*NL;
  const {level,jobLevel}=game.charExp;
  game.charExp.kill(original?.Level??enemy.def.level,base*multiplier,job*multiplier,original?.MvpExp??0,expeditionExpRate*survivorRewardFactor(game),game.capsuleBuffs?.exp?2:1);
  if(level!==game.charExp.level||jobLevel!==game.charExp.jobLevel)game.recomputeStats?.();
}
function survivorOpenMapCardId(nativeId){
  const id=dg[nativeId];
  if(id===95092||id===95093)return 4091;
  if(nativeId==="tarou_bite"||nativeId==="tarou_plague"||nativeId==="tarou_burrow")return 4028;
  return id;
}
const survivorSpecialPrices=new Map(Object.values(survivorOriginalDropItems).filter(x=>x.category==="zeny").map(x=>[x.Id,x.npcSell]));
const survivorSpecialDrops=[
  [4154,"DemiHuman",529,300],[4154,"DemiHuman",530,100],[4177,"Plant",993,100],[4188,"Brute",990,100],
  [4195,"Fish",991,100],[4206,null,644,30],[4227,"Brute",517,200],[4227,"Brute",528,200],[4271,"Insect",992,100],
  [4376,null,513,200],[4389,null,12120,50],["scrap",null,7317,10],["scrap",null,7319,3],["scrap",null,7095,3]
];
function survivorDropMonsterLoot(game,enemy,monster,rng=ge){
  if(game.script?.survivorRaid?.custom)return;
  if(monster.BlackFlame){
    if(rng()<throneDrops.length/100)game.runLoot.push({id:throneDrops[Math.floor(rng()*throneDrops.length)],src:enemy.def.id,refine:0});
    return;
  }
  monster=survivorMapLootMonster(monster,game.script?.survivorExpedition?.sourceId);
  if(game.script?.survivorExpedition?.sourceId==="shadow_only"){
    const prize=shadowDrop(rng);
    if(prize)(game.raidDrops??=[]).push(prize);
    if(rng()<.001)(game.raidDrops??=[]).push(1001253);
  }
  tabletLoot(game,monster.Id,rng);
  const drops=rollRenewalDrops(monster,survivorOriginalDropItems,{rng,mvpReward:true,difficultyFactor:survivorRewardFactor(game),dropBonus:game.stats?.ext?.runDrop,artifactDrop:game.stats?.ext?.artifactDrop,capsuleFactor:capsuleDropFactor(game.capsuleBuffs)});
  if(drops.materials.length&&(monster.MinePlans||enemy.def.id.startsWith("raid_"))){
    for(const id of drops.materials)if(survivorRaidMaterials[id])(game.raidDrops??=[]).push(id);
  }
  drops.zeny+=renewalHuntingSpearDrop(monster,survivorOriginalDropItems,game.stats?.ext?.renewalLoadout?.equipmentIds,rng);
  const special=game.stats?.ext?.renewalLoadout?.cardSpecial;
  if(special){
    const extra=(id,item,rate)=>{
      if(special[id]&&rng()<special[id]*rate/10000)drops.zeny+=survivorOriginalDropItems[item].npcSell;
    };
    for(const [key,race,itemId,rate] of survivorSpecialDrops){
      if(!special[key]||race&&monster.Race!==race)continue;
      const item=survivorSpecialPrices.get(itemId);
      if(item>0&&rng()<special[key]*rate/10000)drops.zeny+=item;
    }
    if(monster.Race==="Brute")extra(4224,"Box_Of_Storm",100);
    if(monster.Race==="Angel")extra(4265,"Box_Of_Sunlight",100);
    if(monster.Race==="Plant"){
      extra(4262,"Gloomy_Box",100);
      extra(4232,"Red_Herb",300);
      extra(4232,"Yellow_Herb",200);
      extra(4232,"White_Herb",100);
    }
    if(special[4282]){
      let roll=rng()*survivorRecoveryGroup.reduce((n,[,weight])=>n+weight,0);
      for(const [name,weight] of survivorRecoveryGroup){
        if((roll-=weight)<0){drops.zeny+=survivorOriginalDropItems[name].npcSell;break;}
      }
    }
  }
  const mimicCount=game.stats?.ext?.renewalLoadout?.cardSpecial?.mimicCount??0;
  const box=survivorOriginalDropItems.Old_Blue_Box;
  // Original extra drop: 10/10000 per card. Existing junk conversion applies.
  if(mimicCount>0&&box?.category==="zeny"&&Number.isFinite(box.npcSell)&&rng()<Math.min(1,mimicCount*10/10000))drops.zeny+=box.npcSell;
  const marinCount=game.stats?.ext?.renewalLoadout?.cardSpecial?.marinCount??0;
  if(marinCount>0)for(const [name,rate] of [["Jellopy",2000],["Large_Jellopy",10]]){
    const item=survivorOriginalDropItems[name];
    if(item?.category==="zeny"&&Number.isFinite(item.npcSell)&&rng()<Math.min(1,marinCount*rate/10000))drops.zeny+=item.npcSell;
  }
  // Pandas bGetZenyNum keeps the highest chance and rolls the amount separately.
  if(game.stats?.ext?.renewalLoadout?.cardSpecial?.cramp&&rng()<.03)drops.zeny+=1+Math.floor(rng()*500);
  if(drops.zeny>0)game.dropPickup("zeny",enemy.x,enemy.y,drops.zeny);
  const sourceId=game.script?.survivorExpedition?.sourceId;
  if(survivorZenyMaps.has(sourceId)&&game.script.survivorExpeditionVersion===1&&!game.coop&&!game.replayMoves&&!game.serverDrops)
    survivorMapZenyFloor(game,sourceId,game.scriptSecs());
  for(const id of drops.equipment){
    if(Ae[id])game.dropPickup("loot",enemy.x,enemy.y+10,0,id,isSpecialDrop(id)?0:rollRenewalEquipmentQuality(rng),enemy.def.id);
  }
  for(const id of drops.cards){
    if(Zt[id])game.dropPickup("card",enemy.x-14,enemy.y+4,0,id,Gn);
  }
}
function survivorRangedThreat(enemy){
  const monster=survivorOriginalMonster(enemy);
  return monster ? monster.Ai!==6 && monster.AttackRange>3 : !!enemy.def?.ranged;
}
function survivorMonsterRange(enemy){
  // rAthena mob.hpp MONSTER_TYPE_06 has no CanAttack flag, even with a nonzero range.
  const monster=survivorOriginalMonster(enemy);
  const range=monster?.Ai===6?0:monster?.AttackRange;
  return range>0?enemy.def.radius+32*range:0;
}
function survivorMonsterSwing(game,enemy){
  if(enemy.runeKind!=null){runeEnemyAction(game,enemy);if(enemy.busyUntil>game.time)return}
  const ranged=survivorOriginalMonster(enemy)?.AttackRange>3;
  const hit=()=>game.hurtPlayer(enemy.damage,enemy,false,undefined,true,ranged);
  if(!survivorOriginalMonster(enemy)?.Modes?.Mvp)return hit();
  // Lock one spot per swing. The hit must still be legal at impact.
  const {x,y}=game.player;
  ke(game,enemy,{kind:"circle",x,y,r:32},500,()=>{
    const p=game.player;
    if(game.state==="over"||enemy.dead||enemy.removed||enemy.stopped(game.time)||
       game.hiddenUntil>game.time||enemy.blindUntil>game.time||
       Math.hypot(p.x-x,p.y-y)>32||
       Math.hypot(p.x-enemy.x,p.y-enemy.y)>survivorMonsterRange(enemy)||
       !survivorImpactClear(game,enemy.x,enemy.y,p.x,p.y))return;
    hit();
  });
}
function survivorMonsterInterval(game,enemy){
  const delay=survivorOriginalMonster(enemy)?.AttackDelay;
  const gloomy=enemy.upperEffects?.WM_GLOOMYDAY;
  return delay>0?delay/1000/(enemy.runeKind!=null?runePace(game,enemy):1)*(enemy.upperFreezingUntil>game.time?1.3:1)*(gloomy?.until>game.time?1+(15+5*gloomy.r)/100:1)*(enemy.gospelSlow>game.time?1.25:1)*(enemy.newPoison===12717?1.1:1)*(enemy.survivorMvpQuickenUntil>game.time?.3:enemy.mobAdrenaline>game.time?.7:1):Infinity;
}
function survivorMvpAttackInterval(game,enemy){
  const original=survivorExpeditionMonster(game,enemy);
  return original?.Modes?.Mvp?survivorMonsterInterval(game,enemy):null;
}
function survivorMonsterMoveSpeed(enemy,time,game){
  if(enemy.runeKind!=null)runeEnemyAction(game,enemy);
  if([6,10].includes(survivorOriginalMonster(enemy)?.Ai))return 0;
  const marsh=enemy.upperEffects?.WL_MARSHOFABYSS;
  const trap=enemy.upperEffects?.RL_B_TRAP;
  const delay=(1+.25*doramFieldRank(game,enemy,"SU_CN_POWDERING"))*(trap?.until>time?1+.25*trap.r:1)*(marsh?.until>time?1+marsh.r/10:1)*(enemy.upperFreezingUntil>time?1.3:1);
  return (enemy.runeKind!=null?runePace(game,enemy,true):1)*(enemy.survivorWalkSpeed??enemy.def.speed)/delay*(enemy.upperShaUntil>time?.5:1)*(enemy.gospelSlow>time?.75:1)*(enemy.newPoison===12717?.75:1)*(enemy.survivorCurseUntil>time?.25:1)/(enemy.survivorMvpNpcAgiUntil>time?.5:enemy.survivorMvpAgiUntil>time?.75:1);
}
// Recompute on a fresh per-run copy. Never write chest bonuses into equipped gear.
function survivorChestDamageRates(ext){
  const {renewalLoadout:ctx,chestMagic=0,chestMelee=0,chestRanged=0}=ext;
  if(!ctx||!(chestMagic||chestMelee||chestRanged))return;
  const rates=ctx.damageRates??{},affinity=ctx.affinityRates??{};
  const elements=affinity.magicAttackElement??{};
  ext.renewalLoadout={...ctx,
    damageRates:{...rates,meleeDamage:(rates.meleeDamage??0)+chestMelee,rangedDamage:(rates.rangedDamage??0)+chestRanged},
    affinityRates:{...affinity,magicAttackElement:{...elements,all:(elements.all??0)+chestMagic}}};
}
function survivorFixedAtk(stats,game){
  return (game?.nagaUntil>game?.time?20:0)+(game?.encyclopediaUntil>game?.time?200:0)+(stats.ext.renewalLoadout?.equipAtk??0)+(stats.ext.renewalConditional?.baseAtk??0);
}
// TW Renewal pre-target values. Never sample a random roll while rendering a panel.
function survivorPanelAttack(stats,game){
  const ext=stats.ext,ctx=ext?.renewalLoadout;
  if(!ctx||!ext.renewalDerived)return [];
  const weapon=inst=>inst&&renewalEquippedWeaponStats(survivorWeaponRecords.get(inst.itemId),inst);
  const main=weapon(ctx.mainWeapon),left=ctx.dualWield&&weapon(ctx.offhandWeapon);
  if(ctx.mainWeapon&&!main||ctx.dualWield&&!left)return [["ATK","資料不足"],["MATK","資料不足"]];
  const front=renewalBaseStats(ctx.level,stats,ctx.weaponType).statusAtk;
  const rear=w=>Math.round((w?.itemAtk??0)+(w?.refineAtk??0)+survivorFixedAtk(stats,game));
  const bounds=main?twWeaponMatk({base:main.itemMatk,level:main.weaponLevel,refineMatk:main.refineMatk,overrefine:main.overrefine,maximize:capsuleMaxMatk(game??{stats})}):{damage:0,hi:0,overmax:0};
  const magicFront=twStatusMatk(ctx.level,stats)+(ctx.traits?.matk??0);
  const magicGear=(ctx.otherMatk??0)+(ext.upperMatk??0)+(ext.impositio??0)+(ext.volcanoAtk??0);
  const matk=n=>twRate(Math.floor((magicFront+n)*(1+.05*(ext.magicPower??0)))+magicGear,1+(ctx.damageRates?.matkRate??0)/100);
  const rows=[["ATK",front+" + "+rear(main)],["MATK",magicFront+" + "+Math.round(magicGear+(main?.itemMatk??0)+(main?.refineMatk??0))],
    ["MATK 浮動範圍",bounds?matk(bounds.damage)+" ~ "+matk(bounds.hi+bounds.overmax):"資料不足"]];
  if(left)rows.push(["副手 ATK",front+" + "+rear(left)]);
  return rows;
}
function survivorRunPanelRows(stats,game){
  const ctx=stats.ext?.renewalLoadout,def=stats.ext?.renewalDerived;
  const rows=[];
  const pair=(front,rear)=>front+(rear<0?" − ":" + ")+Math.abs(Math.round(rear*100)/100);
  const attribute=(label,base,total)=>rows.push([label,Number.isFinite(base)&&Number.isFinite(total)?pair(base,total-base):"資料不足"]);
  for(const key of ["str","agi","vit","int","dex","luk"])attribute(key.toUpperCase(),ctx?.allocatedStats?.[key],stats[key]);
  for(const key of traitKeys)attribute(key,ctx?.allocatedTraits?.[key],ctx?.traitValues?.[key]);
  if(def){
    for(const key of ["Def","Mdef"]){
      const front=def["soft"+key];
      let rear=def["hard"+key];
      if(key==="Def"&&game?.runeAura)rear=Math.floor(rear*(1+.4*runeAura(game,"定")));
      if(Number.isFinite(front)&&Number.isFinite(rear))rows.push([key.toUpperCase(),pair(front,rear)]);
    }
  }
  return rows.concat(survivorStatusRows(stats,game));
}
function survivorStatusRows(stats,game=null){
  const data=stats.ext?.renewalDerived;
  const rows=[["MaxHP",Math.round(stats.maxHp)],...survivorPanelAttack(stats,game),["近戰 ATK",Math.round(stats.atk)],
    ["遠程 ATK",Math.round(stats.atkRanged)],["基礎魔攻",Math.round(stats.matk)]];
  const traits=stats.ext?.renewalLoadout?.traits;
  if(traits&&Object.values(traits).some(Boolean))rows.push(["P.ATK",traits.patk],["S.MATK",traits.smatk],["RES",traits.res],["MRES",traits.mres],["H.Plus",traits.hplus],["C.RATE",traits.crate]);
  if(game){
    for(const [label,value] of [["護甲減傷",Math.min(.4,stats.ext?.runArmor??0)],["裝備與卡片掉寶加成",(stats.ext?.dropPoints??0)/100],
      ["一般物品傷害",(stats.ext?.chestDamage??0)/100],["神器獨立增傷",stats.ext?.artifactDamage],
      ["寶箱全屬性魔法傷害",(stats.ext?.chestMagic??0)/100],["寶箱近戰物理傷害",(stats.ext?.chestMelee??0)/100],
      ["寶箱遠距離物理傷害",(stats.ext?.chestRanged??0)/100],
      ["一般物品暴擊傷害",(stats.ext?.chestCritical??0)/100],["一般物品掉寶",stats.ext?.runDrop],["神器掉寶",stats.ext?.artifactDrop],
      ["變動詠唱速度",stats.castHaste??0],...(game?.runeAura ? [["迅捷行動速度",runeActionSpeed(game)-1]] : []),["局內暴擊傷害",(stats.ext?.runCritical??0)/100],
      ["中毒傷害",stats.ext?.runPoison]])rows.push([label+"（%）",Math.round((value??0)*10000)/100]);
  }
  if(game?.runes||game?.runeAura)runeAuraRows(game,rows);
  if(game&&stats.ext?.upper?.aimCount)rows.push(["瞄準層數",nightAimCount(game)]);
  if(game?.basicAttack){
    const scale=survivorAreaScale(game,game.basicAttack);
    const kind=survivorSpreadKind(game,{src:game.basicAttack});
    rows.push(["普攻濺射（公尺）",kind?Math.round(100*survivorSpreadMeters(kind,true,scale))/100:0]);
  }
  const spheres=game?survivorCardSpiritSpheres(game).length:0;
  if(spheres)rows.push(["氣彈",spheres]);
  if(data){
    for(const [label,key] of [["素質 ATK","statusAtk"],["素質 MATK","statusMatk"],["HIT","hit"],["FLEE","flee"],
      ["裝備 DEF","hardDef"],["素質 DEF","softDef"],["裝備 MDEF","hardMdef"],["素質 MDEF","softMdef"]]){
      let value=data[key];
      if(game?.runeAura){
        if(key==="hit")value+=50*runeAura(game,"準");
        if(key==="flee"&&!stats.ext.overedBoost)value+=50*runeAura(game,"雅");
        if(key==="hardDef")value=Math.floor(value*(1+.4*runeAura(game,"定")));
      }
      rows.push([label,value]);
    }
    rows.push(["CRI",Math.round(survivorCriticalBase(stats)*100)/100],["完全迴避",data.perfectFleeTenths/10]);
    const aspd=game?survivorEffectiveRunAspd(game):data.equipmentAspd;
    if(Number.isFinite(aspd))rows.push(["ASPD",Math.round(aspd*100)/100]);
    if(game&&Number.isFinite(aspd))rows.push(["攻擊後延遲",Math.round(survivorSharedAttackInterval(game)*1000)/1000]);
  }
  return rows;
}
function survivorRefreshRenewalStats(stats){
  const context=stats.ext?.renewalLoadout;
  if(!context||!Number.isInteger(context.level)||context.level<1)return;
  const conditional={baseAtk:(stats.ext.runeAtk??0)+(stats.ext.pyroclastic??0)+(stats.ext.impositio??0)+(stats.ext.drumAtk??0)+(stats.ext.renewalLoudAtk??0)+(stats.ext.volcanoAtk??0)+2*(stats.ext.renewalWeaponResearch??0),hit:0};
  for(const id of context.equipmentIds??[]){const effects=renewalConditionalEquipmentBonuses(survivorOriginalEquipment[id],stats);conditional.baseAtk+=effects.baseAtk??0;conditional.hit+=effects.hit??0;for(const key of ["critical","flee"])if(effects[key])conditional[key]=(conditional[key]??0)+effects[key];}
  const whisper=context.cardSpecial?.giantWhisperCount??0;
  if(stats.str>=80)conditional.baseAtk+=20*whisper;
  stats.ext.renewalConditional=conditional;
  const effectiveBonuses={...context.bonuses,hit:(context.bonuses.hit??0)+conditional.hit,flee:(context.bonuses.flee??0)+(conditional.flee??0),critical:(context.bonuses.critical??0)+(conditional.critical??0)};
  for(const [key,n] of Object.entries({critical:stats.ext.cardCrit,aspdRate:stats.ext.cardAspd,def:stats.ext.cardDefense,perfectFlee:stats.ext.cardDodge,flee:stats.ext.cardFlee}))if(n)effectiveBonuses[key]=(effectiveBonuses[key]??0)+n;
  stats.ext.renewalDerived={...renewalApplyDefenseRates(renewalPlayerDerivedStats(context.level,stats,context.weaponType,effectiveBonuses),context.damageRates??{}),complete:context.complete};
  if(stats.ext.runeDef){stats.ext.renewalDerived.hardDef+=stats.ext.runeDef;stats.ext.renewalDerived.hardMdef+=stats.ext.runeDef;}
  stats.ext.renewalDerived.softDef+=(stats.ext.renewalSunComfort??0)+Math.floor(Math.floor((stats.vit??0)/2)*(stats.ext.renewalAngelus??0)/20);
  stats.ext.renewalDerived.flee+=stats.ext.renewalDodge??0;
  stats.ext.renewalDerived.hit+=(stats.ext.runHit??0)+(stats.ext.renewalBlessingHit??0);
  stats.ext.renewalDerived.flee+=stats.ext.runFlee??0;
  stats.ext.renewalDerived.flee+=(stats.ext.renewalMoonComfort??0)+(stats.ext.songFlee??0);
  stats.ext.renewalDerived.perfectFleeTenths+=stats.ext.songPerfectFlee??0;
  stats.ext.renewalDerived.hit+=(stats.ext.songHit??0)+(stats.ext.highHit??0);
  stats.ext.additionalCri=10*((conditional.critical??0)+(context.capsuleCri??0))+(stats.luk>=80?30*whisper:0)+(context.cardSpecial?.refineCri??0);
  if(context.weaponType==="Whip")stats.ext.additionalCri+=10*(stats.ext.renewalDanceLesson??0);
  if(context.weaponType==="Mace"||context.weaponType==="2hMace")stats.ext.additionalCri+=10*(stats.ext.renewalMaceCrit??0);
  // Earlier passives (Impositio, drums, Volcano, rune, Homunculus) already
  // changed native ATK. Upper buffs only change the conditional rear ATK.
  const nativeAtk=conditional.baseAtk;
  if(stats.ext.upper||stats.ext.sight||stats.ext.renewalIncreaseAgi||stats.ext.windWalk)survivorUpperDerived(stats,context);
  stats.ext.upperSkillAtk=conditional.baseAtk-nativeAtk+2*(stats.ext.renewalWeaponResearch??0);
  // Renewal battle.cpp 1c330583, GN_TRAINING_SWORD. The panel has the loadout
  // but no running passive cards. Keep mastery separate from weapon/equip ATK.
  const swordRank=context.upperRanks?.ro_gn_training_sword;
  if(swordRank&&!context.dualWield&&["1hSword","Dagger"].includes(context.weaponType)){
    stats.ext.renewalDerived.hit+=3*swordRank;
    stats.ext.renewalDerived.geneticSwordAtk=10*swordRank;
  }
  stats.ext.renewalDerived.flee+=stats.ext.highFlee??0;
  if(stats.ext.highDefense!==undefined){
    stats.ext.renewalDerived.hardDef=Math.floor(stats.ext.renewalDerived.hardDef*stats.ext.highDefense);
    stats.ext.renewalDerived.softDef=Math.floor(stats.ext.renewalDerived.softDef*stats.ext.highDefense);
  }
  stats.ext.renewalDerived.criticalTenths+=(stats.ext.songCritTenths??0)+(context.weaponType==="Whip"?10*(stats.ext.renewalDanceLesson??0):0)+(["Mace","2hMace"].includes(context.weaponType)?10*(stats.ext.renewalMaceCrit??0):0)+(stats.luk>=80?30*whisper:0);
  stats.ext.renewalDerived.hardDef+=stats.ext.songDef??0;
  if(stats.ext.renewalBerserk){
    const d=stats.ext.renewalDerived;
    d.flee-=Math.floor(d.flee/2);
    d.hardDef=d.softDef=d.hardMdef=d.softMdef=0;
  }
  const quicken=stats.ext.renewalTwohandQuicken??0;
  if(quicken){
    stats.ext.renewalDerived.hit+=2*quicken;
    stats.ext.renewalDerived.criticalTenths+=(2+quicken)*10;
  }
  stats.ext.renewalDerived.flee+=(stats.ext.renewalMonkFlee??0)+(stats.ext.renewalField?.id==="ro_sa_violentgale"?3*stats.ext.renewalField.rank:0);
  // Four-job server. Quicken buffs share one slot. Skill rates precede equipment.
  const ext=stats.ext, spear=ext.renewalSpearQuicken??0, rush=ext.renewalAdrenaline??0;
  const gun=["Revolver","Rifle","Gatling","Shotgun","Grenade"].includes(context.weaponType)?ext.renewalSingleAction??0:0;
  ext.renewalDerived.hit+=2*gun+(rush?5+3*rush:0);
  if(ext.renewalSnakeEye&&["Revolver","Rifle","Shotgun","Gatling","Grenade"].includes(context.weaponType))ext.renewalDerived.hit+=ext.renewalSnakeEye;
  ext.renewalDerived.flee+=2*spear;
  ext.renewalDerived.criticalTenths+=30*spear+(ext.renewalFury?75+25*ext.renewalFury:0);
  let fixed=quicken||rush?40:ext.renewalOnehandQuicken||spear?30:ext.renewalAdvancedAdrenaline?6:0;
  fixed=Math.max(fixed,ext.renewalBerserk?15:0,ext.survivorMadnessCancel?20:0);
  const skillRate=fixed+(ext.upper?.crest==="wind2"?10:0)+(context.aspdPotion?.rate??0)+(context.plagiarismSpeed??0)+(ext.songAspd??0)+5*(ext.upper?.wargDance??0)+(ext.renewalIncreaseAgi??0)+(ext.survivorGatlingFever??0)+stats.agi*(ext.upper?.gtChange??0)/60+Math.ceil(gun/2)+survivorMountedAspdRate(context.mounted,ext.renewalCavalierMastery)+survivorBookAspdRate(context,ext.renewalAdvancedBook)+(ext.sjSpeed??0)+(ext.renewalStarComfort??0)+(ext.renewalStarDevilRate??0)+(ext.renewalMusicLesson??0);
  const baseAspd=renewalBaseAspd(survivorAspdTable,context.upperJob??context.job,context.weaponType,stats,{shield:context.shield,offhand:context.offhand,skillRate,rune:ext.runeSpeed??0});
  if(ext.survivorIncreasing)ext.renewalDerived.hit+=20;
  if(stats.ext.survivorAdjustment){
    stats.ext.renewalDerived.hit-=30;
    stats.ext.renewalDerived.flee+=30;
  }
  const gatling=stats.ext.survivorGatlingFever??0;
  stats.ext.renewalDerived.flee-=5*gatling;
  stats.ext.renewalDerived.baseAspd=baseAspd;
  const gearAspd=renewalEquipmentAspdBonuses((context.equipmentIds??[]).map(id=>survivorOriginalEquipment[id]),stats);
  const defenderPenalty=stats.ext.survivorDefenderRank?25-5*stats.ext.survivorDefenderRank:0;
  const equipmentAspd=baseAspd===null?null:renewalEquipmentAspd(baseAspd,context.bonuses.aspdFlat+(ext.spiritAspd??0)+Math.ceil((ext.upper?.shadowSoul??0)/2)+(ext.upper?.heatBarrel??0)+gearAspd.aspdFlat+Math.floor((1+(ext.upper?.sincereFaith??0))/2),effectiveBonuses.aspdRate+gearAspd.aspdRate+(ext.upper?.druid?.[6530]??0)-defenderPenalty-(ext.renewalSteelBody?25:0));
  stats.ext.renewalDerived.equipmentAspd=equipmentAspd;
  stats.ext.renewalDerived.baseAttackInterval=equipmentAspd===null?null:renewalAspdInterval(equipmentAspd);
  if(ext.homunculusS)survivorHomunculusDerived(ext);
}
"""
    # Render the floor deadline in the normal timer without enabling the expedition time limit.
    source = replace_once(source, 'if(l!==s.sec){s.sec=l;', 'if(e.towerRun?.intermission==null&&l!==s.sec){s.sec=l;')
    source = replace_once(source, 'r=!i&&e.mvpTimed,l=i?', 'r=!i&&(e.mvpTimed||!!e.towerRun),l=i?')
    source = replace_once(source, 'Math.max(0,Math.ceil(e.mvpUntil-e.time))',
                          'Math.max(e.script?.survivorRaid?.custom?-Infinity:0,Math.ceil((e.towerRun?.deadline??e.mvpUntil)-e.time))')
    source = replace_once(source, 'Te("timer").textContent=`',
                          'Te("timer").textContent=(r&&l>0&&e.script?.survivorRaid?.custom?"+":"")+`')
    source = replace_once(source, 'Te("timer").title=i?', 'Te("timer").title=e.script?.survivorRaid?.custom?"每隻 MVP 10 分鐘，逾時預告縮短、範圍擴大":i?')
    source = replace_once(source, 'this.script=coffeeSpawnScript(i),',
                          'this.script=n?.survivorCompactArena?survivorCompactScene():coffeeSpawnScript(i),n?.survivorExpeditionVersion===1&&(this.script=survivorAdaptExpedition(this.script,i,n.survivorExpedition)),')
    source = replace_once(source, '!this.script.story&&i!=="endless"&&this.script.waves.length>1',
                          '!this.script.story&&!this.script.survivorExpedition&&i!=="endless"&&this.script.waves.length>1')
    source = replace_once(source, 't=Sn(t,!n);if(e?.difficulty)',
                          'const retrySeconds=survivorRetrySeconds.get(t),retryTotals=survivorRetryTotals.get(t),survivorExpedition=e?e.survivorExpedition:survivorNewExpedition(s,t?.survivorExpedition);if(survivorExpedition?.customRaid&&(n||i||survivorExpedition.runeZone&&!(a.level>=285)||!await customAuthorize(a.id))){await os(a.id);customDenied();return}t=Sn(t,!n);delete t.survivorExpedition;if(e?.difficulty)')
    source = replace_once(source, 'B&&(Ws(),Zi(B,void 0,o,e))',
                          'if(B){const expedition=survivorReadExpeditionOptions();Ws(),Zi(B,void 0,{...o,survivorExpedition:expedition},e)}')
    source = replace_once(source, '}}]);for(const B of document.querySelectorAll("#npc-text .diff [data-speed]"))',
                          '}}]);if(!t)survivorAddExpeditionOptions(e,a.id);for(const B of document.querySelectorAll("#npc-text .diff [data-speed]"))')
    source = replace_once(source, 'if(this.closeAt>=0)return;const n=this.script.waves',
                          'if(this.closeAt>=0||this.script.survivorRaid?.bossOnly||this.script.survivorExpeditionVersion===1&&this.scriptSecs()>=this.script.runLength)return;const n=this.script.waves')
    source = replace_once(source, ':this.time>=this.timeUp&&this.meteorRain(e)}}updateFxList',
                          ':this.time>=this.timeUp&&!this.script.survivorRaid?.custom&&(!this.script.survivorExpeditionVersion||this.nextBoss>=this.script.bosses.length)&&this.meteorRain(e)}}updateFxList')
    source = replace_once(source, "function yg(a){", "function yg(a,meal,customSkills=false){if(a.equipped?.shield&&Vo(Y5(a,'weapon'))){a={...a,equipped:{...a.equipped}};delete a.equipped.shield;}")
    source = replace_once(source, 'applyStats:v=>o.forEach(x=>x(v)),mods:e',
                          'applyStats:(v,exp)=>{const context=survivorRenewalLoadout(exp?.jobId===(a.upperJob??progressionJob(a))?{...a,level:exp.level??a.level,jobLevel:exp.jobLevel??a.jobLevel}:a,meal);const hp=renewalJobBaseHp(context.level,survivorHpGrowth[context.growthJob]);if(hp!==null){v.maxHp=context.baseHp=hp*context.hpRate+context.capsuleHp;}for(const {id} of da)v[id]+=context.jobBonus[id]??0;o.forEach(x=>x(v));v.ext.renewalLoadout=context;survivorRefreshRenewalStats(v)},mods:e')
    source = replace_once(source, 'c.applyStats(t),Q0(t)', 'c.applyStats(t,this.charExp),Q0(t)')
    source = replace_once(source, 'n.applyStats(e),Q0(e)', 'n.applyStats(e,this.charExp),Q0(e)')
    source = replace_once(source, 'Nm(t,i,o.id),this.secondJob=i>=2;', 'survivorRefreshRenewalStats(t),Nm(t,i,o.id),this.secondJob=i>=2;')
    source = replace_once(source, 'const p=this.spawnEnemy(h.id,this.mobHp,!1,g)',
                          'const p=this.spawnEnemy(h.id,this.mobHp,!1,survivorFinalSpot(this,h.id,g)??g,!1,true)')
    source = replace_once(source, 'p&&b&&(p.maxHp=p.hp=', 'p&&b&&!survivorExpeditionMonster(this,p)?.Modes?.Mvp&&(p.maxHp=p.hp=')
    source = replace_once(source, 'spawnEnemy(e,t,s=!0,n,o=!1){', 'spawnEnemy(e,t,s=!0,n,o=!1,finalSpawn=false){')
    source = replace_once(source, 'var m,f;const i=Xe[e];if(i.sprout', 'var m,f;const i=finalSpawn?survivorFinalDef(this,e):survivorWaveDef(this,e);if(i.sprout')
    source = replace_once(source, 'const u=new um(i,l.x,l.y,t,c);', 'const u=new um(i,l.x,l.y,t,c||!!i.survivorEliteFinal);')
    source = replace_once(source, 'for(const i of e.bosses){const r=Xe[i.id];', 'for(const i of e.bosses){const r=survivorFinalDef(this,i.id);')
    source = replace_once(source, 'const l=new um(r,i.x,i.y,1,!1);', 'const l=new um(r,i.x,i.y,1,!!r.survivorEliteFinal);')
    source = replace_once(source, 'this.spawnEnemy(h[Math.floor(ge()*h.length)],o)', 'this.spawnEnemy(survivorChooseWaveMonster(this,h),o)')
    source = source.replace('this.spawnEnemy(e[Math.floor(ge()*e.length)],t,!1,{x:', 'this.spawnEnemy(survivorChooseWaveMonster(this,e),t,!1,{x:')
    # Source-map combat uses its explicit Renewal and Survivor modifiers rather than legacy boss tuning.
    # Scale ordinary HP at the spawn boundary and use the Renewal MVP baseline.
    source = replace_once(source, 'i&&(o.maxHp=o.hp=Math.max(1,Math.round(o.maxHp*i/n.hp)))',
                          'i&&!survivorExpeditionMonster(this,o)?.Modes?.Mvp&&(o.maxHp=o.hp=Math.max(1,Math.round(o.maxHp*i/n.hp)))')
    source = replace_once(source, 'i.boss&&this.bossBrains.set(u,this.bossBrain(u)),this.enemies.push(u)',
                          'survivorApplyMonsterSpawnStats(this,u),i.boss&&this.bossBrains.set(u,this.bossBrain(u)),this.enemies.push(u)')
    source = replace_once(source, 'lineClear(e,t,s,n){', 'impactClear(x,y,tx,ty){return soloGridClear(this,ta,x,y,tx,ty)}lineClear(e,t,s,n){')
    # Path smoothing must use the same exact corner test as smart combat.
    source = replace_once(source, 'if(this.lineClear(e,t,s,n))return[{x:s,y:n}]', 'if(this.impactClear(e,t,s,n))return[{x:s,y:n}]')
    source = replace_once(source, '!this.lineClear(b.x,b.y,g[x].x,g[x].y)', '!this.impactClear(b.x,b.y,g[x].x,g[x].y)')
    # Keep the raw spatial query for monster AI and navigation. Screen attack
    # candidates before ranking, then recheck delayed impacts against the map.
    source = replace_once(source, 'enemiesInRadius(e,t,s){const n=[]',
        'survivorCanHit(e){return !this.walk||!["smart","hunt"].includes(survivorUi?.preferences?.mode)||!survivorNormalRun(this)||survivorImpactClear(this,this.player.x,this.player.y,e.x,e.y)}enemiesInRadius(e,t,s,raw=false){const n=[]')
    for old, new in [
        ('<f*f&&n.push(m)}}return n}enemiesOnSegment', '<f*f&&(raw||this.survivorCanHit(m))&&n.push(m)}}return n}enemiesOnSegment'),
        ('x*x+k*k<M*M&&c.push(b)', 'x*x+k*k<M*M&&this.survivorCanHit(b)&&c.push(b)'),
        ('r<n&&o.push([r,i])','r<n&&this.survivorCanHit(i)&&o.push([r,i])'),
        ('h>=o&&this.inView(u.x,u.y)&&i.push([h,u])','h>=o&&this.inView(u.x,u.y)&&this.survivorCanHit(u)&&i.push([h,u])'),
    ]:
        source = replace_once(source, old, new)
    for arg in ('o','l','u'):
        target = f'this.enemies.filter({arg}=>!{arg}.dead&&{arg}.hiddenUntil<=this.time&&this.inView({arg}.x,{arg}.y))'
        source = replace_once(source, target, target[:-1]+f'&&this.survivorCanHit({arg}))')
    source = replace_once(source, 'if(!l&&this.walk&&!this.walk.reachable(t,s)){', 'if(e==="chest"&&this.walk){[t,s]=soloChestPoint(this,t,s)}else if(!l&&this.walk&&!this.walk.reachable(t,s)){')
    source = replace_once(source, 'onSkillCast(e){var s;', 'onSkillCast(e){var s;if(["heal","potion_pitcher","sanctuary"].includes(e.id)&&this.stats.ext?.renewalLoadout?.regionalProcs?.includes(2743)&&ge()<.10)this.angelicUntil=this.time+3;')
    source = replace_once(source, 'r.upgradeSummary(a.skillMod(e,!1))', 'survivorUpgradeSummary(a,r,a.skillMod(e,!1))')
    source = replace_once(source, 'so.itemText(o,s,n).split(" · ")', 'survivorChestText(a,o,s,n)')
    # Custom clears have no ground drops. Do not ask players to wait for pickup.
    source = replace_once(source, 'this.closeAt=this.lootUntil=this.time+ny,H.music(this.script.bgm),this.events.onAnnounce(',
                          'this.closeAt=this.lootUntil=this.time+(this.script.survivorRaid?.custom?0:ny),H.music(this.script.bgm),this.script.survivorRaid?.custom||this.events.onAnnounce(')
    source = replace_once(source, 'Te("kills").textContent=`☠ ${e.kills}`',
                          'Te("kills").textContent=e.script?.survivorExpedition?.runeZone==="runeField"?`擊倒 ${e.kills} · 砂 +${Math.floor(Math.max(0,e.kills-e.mvpsKilled.length)/20)}`:e.script?.survivorRaid?.custom?`MVP ${e.mvpsKilled.length}/${e.script.survivorRaid.bosses.length}`:`☠ ${e.kills}`')
    source = replace_once(source, 'gainExp(e){this.exp+=', 'gainExp(e){if(this.script.survivorRaid?.bossOnly)return;this.exp+=')
    source = replace_once(source, 'tryOpenChest(e){', 'tryOpenChest(e){if(this.script.survivorRaid?.bossOnly){e.dead=true;return}')
    source = replace_once(source, 'get noSummons(){return this.isStory', 'get noSummons(){return this.script.survivorRaid?.bossOnly||this.isStory')
    # Ordinary upgrade chests use the same rate in live and local reward simulation.
    source = replace_once(source, 'f7=.0025,g7=', 'f7=.01,g7=')
    # Recheck an open hand after settings change. A banked chest with no
    # remaining choices should refund its prepaid Zeny like an empty live chest.
    source = replace_once(source,'chooseChest(e){if(e||(this.zeny+=this.openingCost)',
                          'chooseChest(e){if(e&&survivorCardRun(this)&&survivorChestBans(this).has(e.item))e=null;if(e||(this.zeny+=this.openingCost)')
    source = replace_once(source,'this.bankedChests.shift(),t=this.rollChest();if(!t.length){this.gainExp(30);',
                          'this.bankedChests.shift(),t=this.rollChest();if(!t.length){this.zeny+=e;this.chestsOpened=Math.max(0,this.chestsOpened-1);this.gainExp(30);')
    # Keep chests, meat and gems on the run's normal reward path.
    source = replace_once(source, 'const c=i*(this.coop&&!e.elite&&!e.def.boss?',
                          'const renewalLoot=survivorExpeditionMonster(this,e);const c=i*(this.coop&&!e.elite&&!e.def.boss?')
    source = replace_once(source, 'const o=dg[e.def.id],i=Dr(this.difficulty)', 'const o=this.script?.survivorExpeditionVersion===1?survivorOpenMapCardId(e.def.id):dg[e.def.id],i=Dr(this.difficulty)')
    source = replace_once(source, '),u=l||e.def.boss&&this.difficulty.easy===1?0:', '),u=l||renewalLoot||e.def.boss&&this.difficulty.easy===1?0:')
    source = replace_once(source, 'const m=e.def.boss==="mvp"?Fr:e.def.boss==="mini"?iy:0,f=!!e.def.boss;for(const k of l?[]:qi[e.def.id]??[])',
                          'const f=!!e.def.boss;if(this.script?.survivorRaid?.custom)runeKillZeny(this,e);if(this.runes)runeKill(this,e,e.runeDirectKill===true);if(this.runeAura&&!e.def.boss&&runeAura(this,"魂"))this.runeAura.souls=Math.min(20,this.runeAura.souls+1);if(renewalLoot&&!l&&!this.script?.survivorRaid?.custom){survivorRecordDrop(this,e.def.id);survivorDropMonsterLoot(this,e,renewalLoot)}for(const k of l||renewalLoot?[]:qi[e.def.id]??[])')
    source = replace_once(source, 'this.dropPickup("zeny",e.x+20,e.y-10,Math.round(e.def.exp*.6)*this.partyZeny(e))',
                          '(!renewalLoot&&this.dropPickup("zeny",e.x+20,e.y-10,Math.round(e.def.exp*.6)*this.partyZeny(e)))')
    source = replace_once(source, 'this.dropPickup("zeny",e.x+16,e.y-8,(15+e.def.exp*3)*this.partyZeny(e))):(ge()<.22&&',
                          '(!renewalLoot&&this.dropPickup("zeny",e.x+16,e.y-8,(15+e.def.exp*3)*this.partyZeny(e)))):(!renewalLoot&&ge()<.22&&')
    # Both allocation and character inspection use the live Renewal stat projection.
    start = source.index("function zA(a){")
    end = source.index("function a$(a){", start)
    source = source[:start] + '''function zA(stats){
      const rows=survivorStatusRows(stats);
      rows.splice(1,0,["自然回復",`${Qe(stats.regen,2)} HP/s`]);
      rows.push(["素質變動詠唱縮減",`${Qe((1-renewalVariableCastFactor(stats))*100,1)}%`]);
      return rows.map(([label,value])=>[label,String(value)]);
    }''' + source[end:]
    source = replace_once(source, 'title="${ot(Ge)}"><b class="prim-name">',
                          'title="${ot(survivorPrimaryStatHelp[de]??Ge)}"><b class="prim-name">')
    source += '''
const survivorPrimaryStatHelp={
  str:"力量影響近戰素質 ATK，也提供部分遠程素質 ATK。",
  agi:"敏捷影響 ASPD、FLEE 與素質 DEF。",
  vit:"體質影響最大 HP、自然 HP 回復、素質 DEF 與素質 MDEF。",
  int:"智力影響素質 MATK、素質 MDEF 與變動詠唱。",
  dex:"靈巧影響遠程素質 ATK、HIT、ASPD 與變動詠唱，也提供部分近戰素質 ATK。",
  luk:"幸運影響 CRI、完全迴避、HIT、FLEE、素質 ATK 與素質 MATK。"
};
'''
    # Use the same Renewal values in the character panel and the live run.
    source = replace_once(source, 'const ae=zA(P),pe=', 'survivorDetailPanel(Se("cp-derived").closest?.(".status-layout"),P);const ae=zA(P),pe=')
    source = replace_once(source, 'Ms("ins-derived").innerHTML=zA(k)', 'survivorDetailPanel(Ms("ins-derived").closest?.(".ins-stats"),k),Ms("ins-derived").innerHTML=zA(k)')
    source = replace_once(source, 'this.body.innerHTML=`<div class="rs-grid">${n}</div>`', 'this.body.innerHTML=`<div class="rs-grid">${n}</div>`;survivorDetailPanel(this.body.firstElementChild,t)')
    start = source.index('const le=L(),Ge=T1(t),Pe=le.pierceChance+_E(Ge),Je=')
    end = source.index('const $t=bb(t);Se("cp-stats")', start)
    source = source[:start] + 'const traitStatus=L();survivorTraitPanel(t,values=>{t.traits=values;n();Ja()},traitStatus.ext.renewalLoadout);const Je=survivorStatusRows(traitStatus);' + source[end:]
    source = replace_once(source, 'for(const[h,m,f]of HL){const g=h==="Perforación",y=m(e)+(g?r:0),p=m(t)+(g?r:0);Math.abs(y)<1e-6&&Math.abs(p)<1e-6&&!(g&&l)||(c(h,y,p,f),g&&this.basicPierce(e,r,c))}',
                          'const total=new Map(survivorStatusRows(t,this.game)),before=new Map(survivorStatusRows(e));for(const[label,value]of total){const base=before.get(label)??0;if(typeof value==="string"){const b=(o&1?" o":"")+(o&2?" p":"");const sum=x=>{const [a,op,z]=String(x).split(" ");return op==="+"?+a+ +z:op==="−"?a-z:NaN},delta=Math.round((sum(value)-sum(base))*100)/100;n+=`<span class="rs-k${b}">${d(label)}</span><span class="rs-base${b}" style="white-space:normal">${d(String(base))}</span><span class="rs-gain${b}">${delta?(delta>0?"+":"")+delta:"—"}</span><span class="rs-total${b}" style="white-space:normal">${d(value)}</span>`;o++;continue}if(Number.isFinite(base)&&Number.isFinite(value))c(label,base,value,Number.isInteger(base)&&Number.isInteger(value)?"int":"dec")}')
    source = replace_once(source,'e.target.closest("#run-stats-btn")','e.target.closest("#run-stats-btn,.hud-portrait")')
    for method in ("addEventListener","removeEventListener"):
        binding='document.getElementById("runitems").'+method+'("click",this.onClick)'
        source=replace_once(source,binding,binding+',document.getElementById("hud-portrait").parentElement.'+method+'("click",this.onClick)')
    source = replace_once(source,'const total=new Map(survivorStatusRows(t,this.game)),before=new Map(survivorStatusRows(e));',
      'const total=new Map(survivorRunPanelRows(t,this.game)),before=new Map(survivorRunPanelRows(e));')
    # Apply after additive chest and skill damage so the artifact retains its value.
    source = replace_once(source, 'damageMultiplier(){let e=this.stats.damageMult*',
                          'damageMultiplier(){let e=(1+(this.stats.ext?.artifactDamage??0))*this.stats.damageMult*')
    source = replace_section(source, ',(l.doubleChance+c.double)>0', ';const D=a.runItems.skillDeity()', '')
    source = replace_once(source, 'proj:"b_double"', 'proj:"b_cast"')
    source = replace_once(source, '{id:"double",group:"pace",name:"Doble casteo",per:a=>d("+{v} de probabilidad de doble casteo",{v:hs(.02*a)}),apply:(a,e)=>a.doubleChance+=.02*e},', '')
    source = replace_once(source, 'Nm(t,i,o.id),this.secondJob=i>=2;', 'Nm(t,i,o.id),t.ext.runArmor=Math.min(.4,t.ext.runArmor??0),this.secondJob=i>=2;')
    source = replace_once(source, 'return Nm(e,s.rank??1,s.id),e.damageReduction', 'return Nm(e,s.rank??1,s.id),e.ext.runArmor=Math.min(.4,e.ext.runArmor??0),e.damageReduction')
    source = replace_once(source, 'y=Math.min(Math.max(.75,g),this.stats.damageReduction+',
                          'armor=Math.min(.4,this.stats.ext?.runArmor??0),y=1-(1-armor)*(1-Math.min(Math.max(.75,g),this.stats.damageReduction+')
    source = replace_once(source, 'this.buffValue("soulWard")+g);return s?', 'this.buffValue("soulWard")+g));return s?')
    source = replace_once(source, 'this.dotSeen||i(Cr.dot),t||i(Cr.cast)', 'this.dotSeen||i(Cr.dot),t||survivorConfiguredVariableCast(this)||i(Cr.cast)')
    source = replace_once(source, 'c.has("cast")&&(t=!0)', 'survivorVariableCastEligible(this,c)&&(t=!0)')
    # Card descriptions come from the audited asset catalog, including socket previews.
    source += """
function survivorCardLines(id){
  const lines=survivorOriginalCards[id]?re.manifest?.cards?.[id]?.description:["舊版活動卡片，無對應的 RO 效果。"];
  return (lines?.length?lines:["目前沒有可顯示的卡片效果"]).map(line=>({text:()=>Tc(line)}));
}
"""
    for before, after in [
        ('R7(t.bonuses)', 'R7(survivorCardLines(a))'),
        ('g(de.bonuses)', 'g(survivorCardLines(oe))'),
        ('wn(n.bonuses)', 'wn(survivorCardLines(s))'),
        ('wn(Zt[Ce].bonuses)', 'wn(survivorCardLines(Ce))'),
        ('wn(Zt[o].bonuses)', 'wn(survivorCardLines(o))'),
        ('((X=Zt[P])==null?void 0:X.bonuses)??[]','survivorCardLines(P)'),
        ('of((n=Zt[o])==null?void 0:n.bonuses)??[]','of survivorCardLines(o)'),
        ('((G=Zt[s.id])==null?void 0:G.bonuses)??[]','survivorCardLines(s.id)'),
    ]:
        source = replace_once(source,before,after)
    # Each hit has its own cap, independent of other hits within the same second.
    source = replace_once(source,'stealLife(e){this.time>=this.lifestealReset&&(this.lifestealReset=this.time+1,this.lifestealLeft=this.stats.maxHp*b7);const t=Math.min(this.lifestealLeft,e);this.lifestealLeft-=t,this.trickleHeal(t)}',
                          'stealLife(e){if(e>0)this.trickleHeal(Math.min(e,this.stats.maxHp*.05))}')
    source = replace_once(source,'Z8={high:10,mid:4,low:0}', 'Z8={high:10,mid:4,low:2}')
    # Score only the same original card effects applied by the character stat path.
    source = replace_once(source, 'function Wl(a,e){const t=typeof a=="number"?Zt[a]:a;return t?Wu(t.bonuses.reduce((s,n)=>s+gg(n,e),0)):0}',
                          'function Wl(a,e){const id=typeof a==="number"||typeof a==="string"?a:a?.id;if(id==null)return 0;return Wu(X_({apply:stats=>survivorApplyOriginalCard(stats,id)},e))}')
    source = replace_section(source, "function Ha(a){return a>=1e6?", "class gR{",
                             "const survivorMessageTracks="+(ROOT/"client/assets/cosmetics/message-tracks.json").read_text(encoding="utf8")+";\n"+
                             (ROOT/"scripts/survivor-cosmetics.js").read_text(encoding="utf8")+"\n"+
                             (ROOT/"scripts/survivor-damage-display.js").read_text(encoding="utf8")+"\nfunction Ha(a){return survivorCompactDamage(a,true)}")
    source = replace_once(source, 'this.placeOverlay(),', 'this.placeOverlay(),survivorPresentationFrame(this),survivorRenderSteps(this),survivorRenderSkillCues(this),')
    # Observe settled combat values. Visual budgets never gate a warning or a simulation tick.
    source = replace_once(source, 'logDamage(e,t,s,n,o=s){const i=s;if(i<=0)return;', 'logDamage(e,t,s,n,o=s){const i=s;if(i<=0)return;if(typeof survivorReportHit==="function")survivorReportHit(this,e,s,arguments[5]===true);if(typeof survivorImpactAudio==="function")survivorImpactAudio(this,e,arguments[5]===true);')
    source = replace_once(source, 'fC(this.game),this.hover&&this.showTip()', 'fC(this.game),survivorReportPanel(this.game,this.panel),this.hover&&this.showTip()')
    source = replace_once(source, '</b>`),Te("btn-restart").onclick', '</b>`),survivorReportPanel(a,Te("go-stats"),true),Te("btn-restart").onclick')
    source = replace_once(source, 'this.runCards.push(e.ref),s)break', 'this.runCards.push(e.ref),survivorSoundCue("drop"),s)break')
    source = replace_once(source, 'destroy(){try{xy(this)}catch{}const e=[', 'destroy(){try{xy(this)}catch{}const e=[()=>survivorEndPresentation(this),()=>survivorInspectClose(this),')
    source = replace_once(source, 'Z8[Be.fxQuality]', 'Z8[survivorVisualQuality(this)]')
    source = replace_once(source, 'e7[Be.fxQuality]', 'e7[survivorVisualQuality(this)]')
    source = replace_once(source, 'addNumber(e,t,s,n,o,i=1.6,r=!1){if(this.numbers.length',
                          'addNumber(e,t,s,n,o,i=1.6,r=!1){if(survivorQuietVisual()||this.numbers.length')
    source = replace_once(source, 'm=ce||W||coffeeTraining?Be.fpsCap?Be.fpsLimit:0:M3()?10:30',
                          'm=ce||W||coffeeTraining?survivorFrameLimit(Be.fpsCap?Be.fpsLimit:0,!!(W||coffeeTraining)):M3()?10:30')
    source = replace_once(source, 'ce.tick(u.deltaMS/1e3),ce.render()', 'ce.tick(u.deltaMS/1e3),survivorQuietVisual()||ce.render()')
    source = replace_once(source, 'Be.fxQuality==="high"?gc(n.x,n.y):null', 'survivorVisualQuality(this)==="high"?gc(n.x,n.y):null')
    source = replace_once(source, 'for(let t=this.numbers.length-1;t>=0;t--){const s=this.numbers[t];s.update(e),s.dead&&(s.view.destroy({children:!0}),this.numbers.splice(t,1))}', 'survivorTickNumbers(this.numbers,e)')
    source = replace_once(source, 'game:["damageNumbers",', 'game:["damageNumbers","damageStyle","criticalBackdrop","footprint",')
    source = replace_once(source, 'rn("straightNumbers",', 'survivorCosmeticRows()+rn("straightNumbers",')
    source = replace_once(source, 't.dataset.check&&(Eo(', 'if(t.dataset.cosmetic)return survivorSetCosmetic(t);t.dataset.check&&(Eo(')
    source = replace_once(source, "const l=new jP(e,t,s,n,o,i,r);",
                          "const l=o===pM?new jP(e,t,s,n,o,i,r):new SurvivorDamageNumber(e,t,s,n,o,i*2,r);")
    source = replace_once(source, 'const C=this.addNumber(y,e.x,e.y,g,r?13215050:f?16769126:u>1?gM:u<1?yM:s.numColor??16777215,f?1.8:1.6,f);',
                          'const C=survivorDisplaySplitHit(this,s.survivorFistDouble?2:survivorAccuracy?.profile.hits??1,()=>survivorHitNumber(this,e,s,y,g,r?13215050:f?16769126:u>1?gM:u<1?yM:s.numColor??16777215,f?1.8:1.6,f));')
    source = replace_once(source,
                          'p.slowUntil>this.time?.5:p.zoneSlowUntil>this.time?i7:1',
                          'Math.min(p.slowUntil>this.time?.5:p.zoneSlowUntil>this.time?i7:1,survivorSuitonAt(this,p)?2/3:1,survivorEsEffectActive(this,p,\"ro_sl_swoo\")?.25:1)')
    source = replace_once(source,
                          'e.slowUntil>this.time?.5:1',
                          'Math.min(e.slowUntil>this.time?.5:1,survivorSuitonAt(this,e)?2/3:1,survivorEsEffectActive(this,e,\"ro_sl_swoo\")?.25:1)')
    source = replace_once(source, 'const g=this.classDef.speed*pm*this.stats.speedMult*(1+this.buffValue("speed"))',
                          'if(this.buffs.has("speed"))survivorSprintStop(this,!!(c||u));if(c||u)this.fourDirection={x:c/Math.hypot(c,u),y:u/Math.hypot(c,u)};const g=(this.survivorPlayerStatuses?.curse>this.time?.25:1)*(renewalPlayerStatusBlocks(this,"move")||survivorBladeStopActive(this)||this.survivorGrandCrossUntil>this.time?0:Math.min(this.stats.ext?.survivorGatlingFever ? .5 : 1,this.stats.ext?.survivorDefenderRank ? .75 : 1))*survivorTunnelMovement(this)*survivorCastMovementMultiplier(this)*this.classDef.speed*pm*this.stats.speedMult*(1+this.buffValue("speed"))*runeActionSpeed(this)*(1+Math.max(0,this.stats.ext?.renewalLoadout?.cardSpecial?.speedRate??0)/100)')
    source = replace_once(source, 's.castLockUntil>e.time||s.stopped(e.time)||!n', 's.castLockUntil>e.time||s.stopped(e.time)||survivorCrystalized(s,e.time)||!n')
    source = replace_once(source, 'm<e.def.radius+16&&e.attackCd<=0&&!e.stopped(this.time)', 'm<e.def.radius+16&&e.attackCd<=0&&!e.stopped(this.time)&&!survivorCrystalized(e,this.time)')
    source = replace_once(source, 'm>=e.def.radius+16&&e.attackCd<=0&&!e.stopped(this.time)', 'm>=e.def.radius+16&&e.attackCd<=0&&!e.stopped(this.time)&&!survivorCrystalized(e,this.time)')
    source = replace_once(source, 'p.face(x,k),p.attackCd=1.4;', 'p.face(x,k),p.attackCd=survivorMvpAttackInterval(this,p)??1.4;')
    source = replace_once(source, 'p.attackCd=R.cd*(.85+ge()*.3);', 'p.attackCd=survivorMvpAttackInterval(this,p)??R.cd*(.85+ge()*.3);')
    source = replace_once(source, "let j=x/M,N=k/M;", "let j=x/M,N=k/M;if(p.upperConfusedUntil>this.time){if(!(p.turnAgain>this.time)){p.turnAgain=this.time+.5;p.confusionDir=ge()*Math.PI*2;}j=Math.cos(p.confusionDir);N=Math.sin(p.confusionDir);}")
    source = replace_once(source,'this.weaponBasic=bj((U=n.weapon)==null?void 0:U.wtype)','this.weaponBasic=this.stats.ext?.renewalLoadout?.upperRanks?.ro_su_soulattack?"atk_bow":bj((U=n.weapon)==null?void 0:U.wtype)')
    source = replace_once(source,'this.addWeapon(this.basicAttack,!1);const b=this.weapons.find','this.addWeapon(this.basicAttack,!1);if(this.stats.ext?.renewalLoadout?.upperRanks?.ro_su_soulattack){const basic=this.weapons.find(w=>w.id===this.basicAttack);if(basic)basic.reach=()=>32*(14+(n.weapon?.Range??1))}const b=this.weapons.find')
    source = replace_once(source, "let q=C?0:p.def.speed", "let q=C||p.survivorAnkleUntil>this.time?0:survivorMonsterMoveSpeed(p,this.time,this)")
    source = replace_once(source, "n=e.stopped(this.time)?0:e.def.speed", "n=e.stopped(this.time)||e.survivorAnkleUntil>this.time?0:survivorMonsterMoveSpeed(e,this.time,this)")
    source = replace_once(source, 'const i=Math.max(1,Math.round(t));this.logDamage(s,n,i,e.hp),e.hp-=i',
                          'const i=survivorRaidDamage(e,Math.max(1,Math.round(t)),this);this.logDamage(s,n,i,e.hp),e.def.boss==="mvp"&&!e.trap&&(this.mvpDealt+=i),e.hp-=i')
    source = replace_once(source, 'e.hp-=y;const p=s.combo',
                          'renewalWeaponKillHeal(this,e,s,y,s.survivorWeaponRange??(survivorAccuracy&&we[s.src]?.tags?.includes("melee")?"melee":undefined));e.hp-=y;if(e.hp<=0&&e.runeMarks)e.runeDirectKill=!h&&!s.runeEcho&&!s.survivorSecondary&&!s.survivorFireExtra&&!s.survivorEquipmentProc;if(y>0){survivorQueueSpread(this,e,s,y,attack);survivorRecordMvpHit(this,e,s);e.survivorSleepUntil=e.deepSleepUntil=e.sirenUntil=0;if(e.upperEffects){delete e.upperEffects.WM_VOICEOFSIREN;delete e.upperEffects.WM_LULLABY_DEEPSLEEP;}survivorClearStone(this,e);}const p=s.combo')
    source = replace_once(source, 's||((t.freeze||t.freezeChance)',
                          'survivorEnemyStatusImmune(e)||((t.freeze||t.freezeChance)')
    source = replace_once(source, 'applyStatus(e,t){', 'applyStatus(e,t){t=survivorNativeStatusResistance(this,e,t);')
    # Separate equipment status rolls from the native skill status rolls.
    source = replace_once(source, 'if(this.applyStatus(e,s),n.stunChance',
                          'if(!s.survivorSecondary&&this.applyStatus(e,s),y>0&&e.hp>0&&!survivorEnemyStatusImmune(e)&&survivorContact.survivorRightLanded!==false&&survivorContact.survivorCritical!==undefined&&!survivorContact.final&&!survivorContact.part&&this.applyStatus(e,renewalWeaponStatusHit(renewalEffectiveWeaponStatusRates(n.ext?.renewalLoadout?.statusRates?.attack,(n.ext?.renewalLoadout?.equipmentIds??[]).map(id=>survivorOriginalEquipment[id]),n),ge)),(y>0&&e.hp>0&&survivorContact.survivorRightLanded!==false&&survivorContact.survivorCritical!==undefined&&!survivorContact.final&&!survivorContact.part&&n.ext?.renewalEnchantPoison&&survivorEnvenomPoison(this,e,n.ext.renewalEnchantPoison,ge,{chance:(2.5+.5*n.ext.renewalEnchantPoison)/100,duration:10*n.ext.renewalEnchantPoison,source:"enchant_poison"})),survivorCardOnHit(this,e,survivorContact,y,ge),survivorEquipmentExtendedStatus(this,e,survivorContact,y,ge),survivorSrophoProc(this,e,survivorContact,y),survivorGreatestGeneralProc(this,survivorContact,y),renewalWeaponSelfStatus(this,survivorContact,y,ge),survivorHunterFlyDrain(this,survivorContact,y),petStrike(this,survivorContact,y,ge),survivorRegionalHit(this,survivorContact,y),capsuleOnHit(this,survivorContact,y,ge),(y>0&&e.hp<=0&&tabletHeal(this,survivorContact)),survivorEquipmentAutocast(this,e,survivorContact,y),(survivorContact.survivorRightLanded!==false&&survivorHindsightProc(this,e,survivorContact,y,ge)),(survivorContact.survivorRightLanded!==false&&survivorGankProc(this,e,survivorContact,y,ge)),survivorBlitzBeatProc(this,e,survivorContact,y,ge),survivorFallingStar(this,e,survivorContact,y,ge),upperFollowUp(this,e,survivorContact,y,survivorBeforeReduction),survivorKickProc(this,e,survivorContact,y,ge),survivorSongHit(this,e,survivorContact,y,ge),(y>0&&survivorFusionWeaponHit(this,survivorContact)&&(this.survivorFusionPending=survivorContact.src)),n.stunChance')
    for chance in ("stunChance", "petrifyChance"):
        source = replace_once(source, f'n.{chance}>0&&!e.def.boss',
                              f'n.{chance}>0&&!survivorEnemyStatusImmune(e)')
    if source.count('this.charExp.kill(e.def.level,e.def.exp*(e.elite?5:1))') != 2:
        raise ValueError("Expected two kill experience paths")
    source = source.replace('this.charExp.kill(e.def.level,e.def.exp*(e.elite?5:1))', 'survivorMonsterExperience(this,e)')
    # Keep version 1-5 conversions on their original curves. Version 6 preserves
    # progress within each level, including inactive jobs in shared saves.
    module = "survivor-renewal-experience.mjs"
    shutil.copyfile(ROOT / "scripts" / module, bundle.parent / module)
    source = 'import {baseCap,baseCost as Zr,jobCost as xh,jobCap as Wi,advance as Qu,CharacterExperience as Iw,expeditionExpRate,expPercent,expMonster,migrateExperience} from "./survivor-renewal-experience.mjs";\n' + source
    source = replace_once(source,'ck as Zr','ck as oldBaseCost')
    source = replace_once(source,'cn as xh','cn as oldJobCost')
    source = replace_once(source,'function Wi(a){return Oa[_e(a).rank??1]}','')
    source = replace_once(source,'Math.max(2,s))*Zr(e.level)','Math.max(2,s))*oldBaseCost(e.level)')
    source = replace_once(source,'Qu(1,0,n,xh,Wi(e.job))','Qu(1,0,n,oldJobCost,Wi(e.job))')
    source = replace_once(source,'e.levelRules=5}return','e.levelRules=5}migrateExperience(e,oldBaseCost,oldJobCost);return')
    source = replace_once(source,'starterGiven:e,levelRules:5','starterGiven:e,levelRules:6')
    source = replace_once(source,'a=Pt(),e=Tn().map(BI),t=new Set','a=Pt(),savedRoster=Tn(),e=savedRoster.map(BI),t=new Set')
    source = replace_once(source,'let s=VI(e);for(const n of e)', 'let s=VI(e)||savedRoster.some(row=>(row.levelRules??1)<6);for(const n of e)')
    begin = source.index('function Qu(a,e,t,s,n){')
    end = source.index('function Rw(a,e){',begin)
    source = source[:begin]+source[end:]
    source = replace_once(source,'Qu(a.jobLevel,a.jobExp,i,xh,Wi(a.job))','Qu(a.jobLevel,a.jobExp,i,level=>xh(level,a.job),Wi(a.job))')
    source = replace_once(source,'ae=xh(t.jobLevel)','ae=xh(t.jobLevel,t.job)')
    source = replace_once(source,'c(s.jobExp,xh(s.jobLevel),','c(s.jobExp,xh(s.jobLevel,s.job),')
    source = replace_once(source, 'Object.assign(this.charExp,e.charExp),this.runLoot=',
                          'Object.assign(this.charExp,e.charExp),this.charExp instanceof Iw&&this.charExp.restoreProgress(),this.runLoot=')
    source = replace_once(source, 'Math.ceil(e.def.exp/12)', 'Math.ceil(e.def.exp*survivorCelestialExp(this,e)/12)')
    if source.count('M=e.def.exp*e.gemMult*k') != 2:
        raise ValueError("Expected live and sample gem experience paths")
    source = source.replace('M=e.def.exp*e.gemMult*k', 'M=e.def.exp*e.gemMult*k*survivorCelestialExp(this,e)')
    # Only the native ordinary arrow sprite from a ranged monster is classified.
    source = replace_once(source, 'this.hurtPlayer(b,e),!0):p>o',
                          'this.hurtPlayer(b,e,false,undefined,false,u&&!!e.def.ranged?.arrow),!0):p>o')
    # Maze rooms can be smaller than the normal off-screen horde ring.
    source = replace_once(source, "for(const m of[0,90,180]){const f=n+m+ge()*40",
                          "for(const m of(this.script.survivorSourcePlan?[0,90,180,640-n,480-n,320-n,224-n]:[0,90,180])){const f=n+m+ge()*40")
    # First executable original-data MVP attacks. Other rows remain gated.
    source = 'import {mvpFieldPulses,mvpAttackRatio,mvpBands,mvpLevelRatio,mvpHitBonus,RenewalMvpScheduler,mvpFirePillarDamage,mvpWeatherSpell,mvpDirectWeaponSkill,mvpBoltSkill,fixedMvpAttack,fixedMvpEarthquake} from "./survivor-renewal-mvp-scheduler.mjs";\n' + source
    # Keep source rows for audits, never ship excluded monster skills.
    blocked_mob_skills = set("RG_STRIPWEAPON SA_DISPELL NPC_SUMMONSLAVE CR_REFLECTSHIELD SM_ENDURE CR_AUTOGUARD NPC_KEEPING NPC_BARRIER AL_PNEUMA MG_SAFETYWALL NPC_DEFENDER PR_KYRIE".split())
    mvp_rows = json.loads((ROOT / "scripts" / "survivor-renewal-mvp-skills.json").read_text(encoding="utf-8"))["monsters"]
    mvp_rows.update(raid["rules"])
    extra = json.loads((ROOT / "scripts/survivor-mvp-extra.json").read_text())
    if extra["sourceCommit"] != json.loads((ROOT / "scripts/survivor-renewal-mvp-skills.json").read_text())["sourceCommit"]:
        raise ValueError("MVP skill sources are out of sync")
    blocked_mvp_skills = blocked_mob_skills.union(extra["statusOnly"])
    for mid, rows in mvp_rows.items():
        for r in rows:
            if mid in raid["rules"] and (r["condition"] in ("mystatuson","rudeattacked") or
                    (r["condition"] in ("friendhpltmaxrate","myhpltmaxrate","skillused") and not int(r["conditionValue"] or 0))):
                r["policy"] = "disabled-unavailable-condition"
                continue
            profile = extra["profiles"].get(r["key"], {}).get(str(r["level"]))
            if profile and r["policy"].startswith("disabled") and r["condition"] != "rudeattacked" and not (
                    r["condition"] == "skillused" and not int(r["conditionValue"] or 0)):
                r.update(policy="mvp-extra", extra=profile)
        mvp_rows[mid] = [r for r in rows if r["key"] not in blocked_mvp_skills]
    # Solo rule: inherit only playable rows after condition and control filtering.
    # A native skill always takes precedence over the entire template.
    template = [r for r in mvp_rows["20891"] if not r["policy"].startswith("disabled")]
    if not template:
        raise ValueError("Empty MVP template 20891")
    for mid, mob in monster_catalog.items():
        if mob.get("Modes", {}).get("Mvp") and mob["Level"] >= 200 and not any(
                not r["policy"].startswith("disabled") for r in mvp_rows.get(mid, [])):
            mvp_rows[mid] = [dict(r, templateMob=20891) for r in template]
    source = "const survivorMvpRows=" + json.dumps(mvp_rows, separators=(",", ":")) + ";\n" + source
    source += (ROOT / "scripts/survivor-mvp-extra.js").read_text()
    source += """
function survivorRecordMvpHit(game,enemy,hit){
  if(!enemy.def.boss&&game.script?.survivorSourcePlan){
    if(enemy.survivorPendingCasts?.size)survivorMobInterrupt(enemy);
    if(survivorPhysicalRanged(hit.src))enemy.mobRangedAt=game.time;
    if(survivorRenewal[hit.src]?.target==="Ground")enemy.mobGroundAt=game.time;
    enemy.mobAttacked=true;
  }
  if(enemy.hp<=0||!survivorMvpRows[survivorMonsterMapping[enemy.def.id]])return;
  const skill=survivorRenewal[hit.src];
  const events=enemy.survivorMvpEvents??={skills:new Map()};
  events.attacked=true;
  const originalId={SM_BASH:5,MG_FIREWALL:18,MG_THUNDERSTORM:21,AL_HEAL:28,PR_MAGNUS:79,WZ_METEOR:83,WZ_JUPITEL:84,CR_ACIDDEMONSTRATION:490,WZ_STORMGUST:89,AS_GRIMTOOTH:137,MO_EXTREMITYFIST:271,RK_DRAGONBREATH:2008}[skill?.key];
  if(originalId)events.skills.set(originalId,game.time);
  if(skill?.target==="Ground")events.groundAt=game.time;
  if(!skill?.magic&&survivorPhysicalRanged(hit.src))events.rangedAt=game.time;
}
function survivorMvpEffectiveDefender(game,enemy,monster){
  const stats=survivorEffectiveMonsterStats(game,enemy,monster);
  if(enemy.survivorMvpNpcAgiUntil>game.time&&Number.isFinite(stats?.flee))return {...stats,flee:stats.flee*2};
  return stats;
}
function survivorMvpNames(id){
  const names={
    MG_FIREBOLT:"火箭術",MG_COLDBOLT:"冰箭術",MG_LIGHTNINGBOLT:"雷擊術",CR_SHIELDCHARGE:"盾擊",NPC_GROUNDATTACK:"地屬性攻擊",NPC_WATERATTACK:"水屬性攻擊",
    MC_MAMMONITE:"金錢攻擊",SM_MAGNUM:"怒爆",SM_BASH:"狂擊",MG_FIREBALL:"火球術",MG_FROSTDIVER:"冰凍術",
    LK_SPIRALPIERCE:"螺旋擊刺",MG_THUNDERSTORM:"雷爆術",KN_TWOHANDQUICKEN:"雙手劍攻擊速度增加",NPC_BLEEDING:"出血攻擊",AM_DEMONSTRATION:"火煙瓶投擲",WZ_WATERBALL:"水球術",BS_MAXIMIZE:"武器值最大化",
    NPC_GUIDEDATTACK:"導引攻擊",NPC_COMBOATTACK:"連續攻擊",NPC_PULSESTRIKE:"脈震衝擊",NPC_HELLJUDGEMENT:"地獄審判",
    WZ_FIREPILLAR:"火柱攻擊",WZ_METEOR:"隕石術",NPC_EARTHQUAKE:"地震連繫",
    AL_HEAL:"治癒術",AL_INCAGI:"加速術",NPC_AGIUP:"敏捷提升",NPC_POWERUP:"爆氣",NPC_BLOODDRAIN:"吸血攻擊",WZ_STORMGUST:"暴風雪",
  };
  for(const r of survivorMvpRows[id])if(r.extra)names[r.key]=r.extra.name;
  return names;
}
function survivorOriginalMvpBrain(enemy){
  const id=survivorMonsterMapping[enemy.def.id];
  if(!survivorMvpRows[id])return null;
  const names=survivorMvpNames(id);
  const scheduler=new RenewalMvpScheduler(survivorMvpRows[id]??[],new Set(Object.keys(names)));
  if(enemy.survivorTemplateTimers){
    scheduler.next=enemy.survivorTemplateTimers.next;
    scheduler.ready=new Map(enemy.survivorTemplateTimers.ready);
  }
  const pillars=[];
  const heal=enemy.survivorHeal??={casts:0,readyAt:0,pendingAt:0};
  const alive=game=>!enemy.dead&&!enemy.removed&&!game.player.dead&&game.state!=="over";
  return {renewalId:id,update(game){
    if(!alive(game))return;
    if(enemy.mobsightWideUntil>game.time&&game.hiddenUntil>game.time&&Math.hypot(game.player.x-enemy.x,game.player.y-enemy.y)<=160){
      game.hiddenUntil=game.time;
      game.survivorHideSkill=null;
    }
    // Use simulation timestamps so saving during the warning neither cancels
    // the heal nor grants a fourth cast. The timer belongs to this spawn.
    if(heal.pendingAt>0){
      if(game.time<heal.pendingAt)return;
      heal.pendingAt=0;
      enemy.hp=Math.min(enemy.maxHp,enemy.hp+9999);
      survivorMobCue(game,"AL_HEAL",enemy);
    }
    const target=game.bossTarget(enemy);
    const pos=target?.pos();
    const distance=pos?Math.hypot(pos.x-enemy.x,pos.y-enemy.y):Infinity;
    const melee=distance<=survivorMonsterRange(enemy);
    const state=melee?"attack":id===1511||id===2362||distance>9*32?"idle":"chase";
    const ally=r=>game.enemiesInRadius(enemy.x,enemy.y,(r.extra?.range||r.extra?.area||9)*32,true).find(m=>
      m!==enemy&&!m.dead&&!m.removed&&!m.def.boss&&m.hp>0&&
      (r.key==="AL_INCAGI"?!(m.survivorMvpAgiUntil>game.time):m.hp<m.maxHp*(r.condition==="friendhpltmaxrate"?Number(r.conditionValue):100)/100&&(m.mobHeals??0)<3));
    if(enemy.survivorTemplateTimers?.next>game.time)return;
    const pressure=game.script?.survivorRaid?.custom?gauntletPressure(game):0;
    const warning=3000*(1-pressure),spread=1+pressure;
    const row=scheduler.choose(game.time,{
      blocked:enemy.busyUntil>game.time||enemy.castLockUntil>game.time||enemy.stopped(game.time),
      raid:enemy.def.id.startsWith("raid_"),hasTarget:!!target,state,hpRate:enemy.hp/enemy.maxHp,heal,warningSeconds:warning/1000,playerAttacked:enemy.survivorMvpEvents?.attacked,
      contactOnly:r=>(r.extra?r.extra.range*32+enemy.def.radius:fixedMvpAttack(r.key,r.level).range*32)<=survivorMonsterRange(enemy),
      inRange:r=>r.target==="friend"?!!ally(r):r.extra?(r.extra.self||r.target==="friend"||distance<=r.extra.range*32+enemy.def.radius):r.target==="self"||r.key==="NPC_EARTHQUAKE"||r.key==="WZ_FIREPILLAR"||
        distance<=(fixedMvpAttack(r.key,r.level)?.range??mvpDirectWeaponSkill(r.key,r.level)?.range??mvpBoltSkill(r.key,r.level)?.range??(r.key.startsWith("MG_")||r.key.startsWith("WZ_")?9:0))*32,
      reactive:r=>{
        if(r.condition==="friendhpltmaxrate"){
          return !!ally(r);
        }
        const events=enemy.survivorMvpEvents;
        const recent=time=>time>=game.time-1;
        if(r.condition==="casttargeted")return recent(enemy.survivorMvpCastTargetedAt);
        if(r.condition==="groundattacked")return recent(events?.groundAt);
        if(r.condition==="longrangeattacked")return recent(events?.rangedAt);
        return r.condition==="skillused"&&recent(events?.skills.get(Number(r.conditionValue)));
      },
    },ge);
    if(!row)return;
    enemy.survivorTemplateTimers={next:scheduler.next,ready:[...scheduler.ready]};
    const {key,level}=row;
    const friend=row.target==="friend"?ally(row):null;
    if(friend&&(key==="AL_HEAL"||key==="AL_INCAGI")){
      qf(game,enemy,names[key]);
      enemy.busyUntil=game.time+warning/1000+.2;
      game.schedule(warning/1000,()=>{
        if(!alive(game)||friend.dead||friend.removed||friend.hp<=0)return;
        if(key==="AL_HEAL")survivorMobResolve(game,enemy,row,friend,pos,ge);
        else {
          survivorMobCue(game,key,friend);
          friend.survivorMvpAgiUntil=game.time+40+20*level;
          friend.survivorMvpAgiBonus=2+level;
        }
      });
      return;
    }
    if(key==="AL_HEAL"){
      if(heal.casts>=3||game.time<heal.readyAt)return;
      heal.casts++;
      heal.readyAt=game.time+row.delayMs/1000;
      heal.pendingAt=game.time+warning/1000;
    }
    qf(game,enemy,names[key]);
    enemy.busyUntil=game.time+warning/1000+.2;
    if(key==="AL_HEAL")return;
    if(!row.extra&&row.target==="self"&&key!=="NPC_EARTHQUAKE"&&!fixedMvpAttack(key,level)?.selfArea){
      game.schedule(warning/1000,()=>{
        if(!alive(game))return;
        survivorMobCue(game,key,enemy);
        if(key==="AL_INCAGI"){
          enemy.survivorMvpAgiUntil=game.time+40+20*level;
          enemy.survivorMvpAgiBonus=2+level;
        }
        if(key==="NPC_AGIUP")enemy.survivorMvpNpcAgiUntil=game.time+10*level;
        if(key==="BS_MAXIMIZE")enemy.survivorMvpMaximize=true;
        if(key==="KN_TWOHANDQUICKEN")enemy.survivorMvpQuickenUntil=game.time+300;
        if(key==="NPC_POWERUP")enemy.survivorMvpPowerUntil=game.time+5*level;
      });
      return;
    }
    const strike=(ratio,element,kind,{hits=1,area=false,ignoreMdef=false,drain=false,weaponBasis=false,damageForRoll=null,alwaysHit=false}={})=>{
      // The player or caster may move behind cover during the warning.
      if(!survivorImpactClear(game,enemy.x,enemy.y,game.player.x,game.player.y))return;
      const stats=survivorEffectiveMonsterStats(game,enemy,survivorMonsterCatalog[id]);
      const weapon=kind==="weapon";
      const defender=game.stats.ext?.renewalDerived;
      const hitBonus=enemy.survivorMvpQuickenUntil>game.time?60:0;
      const hitRate=stats.hit+hitBonus-(defender?.flee??0);
      const hitRateBonus=mvpHitBonus(key,level);
      const accuracy={...stats,hit:stats.hit+hitBonus+Math.trunc(hitRate*hitRateBonus/100)};
      if(!alwaysHit&&weapon&&defender?.complete&&key!=="NPC_BLOODDRAIN"&&key!=="NPC_EARTHQUAKE"&&!fixedMvpAttack(key,level)?.ignoreFlee&&
        !renewalWeaponHitResult(accuracy,defender,{roll:ge()}))return;
      const raw=renewalMonsterAttackRoll(stats,weaponBasis?"weapon":kind,weapon&&enemy.survivorMvpMaximize?1-Number.EPSILON:ge());
      if(raw===null)return;
      survivorMobCue(game,key,game.player,element,enemy);
      const damage=damageForRoll?damageForRoll(raw):raw*ratio;
      const ranged=weapon&&(fixedMvpAttack(key,level)?.forceRanged||Math.hypot(game.player.x-enemy.x,game.player.y-enemy.y)>3*32);
      for(let hit=0;hit<hits&&alive(game);hit++){
        const split={element,applied:false};
        const scaled=damage*game.mobDmg*(weapon?survivorMvpWeaponPower(game,enemy):1);
        // Only ordinary weapon-based strikes share the normal monster lane.
        const incoming=weapon&&defender?.complete&&!["NPC_CRITICALSLASH","LK_SPIRALPIERCE","NPC_BLOODDRAIN","NPC_EARTHQUAKE"].includes(key)
          ?survivorIncomingPhysicalSplit(game,survivorMonsterCatalog[id],stats,raw,scaled,split):scaled;
        game.hurtPlayer(incoming,enemy,false,element,false,ranged,area,
          kind==="magic"?(area?"magic":"singleMagic"):kind==="misc"?"misc":["NPC_CRITICALSLASH","LK_SPIRALPIERCE"].includes(key)?"misc":"weapon",ignoreMdef,
          drain?amount=>{enemy.hp=Math.min(enemy.maxHp,enemy.hp+amount);}:undefined,split.applied);
      }
    };
    // Reserve all delayed impacts up front, including across save / reload.
    // A delayed callback can only extend the recovery, never shorten it.
    const reserve=impact=>{
      const timers=enemy.survivorTemplateTimers;
      timers.next=Math.max(timers.next,scheduler.recoverThrough(impact));
    };
    const schedulePulse=(delay,run)=>{
      reserve(game.time+delay+warning/1000);
      game.schedule(delay,run);
    };
    const warn=(x,y,radius,ms,effect,onHit,onEnd,band)=>{
      reserve(game.time+ms/1000);
      if(!band&&!row.extra){
        const fixed=fixedMvpAttack(key,level);
        if(fixed?.area||fixed?.selfArea||fixed?.innerRadius||fixed?.fieldDuration||
            ["WZ_METEOR","WZ_STORMGUST","WZ_FIREPILLAR","NPC_EARTHQUAKE"].includes(key)){
          band=mvpBands(key,Math.floor(radius/32))[0];
        }
      }
      radius*=spread;
      if(band){
        // Scale offsets too, so adjacent strips keep their shared boundary.
        const [offset,width,height,column=0]=band;
        const cell=32*spread,x0=x+(column-width/2)*cell,y0=y+(offset-height/2)*cell;
        const box={x0,y0,x1:x+(column+width/2)*cell,y1:y+(offset+height/2)*cell};
        ke(game,enemy,{kind:"line",x:x0,y:y+offset*cell,w:height*cell,len:width*cell,ang:0,bossSkill:true,bossName:names[key],bossLevel:level,box},ms,
          ()=>{const p=game.player;if(alive(game)&&p.x>=x0&&p.x<box.x1&&p.y>=y0&&p.y<box.y1)onHit();},
          ()=>{if(alive(game)){enemy.setState("attack");if(effect)Fe(game,effect,x,y,radius);onEnd?.();}});
        return;
      }
      ke(game,enemy,{kind:"circle",x,y,r:radius,bossSkill:true,bossName:names[key],bossLevel:level},ms,
        ()=>{if(alive(game)&&Math.hypot(game.player.x-x,game.player.y-y)<=radius)onHit();},
        ()=>{if(alive(game)){enemy.setState("attack");if(effect)Fe(game,effect,x,y,radius);onEnd?.();}});
    };
    if(!pos)return;
    const {x,y}=pos;
    Ze(enemy,x,y);
    survivorMobProjectile(game,enemy,key,pos);
    if(row.extra)return survivorMvpExtra(game,enemy,row,pos,friend,warn,strike,alive,warning,schedulePulse);
    if(key==="NPC_EARTHQUAKE"){
      const attack=fixedMvpEarthquake(level);
      if(!attack)return;
      // One ground unit, fixed at the cast origin. Each pulse splits among
      // enemy characters only (one player in Survivor, never the boss or pets).
      const {x:originX,y:originY}=enemy;
      for(let hit=0;hit<attack.hits;hit++)schedulePulse(attack.interval*hit,()=>{
        if(alive(game))warn(originX,originY,attack.radius,warning,"dust",()=>strike(1,"neutral","magic",{
          area:true,ignoreMdef:true,weaponBasis:true,damageForRoll:atk=>Math.trunc(atk*attack.rate/100)
        }));
      });
    }else if(key==="WZ_METEOR"){
      const spell=mvpWeatherSpell(key,level);
      for(let meteor=0;meteor<spell.pulses;meteor++){
        const offset=()=> (Math.floor(ge()*(2*spell.spread+1))-spell.spread)*32;
        const mx=x+offset(),my=y+offset();
        schedulePulse(meteor*spell.interval,()=>{if(alive(game))warn(mx,my,96,warning,null,
          ()=>strike(1,"fire","magic",{hits:spell.hits,area:true,damageForRoll:matk=>Math.trunc(matk*spell.rate/100)}),
          ()=>Oy(game,`str_meteor${1+meteor%4}`,mx,my,96));});
      }
    }else if(key==="WZ_FIREPILLAR"){
      // Warn before arming, then reuse the native hit warning when the trap springs.
      const px=enemy.x+(Math.floor(ge()*5)-2)*32,py=enemy.y+(Math.floor(ge()*5)-2)*32;
      warn(px,py,48,warning,null,()=>{},()=>{
        if(pillars.length>=5||pillars.some(p=>p.x===px&&p.y===py))return;
        const pillar={x:px,y:py,until:game.time+30};
        pillars.push(pillar);
        survivorMobFieldFx(game,enemy,pillar,"str_firehit",pillar.until-game.time,()=>pillars.includes(pillar),.45);
        const check=()=>{
          if(!alive(game)||game.time>=pillar.until){pillars.splice(pillars.indexOf(pillar),1);return;}
          if(game.player.x<px-48*spread||game.player.x>=px+48*spread||game.player.y<py-48*spread||game.player.y>=py+48*spread){game.schedule(.1,check);return;}
          pillars.splice(pillars.indexOf(pillar),1);
          warn(px,py,64,warning,"fire",()=>strike(1,"fire","magic",{hits:level+2,area:true,ignoreMdef:true,damageForRoll:matk=>mvpFirePillarDamage(matk,level)}));
        };
        game.schedule(.1,check);
      });
    }else if(key==="WZ_STORMGUST"){
      const spell=mvpWeatherSpell(key,level);
      for(let pulse=0;pulse<spell.pulses;pulse++)schedulePulse(spell.interval*pulse,()=>{
        if(alive(game))warn(x,y,160,warning,"peach",
          ()=>strike(1,"water","magic",{area:true,damageForRoll:matk=>Math.trunc(matk*spell.rate/100)}),
          ()=>survivorMobFrostPulse(game,enemy,key,x,y));
      });
    }else if(fixedMvpAttack(key,level)){
      const attack=fixedMvpAttack(key,level);
      if(attack.fieldDuration){
        const pulses=mvpFieldPulses(attack.fieldDuration*1000,attack.fieldInterval*1000);
        for(let pulse=0;pulse<pulses;pulse++)schedulePulse(pulse*attack.fieldInterval,()=>{
          if(alive(game))warn(x,y,attack.radius,warning,"fire",()=>strike(attack.rate/100,attack.element,attack.kind,{area:true}),
            pulse===0&&key==="AM_DEMONSTRATION"?()=>survivorMobFieldFx(game,enemy,{x,y},"str_firewall1",pulses*attack.fieldInterval):null);
        });
        return;
      }
      const pulse=()=>warn(attack.selfArea?enemy.x:x,attack.selfArea?enemy.y:y,attack.radius,warning,attack.element==="fire"?"fire":attack.element==="water"?"peach":"dust",()=>{
        const outer=attack.innerRadius!==undefined&&Math.max(Math.abs(game.player.x-x),Math.abs(game.player.y-y))>=attack.innerRadius+16;
        const rate=outer?attack.outerRate:attack.rate;
        const hit=()=>strike(1,attack.element,attack.kind,{hits:attack.hitInterval?1:attack.hits,area:!!attack.area||!!attack.selfArea||attack.innerRadius!==undefined,damageForRoll:raw=>Math.trunc(Math.trunc(raw*mvpLevelRatio(key,rate,survivorMonsterCatalog[id].Level)/100)/(attack.splitTotal?attack.hits:1))});
        hit();
      });
      // skill_get_unit_layout uses a 9x9 field for monster Water Ball Lv10.
      // Count available cells at cast time. Each ball retains its own warning.
      let count=attack.hits;
      if(key==="WZ_WATERBALL"&&game.walk?.walkable){
        const reach=(Math.sqrt(count)-1)/2;
        count=0;
        for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
          if(game.walk.walkable(enemy.x+i*32,enemy.y+j*32))count++;
        }
        if(!count)return;
      }
      pulse();
      if(attack.hitInterval)for(let i=1;i<count;i++)schedulePulse(i*attack.hitInterval,()=>{if(alive(game))pulse();});
    }else{
      const bolt=mvpBoltSkill(key,level);
      const magic=!!bolt;
      const direct=mvpDirectWeaponSkill(key,level);
      const element=direct?.element??bolt?.element;
      const hitDamage=direct?raw=>Math.trunc(raw*direct.rate/100):null;
      warn(x,y,magic?32:40,warning,element==="fire"?"fire":element==="water"?"peach":"dust",
        ()=>strike(1,element,magic?"magic":"weapon",{hits:bolt?.hits??1,drain:key==="NPC_BLOODDRAIN",damageForRoll:hitDamage}));
    }
  }};
}
"""
    source = replace_section(source, 'bossBrain(e){return this.t3Boss?', 'setDifficulty(e){',
                             'bossBrain(e){return survivorOriginalMvpBrain(e)??{update(){}}}')
    source = replace_once(source, 'id:r.def.id,hp:r.hp,maxHp:r.maxHp,x:r.x,y:r.y',
                          'id:r.def.id,hp:r.hp,maxHp:r.maxHp,x:r.x,y:r.y,...(r.runeBlink!=null?{runeMob:{blink:r.runeBlink,next:r.runeNext,rank:r.runeRank,aura:r.runeRare}}:{}),...(r.survivorTemplateTimers?{survivorTemplateTimers:r.survivorTemplateTimers}:{}),...(r.survivorHeal?.casts?{survivorHeal:{...r.survivorHeal}}:{})')
    source = replace_once(source, 'l.maxHp=i.maxHp,l.hp=i.hp,this.enemies.push(l)',
                          'this.script.survivorSourcePlan&&survivorApplyMonsterSpawnStats(this,l,i.runeMob),l.maxHp=i.maxHp,l.hp=i.hp,i.survivorHeal&&(l.survivorHeal={...i.survivorHeal}),l.survivorTemplateTimers=i.survivorTemplateTimers,this.enemies.push(l)')
    shutil.copyfile(ROOT / "scripts" / "survivor-renewal-mvp-scheduler.mjs", bundle.parent / "survivor-renewal-mvp-scheduler.mjs")
    # Track each native warning independently; ordinary monster spell cancellation never affects bosses.
    source = replace_once(source, 'l+=h;const m=Math.min(1,l/s);return i.alpha=Math.min(1,l/140)', 'l+=h;survivorCast.leftMs=Math.max(0,s-l);const m=Math.min(1,l/s);return i.alpha=Math.min(1,l/140)')
    source = replace_once(source, 'function ke(a,e,t,s,n,o){const i=ei(a,t)', 'function ke(a,e,t,s,n,o){const survivorCast={...t,leftMs:s,cancelled:false,enemy:e,x:t.box?(t.box.x0+t.box.x1)/2:t.x,until:a.time+s/1000};(a.survivorBossWarnings??=new Set()).add(survivorCast);(e.survivorPendingCasts??=new Set()).add(survivorCast);const i=ei(a,t)')
    source = replace_once(source, 'if(c<0&&(e.dead||e.removed)&&(c=0),c>=0)', 'if(c<0&&(e.dead||e.removed||survivorCast.cancelled)&&(c=0,e.survivorPendingCasts.delete(survivorCast),a.survivorBossWarnings?.delete(survivorCast)),c>=0)')
    source = replace_once(source, 'm<1||(c=0,u=!0,t.kind==="circle"', 'm<1||(e.survivorPendingCasts.delete(survivorCast),a.survivorBossWarnings?.delete(survivorCast),c=0,u=!0,t.kind==="circle"')
    # Explicit area damage only; no inference from unclassified single-target attacks.
    source = replace_once(source, 'a.hurtPlayer(e.damage*t*(lO[e.def.id]??1),e)', 'a.hurtPlayer(e.damage*t*(lO[e.def.id]??1),e,false,undefined,false,false,true)')
    source = replace_once(source, 'a.hurtPlayer(a.stats.maxHp*t,e,!0)', 'a.hurtPlayer(a.stats.maxHp*t,e,!0,undefined,false,false,true)')
    source = replace_once(source, 'this.hurtPlayer(Math.round(e.damage*t.mult),e)', 'this.hurtPlayer(Math.round(e.damage*t.mult),e,false,undefined,false,false,true)')
    source = replace_once(source, 'R.radius&&this.hurtPlayer(p.damage,p)', 'R.radius&&this.hurtPlayer(p.damage,p,false,undefined,false,false,true)')
    source = replace_once(source, 'f.radius&&this.hurtPlayer(e.damage,e)', 'f.radius&&this.hurtPlayer(e.damage,e,false,undefined,false,false,true)')
    source = replace_once(source, 'this.hurtPlayer(this.stats.maxHp*(.15+t*.02),void 0,!0)',
                          'this.hurtPlayer(this.stats.maxHp*(.15+t*.02),void 0,!0,undefined,false,false,true)')
    source = replace_once(source, '<s&&this.hurtPlayer(o)', '<s&&this.hurtPlayer(o,undefined,false,undefined,false,false,true)')
    source = replace_once(source, 'updateEnemies(e,t){var c,u,h,m,f,g,y;', 'updateEnemies(e,t){survivorCardAppearance(this,e);survivorCardTick(this);survivorRegionalTick(this);upperSpiritHealing(this);capsuleLifeTick(this);capsuleExpire(this);survivorTickAilments(this);if(this.survivorRunes)survivorRuneTick(this);var c,u,h,m,f,g,y;')
    source = replace_once(source, 'for(const p of this.enemies){if(p.dead){p.updateView', 'for(const p of this.enemies){if(!p.dead&&p.mobSight>this.time)survivorMobReveal(this,p);if(p.dead){p.updateView')
    # The ordinary AI gets one eligibility check before the basic attack commits.
    ordinary = json.loads((ROOT / "scripts/survivor-ordinary-skills.json").read_text())["monsters"]
    if any(r["key"] in blocked_mob_skills or r["kind"] == "control" or r["key"] == "HT_SKIDTRAP"
           for rows in ordinary.values() for r in rows):
        raise ValueError("Excluded ordinary monster skill detected")
    source += "\nconst survivorMobRules=" + json.dumps(ordinary, separators=(",", ":")) + ";\n"
    source += (ROOT / "scripts/survivor-ordinary.js").read_text()
    # Only known normal melee contacts are classified; boss spells and fixed hits stay native.
    source = replace_once(source, 'if(!s)e*=coffeeIncomingMultiplier(this.stats,t?.def?.id,element);',
                          'if(!s){if(!survivorIncomingSplit.applied)e*=survivorIncomingAffinity(this,t,element,survivorNormal||survivorAttackKind==="weapon"||survivorRanged&&survivorAttackKind==null,survivorAttackKind==="magic"||survivorAttackKind==="singleMagic");if(survivorNormal||survivorRanged&&survivorAttackKind!=="misc"||survivorAttackKind==="weapon")e*=survivorBongunIncomingWeaponMultiplier(this,t);if(survivorRanged&&this.stats.ext?.survivorAdjustment)e*=.8;e*=survivorDefenderReduction(this.stats,survivorRanged);if(survivorRanged)e*=Math.max(0,1-(this.stats.ext?.renewalLoadout?.damageRates?.rangedResistance??0)/100);else if(survivorNormal||survivorAttackKind==="weapon")e*=Math.max(0,1-(this.stats.ext?.renewalLoadout?.damageRates?.meleeResistance??0)/100);if(e<=0)return;}if(!s)e*=coffeeIncomingMultiplier(this.stats,t?.def?.id,element);')
    source = replace_once(source, '&&H.play("ef_portal",.25,2)),p.def.damage>0',
                          '&&H.play("ef_portal",.25,2)),!C&&!L&&!T&&!D&&survivorTryIceWallMelee(this,p),p.def.damage>0')
    source = replace_once(source, 'v&&this.hurtPlayer(p.damage,p)', 'v&&this.hurtPlayer(p.damage,p,false,undefined,true)')
    source = replace_once(source, 'this.hurtPlayer(e.damage,e)}const f=e.def.ranged;', 'this.hurtPlayer(e.damage,e,false,undefined,true)}const f=e.def.ranged;')
    source = replace_once(source, 'hurtPlayer(e,t,s=!1,element){', 'hurtPlayer(e,t,s=!1,element,survivorNormal=false,survivorRanged=false,survivorArea=false,survivorAttackKind,survivorIgnoreMdef=false,survivorOnDamage,survivorAffinityApplied=false){if(e>0&&this.stats.ext?.upper?.grace)return;if(e>0&&survivorMagicRodBlocks(this,survivorAttackKind))return;if(!s&&(survivorAttackKind==="magic"||survivorAttackKind==="singleMagic")){e*=Math.max(0,1-(this.stats.ext?.renewalLoadout?.cardSpecial?.magicImmunity??0)/100);if(e<=0)return;}const survivorIncomingSplit={element,applied:survivorAffinityApplied===true};if(!s&&survivorNormal)e=survivorIncomingBaseDamage(this,t,e,ge,survivorIncomingSplit);const survivorReportRaw=e;e*=survivorFieldAreaMultiplier(this.stats,survivorArea);e*=survivorEnergyCoatMultiplier(this,s,survivorNormal||survivorRanged,survivorAttackKind);e=survivorSteelBodyDamage(this,e);')
    source = replace_once(source, 't&&t.weakUntil>this.time&&(e*=1-t.weak)', 'if(survivorBladeStopBlock(this,t,!s&&survivorNormal&&!survivorRanged))return;if(survivorTatamiGuard(this,s,survivorRanged)||survivorPneumaGuard(this,s,survivorRanged))return;if(!s&&(survivorNormal||survivorRanged)&&survivorPoisonReactBlock(this,t,element))return;t&&t.weakUntil>this.time&&(e*=1-t.weak)')
    source = replace_once(source, 'let l=r();for(const g of ns.hurt)',
                          'if(!s&&["singleMagic","magic"].includes(survivorAttackKind)&&this.chameleonUntil>this.time)return;const weaponHit=!s&&(survivorNormal||survivorAttackKind==="weapon");if(weaponHit&&this.stats.ext?.highParry&&ge()<this.stats.ext.highParry)return;if(survivorTumbleBlock(this,!s&&survivorRanged,ge)||survivorAutoGuardBlock(this,t,!s&&(survivorNormal||survivorRanged),ge)||survivorMirrorImageBlock(this,!s&&(survivorNormal||survivorRanged)))return;if(!s&&t&&this.runeAura&&["magic","singleMagic"].includes(survivorAttackKind)&&runeStormBlock(this,t,e))return;if(this.runeDefense&&t&&weaponHit&&e>0&&runeAvoid(this,"roll"))return;if(!s){e=upperIncoming(this,t,e,survivorAttackKind==="magic"||survivorAttackKind==="singleMagic",survivorNormal,survivorRanged,weaponHit,element);e=survivorRejectSword(this,t,e,weaponHit);if(this.runeState)e=survivorRuneShield(this,e);if(e<=0)return}let l=r();if(!s&&l>0&&["singleMagic","magic"].includes(survivorAttackKind)&&this.stats.ext?.renewalLoadout?.regionalProcs?.includes(2386)&&ge()<.01)this.chameleonUntil=this.time+2;for(const g of ns.hurt)')
    source = replace_once(source, 'return s?Math.round(e):Math.max(1,Math.round((e-this.stats.armor',
                          'if(!s&&(survivorAttackKind==="singleMagic"||survivorAttackKind==="magic")){const resisted=traitResistanceDamage(e,this.stats.ext?.renewalLoadout?.traits?.mres);if(survivorIgnoreMdef)return Math.round(resisted*(1-y));const d=survivorPlayerDefense(this);const hardMdef=(d?.hardMdef??0)+(this.survivorEndure?.until>this.time?this.survivorEndure.rank:0);return Math.round((renewalDefenseDamage(resisted,{hardMdef,softMdef:d?.softMdef??0},"magic")??e)*(1-y));}return s?Math.round(e):Math.max(1,Math.round((e-this.stats.armor')
    # Eira adds one use to the same persisted counter, separate from Osiris.
    source = replace_once(source, 'this.hp<=0&&this.revivesUsed<this.stats.revives', 'this.hp<=0&&this.revivesUsed<Math.max(this.stats.revives??0,this.stats.ext?.renewalLoadout?.cardSpecial?.osirisRevive?1:0)+(this.stats.ext?.homunculusS==="eira"?1:0)')
    source = replace_once(source, 'if(this.hp<=0&&this.revivesUsed<Math.max(this.stats.revives',
                          'this.runeResolveDeath()}runeResolveDeath(){const n=this.player;var f;if(this.hp<=0&&this.runeDefense)this.runeDefense.debt.clear();if(this.hp<=0&&this.revivesUsed<Math.max(this.stats.revives')
    source = replace_once(source, 'this.healShown+=this.hp-t}', 'this.healShown+=this.hp-t,typeof survivorReportHeal==="function"&&survivorReportHeal(this,this.hp-t)}')
    source = replace_once(source, 'this.hp=Math.min(this.stats.maxHp,this.hp+e);const s=Math.round(this.hp-t)', 'this.hp=Math.min(this.runeAura?runeHpCap(this):this.stats.maxHp,this.hp+e);if(typeof survivorReportHeal==="function")survivorReportHeal(this,this.hp-t);const s=Math.round(this.hp-t)')
    # Remove the legacy Endure talent reflection from the incoming damage path.
    source = replace_once(source, 'const u=this.buffs.get("reduction");if(t&&!t.dead&&this.stats.endureReflect>0&&(u==null?void 0:u.skill)==="endure"&&u.until>this.time){const reflect=this.independentDamageScale("endure")*(coffeeEffects(this,"endure")?.damage??1);if(reflect>0){const g=Math.max(1,Math.round(e*this.stats.endureReflect*reflect*coffeeTargetMultiplier(this.stats,t.def.id)));this.logDamage("endure","Reflejo (talento)",g,t.hp),t.hp-=g,this.addNumber(g,t.x,t.y,50*(t.def.scale??1),16756832,1.4),t.hp<=0&&this.killEnemy(t)}}', '')
    # The shield is consumed once, including when a low-HP effect recalculates damage.
    source = replace_once(source, 'if(l<=0)return;this.hp-l<this.stats.maxHp*o7',
                          'const ownerDamage=v=>!s&&t&&this.stats.ext?.homunculusS?survivorHomunculusDamage(this.stats.ext.homunculusS,v,survivorNormal):v;l=ownerDamage(l);const survivorShieldAbsorbed=survivorKyrieAbsorb(this,l,!s&&!!t,survivorAttackKind==="weapon"||survivorNormal||survivorRanged&&survivorAttackKind!=="misc");l-=survivorShieldAbsorbed;if(l<=0){if(typeof survivorReportHurt==="function")survivorReportHurt(this,t,survivorReportRaw,0);return};this.hp-l<this.stats.maxHp*o7')
    source = replace_once(source, 'g.onLowHp(this))&&(l=r()),t&&!t.dead',
                          'g.onLowHp(this))&&(l=Math.max(0,ownerDamage(r())-survivorShieldAbsorbed));if(l<=0){if(typeof survivorReportHurt==="function")survivorReportHurt(this,t,survivorReportRaw,0);return};t&&!t.dead')
    source = replace_once(source, 'if(this.hp-=l,(m=this.petTalk)', 'if(!s&&t&&this.runes)l=runeGemDefense(this,l);if(!s&&t?.runeKind!=null)l=runeIncoming(this,t,l,weaponHit);if(!s&&t&&this.runeAura){l=runeAuraIncoming(this,l,weaponHit,element);if(l<=0){if(typeof survivorReportHurt==="function")survivorReportHurt(this,t,survivorReportRaw,0);return}}if(!s&&t&&this.runeDefense){l=runeMitigate(this,l,weaponHit,["magic","singleMagic"].includes(survivorAttackKind));if(l<=0){if(typeof survivorReportHurt==="function")survivorReportHurt(this,t,survivorReportRaw,0);return}}const cap=this.stats.ext?.renewalLoadout?.cardSpecial?.damageCapPercent;if(t&&cap&&l>0)l=Math.min(l,Math.max(1,Math.floor(this.stats.maxHp*cap/100)));if(!s&&t&&this.runes&&l>0)runeGemCounter(this,t,Math.min(l,this.hp));if(survivorOnDamage?.(Math.max(0,Math.min(l,this.hp))),typeof survivorReportHurt==="function"&&survivorReportHurt(this,t,survivorReportRaw,l),this.hp-=l,(!s&&t&&petHurt(this,l,survivorNormal||survivorAttackKind==="weapon"||survivorRanged&&survivorAttackKind==null,ge)),survivorCardOnHurt(this,t,l,s,survivorNormal,survivorRanged,survivorAttackKind),survivorApplyCardReflection(this,t,l,s,survivorNormal,survivorRanged,survivorAttackKind),survivorAmonRaOnHurt(this,t,l,s,survivorNormal,survivorRanged,survivorAttackKind),survivorAncientMummyOnHurt(this,t,l,s,survivorNormal,survivorRanged,survivorAttackKind),survivorEndureHit(this,t),!s&&(survivorNormal||survivorRanged)&&this.hp>0&&survivorPoisonReactCounter(this,t,ge),(m=this.petTalk)')
    source = replace_once(source, 'if(!s&&ge()<i){this.addFx(hd(ze("fx_miss",n.x,n.y-95,{add:!1,ms:600}),95));',
                          'const survivorAvoidance=!s&&survivorNormal?survivorIncomingNormal(this,t):null;if(!s&&(survivorAvoidance!==null&&survivorAvoidance!=="hit")){if(this.runeDefense&&t)runeAvoid(this,"dodge");this.addFx(survivorCombatMessage(survivorAvoidance,n,95));')
    source = replace_once(source, 'Math.max(1,Math.round((e-this.stats.armor-this.buffValue("armor"))*(1-y)*(1-Jr(this.stats.def))))',
                          'Math.max(1,Math.round(survivorIncomingWeaponDefense(this,t,e)*(1-y)))')
    source = replace_once(source, 'b&&kj(b,y);', 'b&&kj(b,y);survivorBindBasicInterval(this,b);if(b)survivorWrapPaceCards(b);survivorAttachRecovery(this);')
    source = replace_once(source, 'for(const A of this.weapons)A.update(e,this);', 'renewalPriorityWeaponUpdate(this,e,id=>survivorAttackCard(id)||survivorRenewal[id]?.control);')
    # Six-stat affixes are applied once, without the legacy refine multiplier.
    # User's equipment rule: no built-in custom bonuses or map-tier growth.
    # Original item scripts are a separate future audit, not silently substituted.
    source = replace_once(source, 'function Ri(a){var t;const e=ed(a.refine);return[...((t=Ae[a.itemId])==null?void 0:t.bonuses)??[],...ng(a.itemId,En(a)),...Vv(a.affixes)].map(s=>vL(s,e))}',
                          'function Ri(a){return Vv(a.affixes)}')
    source = replace_once(source, 'const s=[...t.bonuses,...ng(a.itemId,En(a)),...Vv(a.affixes)].reduce((n,o)=>n+gg(o,e),0)*ed(a.refine);return Wu(Y_(a,e)+s+J_(a,e)+eI(a))',
                          'const s=Ri(a).reduce((n,o)=>n+gg(o,e),0);return Wu(Y_(a,e)+s)')

    # Show the same bonuses on drop tooltips as in the equipped stat calculation.
    source = replace_once(source, '[...((O=Ae[s.id])==null?void 0:O.bonuses)??[],...ng(s.id,s.tier),...Vv(s.affixes)]', 'Vv(s.affixes)')
    source = replace_once(source, ',o=[a.refine?d("Refinado +{n}: ×{m}",{n:a.refine,m:Qe(ed(a.refine),2)}):""].filter(Boolean)', '')
    source = replace_once(source, '${o.length?`<div class="muted">${o.join(" · ")}</div>`:""}', '')
    # Retire unused gear-score calculations and the old refine multiplier itself.
    source = replace_section(source, 'function J_(a,e){const t=EL(e);', 'const Wu=', '')
    source = replace_section(source, 'const Q_=3,Z_=.25;function eI(a)', 'function tI(a,e)', '')
    source = replace_section(source, 'function ed(a){return 1+P_.slice(', 'function Ri(a)', '')
    source = replace_once(source, 'P_=[.04,.04,.04,.04,.06,.06,.06,.12,.12,.12],', '')
    # Solo Renewal uses five equipment grades. Convert native Relic pickups before reveal and settlement.
    source = replace_once(source, 'case"loot":{const n=Math.max(0,e.quality),',
                          'case"loot":{const n=survivorSolo&&e.quality===5?4:Math.max(0,e.quality);if(n>=4||isSpecialDrop(e.ref))survivorSoundCue("drop");const ')
    source = replace_once(source, 'const M=BE(m,this.difficulty.easy===1,this.t3n,this.t3Loot);',
                          'const M=rollRenewalEquipmentQuality(ge);')
    source = replace_once(source, 'this.runLoot.push({id:e.ref,quality:n,affixes:l,ilvl:o,tier:i,', 'this.runLoot.push(isSpecialDrop(e.ref)?{id:e.ref,refine:0,src:e.src}:{id:e.ref,quality:n,affixes:l,ilvl:o,tier:i,')
    source = replace_once(source, 'a.inventory.push({...Lh(c.id,ig(c.id,c.quality)),quality:c.quality,', 'a.inventory.push(isSpecialDrop(c.id)?{...Lh(c.id,ig(c.id,0)),refine:0,isNew:true,src:c.src}:{...Lh(c.id,ig(c.id,c.quality)),quality:c.quality,')
    # Older draws may have acquired a default quality through generic gear completion.
    source = replace_once(source, 'const n=Ae[s.itemId];if(!n||n.starter||s.tier&&BL(s.affixes)',
        'const n=Ae[s.itemId];if(isCapsuleEquipment(s.itemId)){if("quality" in s||"affixes" in s||s.unid){delete s.quality;delete s.affixes;delete s.unid;t=!0}continue}if(!n||n.starter||s.tier&&BL(s.affixes)')
    # Migrate old rolls when loading gear, including items with an existing tier.
    source = replace_once(source, 's.tier&&BL(s.affixes)', 's.tier&&survivorValidAffixes(s.affixes,s.quality??0)')
    source = 'import {renewalAffixStats as survivorValidateAffixes} from "./survivor-renewal-stats.mjs";\n' + source
    source += '\nfunction survivorValidAffixes(affixes,quality){return survivorValidateAffixes(affixes,quality)!==null;}\n'
    source = replace_section(source, 'rollChoices(){const e=this.upgradeChoices()', 'upgradeChoices(){const e=[];',
                             'rollChoices(accept){return survivorLevelChoices(this,accept)}')
    source = replace_section(source, 'const s=[...this.freshChoices(),...this.upgradeChoices()]', '}canBanishUpgrade(e)',
                             'survivorRefreshBannedCards(this,t);return true')
    # Keep the client on its local guest save path and skip server-only actions.
    replacements = (
        # Restore original starter weapon base values without map-tier scaling.
        ('function B_(a){const rule=', 'function B_(a){const starter=survivorStarterBases[a.itemId];if(starter)return{atk:starter.atk,matk:starter.matk,def:0};const rule='),
        # Returning players skip rC. Set the slot counts before XI reconciles cards on load.
        ('function js(){const a=Pt(),', 'function js(){survivorRestoreStarterBases();const survivorWorn=new Set(),a=Pt(),'),
        ('function rC(a){const owned=', 'function rC(a){survivorRestoreStarterBases();zu.super_novice??=[1201,2301];zu.summoner??=[2301];zu.druid??=[1201,2301];const owned='),
        # Grant the existing starter weapon set once; preserve current job auto-equip.
        ('a.starterGiven=!0}function lC(a,e)', 'for(const id of [1101,1601,1701,1501,1201,1301,13101]){const def=Ae[id];if(def&&!a.inventory.some(item=>item.itemId===id&&item.owner===a.id))a.inventory.push({...Lh(id,def.cardSlots),owner:a.id})}a.starterGiven=!0}function lC(a,e)'),
        # Promotion is voluntary and unlocked by Job level, not a map clear.
        ('function io(a){if((a.stagesCleared??[]).includes("prt_castle"))localActivateSecond(a);', 'function io(a,runPity){localActivateSecond(a);'),
        ('if(coffeeCastleLocked(s,a)){if(!ce)await os(a.id);return}', 'if(!survivorSolo&&coffeeCastleLocked(s,a)){if(!ce)await os(a.id);return}'),
        # New first-job characters start with ten unallocated skill points.
        ('return e&&rC(s),{level:1,exp:0,jobLevel:1,jobExp:0,talents:{}', 'return e&&rC(s),{level:1,exp:0,jobLevel:11,jobExp:0,talents:{}'),
        # All implemented combat maps are selectable; gear score is advisory only.
        ('return{needMvp:i,mvpOk:r,gsOk:l,jobOk:c,unlocked:r&&l&&c,cleared:Xm(n,s.mvp.id),storyOk:u,closed:h}', 'return{needMvp:null,mvpOk:true,gsOk:true,jobOk:true,unlocked:true,cleared:Xm(n,s.mvp.id),storyOk:true,closed:false}'),
        # Hg uses a separate threshold for restoring and toggling tier-3 options.
        # Keep the party and special-mode checks intact.
        ('const b=((R=zg(e))==null?void 0:R.gsMin)??0,v=st(a.id);',
         'const freeSolo=survivorSolo&&!t&&supportsTimedSoloExpedition(pt[e]),b=freeSolo?0:((R=zg(e))==null?void 0:R.gsMin)??0,v=st(a.id);'),
        ('<small class="diff-note diff-gs" data-out="gs">', '<small class="diff-note diff-gs" data-out="gs"${freeSolo?" hidden":""}>'),
        ('async function et(a,e,t,s=!1){', 'async function et(a,e,t,s=!1){if(survivorSolo)throw new Error("單人模式無法使用線上服務");'),
        ('HB(),at.enabled=!0,', 'at.enabled=!1,'),
        ('Gt=ZK(),ec||$d().then(_V);', 'Gt=ZK();'),
        ('bV(),ec||G4(),', 'Eo({lang:"zh-TW"}),bV(),survivorMount(),survivorMountPlayOptions(),'),
        ('function coffeeEligible(g){return eligibleSkillIds(g,we,VE(g.classDef.id,g.loadout.learned))}',
         'function coffeeEligible(g){return [...new Set([...survivorEligibleSkills(g),...Object.keys(g.loadout?.survivorAttackRanks??{})])].filter(survivorAttackCard)}'),
        ('ve("loading");const r=z1.create(Es);', 've("loading");survivorRegisterSourceSkills();const r=z1.create(Es);'),
        ('function coffeeJobGate(job){', 'function coffeeJobGate(job){if(survivorStarterJob(job.id))return;'),
        ('function dC(a){return Pt().unlocks.includes(a)}',
         'function dC(a){return survivorStarterJob(a)||Pt().unlocks.includes(a)}'),
        ('function QM(a){if(!a.secret)return{badge:"",pill:""};',
         'function QM(a){if(!a.secret||survivorStarterJob(a.secret.job))return{badge:"",pill:""};'),
        ('function Ov(a){if(Mt())return a();', 'function Ov(a){if(survivorSolo||Mt())return a();'),
        ('async function localJoinCity(city,character){', 'async function localJoinCity(city,character){if(survivorSolo)return;'),
        ("function coffeeRefresh(){", "function coffeeRefresh(){if(survivorSolo)return Promise.resolve();"),
        ('e.dev||(Dv=window.setInterval(', 'e.dev||survivorSolo||(Dv=window.setInterval('),
        ('if(this.deterministic){const A=this.moveTicks++*2;', 'if(!n&&!h&&!f&&!this.movePath&&!this.deterministic&&(this.towerRun||survivorNormalRun(this)||shadowDummy(this))){const A=soloMovement(this,this.towerRun?.mode??(shadowDummy(this)?"hunt":survivorUi.preferences.mode),survivorRangedThreat,survivorProjectileBasics.has(this.basicAttack)&&!shadowPursuit(this)&&!trapHunt(this),survivorPreferredDistance(this));const step=bladeStep(this,this.towerRun?.mode??(shadowDummy(this)?"hunt":survivorUi.preferences.mode),A);c=step.x,u=step.y}if(this.deterministic){const A=this.moveTicks++*2;'),
        ('Math.min(this.stepAcc+e,Co.STEP*5)', 'Math.min(this.stepAcc+e,Co.STEP*30)'),
        # Simulation speed is independent of encounter difficulty and loot.
        ('function Dr(a){return DT(a)/(hh.includes(Number(a.pace))?Number(a.pace):1)}',
         'function Dr(a){return DT(a)}'),
        ('f=hh.includes(Number(o.pace))?Number(o.pace):1;o.pace=!t&&!m?f:1;const g=t||m?"":',
         'f=survivorUi.preferences.speed;o.pace=t?1:f;const g=t?"":'),
        ('o.pace=Number(B.dataset.speed)||1;for(const z of document.querySelectorAll("#npc-text .diff [data-speed]"))',
         'o.pace=Number(B.dataset.speed)||1;survivorUi.update({speed:o.pace});for(const z of document.querySelectorAll("#npc-text .diff [data-speed]"))'),
        ('{id:"controls",label:"Controles"}],LA=', '{id:"controls",label:"Controles"},{id:"solo",label:"自動選卡"}],LA='),
        ('t&&(ki=t.dataset.optTab,du())', 't&&(t.dataset.optTab==="solo"?survivorOpenCardSettings(): (ki=t.dataset.optTab,du()))'),
        ('{id:"lang",label:"Idioma"},', ''),
        ('starts:s,learned:n,missingWeapon:bb(a)', 'starts:s,learned:n,survivorMounted:cC(a),survivorConsumables:survivorConsumableLoadout(a),survivorShadowArt:a.inventory?.some(i=>[420323,510192].includes(i.itemId)&&Object.values(a.equipped??{}).includes(i.uid)),survivorFormFx:zo(a).flatMap(({inst:i})=>i.cards?.includes(27327)?["raid_3029"]:[450135,450272].includes(i.itemId)?["raid_2996"]:[]),survivorCapeFx:a.inventory?.some(i=>([480175,480554].includes(i.itemId)||i.cards?.includes(27305))&&Object.values(a.equipped??{}).includes(i.uid)),survivorShadowSpell:survivorShadowChoice(a),survivorCustomSkills:customSkills,survivorCastRules:survivorCastRules(a,customSkills),survivorPassiveRanks:survivorConfiguredPassives(a,c,u,customSkills),survivorAttackDisabled:survivorDisabledAttacks(a,customSkills),survivorAttackRanks:survivorAttackSelection(a,survivorConfiguredAttackRanks(a,c,u),customSkills),survivorSupportRanks:survivorSupportSelection(a,survivorConfiguredSupportRanks(a,c,u),customSkills),survivorEstimation:survivorEstimationLearned(a),survivorRelocation:survivorRelocationLearned(a),missingWeapon:bb(a)'),
        ('addFx(e,t=!1){this.fx.push(e)', 'addFx(e,t=!1){if(!e)return;this.fx.push(e)'),
        ('configureWeapon(w){coffeeTuneWeapon(w,this.coffeeRewards["skill."+w.id]);return w}', 'configureWeapon(w){coffeeTuneWeapon(w,this.coffeeRewards["skill."+w.id]);if(survivorAttackCard(w.id)||survivorAutomaticSupport(w.id))w.survivorBaseRank=survivorBaseSkillRank(this,w);survivorApplyNativeSkillRank(this,w);survivorWrapPaceCards(w);return w}'),
        ('for(const O of n.starts){if(we[O.skill]?.coffeeKind==="deity")continue;',
         'for(const O of n.starts){if(!survivorRenewalAllowed(O.skill)||we[O.skill]?.coffeeKind==="deity")continue;if(we[O.skill]?.kind==="passive"){survivorEquipPassive(this,O.skill,O.level);continue;}if((n.survivorAttackRanks&&survivorAttackCard(O.skill))||survivorAutomaticSupport(O.skill)||O.skill==="ro_wz_estimation")continue;'),
        ('for(const O of ns.start)O(this);xy(this);', 'survivorEquipLoadoutPassives(this);survivorEquipEntryAttacks(this);survivorEquipLoadoutSupports(this);this.recomputeStats();survivorStartBuffs(this);this.recomputeStats();this.hp=this.stats.maxHp;if(this.survivorRunes?.has(12733))this.hp-=Math.floor(this.hp/5);for(const O of ns.start)O(this);xy(this);'),
        ('grantSkills(e){for(const t of e){const s=we[t];',
         'grantSkills(e){for(const t of e){if(!survivorRenewalAllowed(t))continue;const s=we[t];'),
        ('const r=we[i.id];if(!(r!=null&&r.create))continue;',
         'const r=we[i.id];if(!survivorRenewalAllowed(i.id)||!(r!=null&&r.create))continue;'),
        ('this.slots=e.slots.filter(i=>we[i]),this.passives=new Map(e.passives),this.passiveRank=new Map(e.passiveRank)',
         'this.slots=e.slots.filter(i=>we[i]&&survivorRenewalAllowed(i)),'
         'this.passives=new Map((e.passives??[]).filter(([id])=>survivorRenewalAllowed(id))),'
         'this.passiveRank=new Map((e.passiveRank??[]).filter(([id])=>survivorRenewalAllowed(id)))'),
        ('this.recomputeStats();for(let i=0;i<this.weapons.length;i++)', 'this.bearTick=e.bearTick;this.capsuleUntil=e.capsuleUntil;this.capsuleBuffs=e.capsuleBuffs??{};this.capsuleLifeStep=e.capsuleLifeStep??0;survivorEquipLoadoutPassives(this);survivorEquipEntryAttacks(this,true);survivorEquipLoadoutSupports(this,true);this.recomputeStats();survivorStartBuffs(this);this.survivorBossWarnings?.clear();this.runeState=e.runeState;survivorRestoreWeaponEndow(this,e.survivorWeaponEndow);survivorRestoreArmorEndow(this,e.survivorArmorEndow);survivorRestoreField(this,e.survivorActiveField);survivorRestoreAttackElements(this,e.survivorAttackElements);this.survivorHindsightChoice=e.survivorHindsightChoice;this.recomputeStats();for(let i=0;i<this.weapons.length;i++)'),
        ('this.time=e.time,this.level=e.level', 'this.time=e.time,this.survivorReportResumeAt=e.time,this.ingridNext=4*(Math.floor(this.time/4)+1),this.survivorLastCast=Object.fromEntries(Object.entries(e.survivorLastCast??{}).filter(([,v])=>Number.isFinite(v)&&v>=0&&v<=this.time)),renewalRestoreAttackRecovery(this,e.survivorAttackReadyAt,e.survivorSupportReadyAt),this.level=e.level'),
        ('r.element=this.elementFor(r.id,r),this.hitElem.set(r.id,r.element)', 'survivorApplyNativeSkillRank(this,r);r.element=this.elementFor(r.id,r),this.hitElem.set(r.id,r.element)'),
        ('return{v:1,savedAt:Date.now(),stage:this.stageId',
         'return{v:1,savedAt:Date.now(),stage:this.stageId,...(this.script.survivorExpeditionVersion===1?{survivorExpeditionVersion:1,survivorExpedition:this.script.survivorExpedition,survivorMeal:this.loadout?.survivorMeal,survivorMealChoice:this.loadout?.survivorMealChoice,survivorRolls:this.survivorRolls,survivorZenyClock:this.survivorZenyClock,raidDrops:this.raidDrops,bearTick:this.bearTick,capsuleUntil:this.capsuleUntil,capsuleBuffs:this.capsuleBuffs,capsuleLifeStep:this.capsuleLifeStep}:{}),...this.survivorLastCast?{survivorLastCast:{...this.survivorLastCast}}:{},...(!renewalAttackRecoveryReady(this)?{survivorAttackReadyAt:this.survivorAttackReadyAt}:{}),...(this.survivorSupportReadyAt>this.time?{survivorSupportReadyAt:this.survivorSupportReadyAt}:{}),...(this.runeState?{runeState:{...this.runeState}}:{}),...(this.survivorWeaponEndow?{survivorWeaponEndow:this.survivorWeaponEndow}:{}),...(this.survivorArmorEndow?{survivorArmorEndow:this.survivorArmorEndow}:{}),...(this.survivorActiveField?{survivorActiveField:this.survivorActiveField}:{}),...(this.survivorHindsightChoice?{survivorHindsightChoice:this.survivorHindsightChoice}:{}),survivorAttackElements:{spirit:this.survivorElementalSpirit,integration:this.survivorIntegration,fist:this.survivorFist,shape:this.survivorShape,crest:this.survivorCrest,enemyCrest:this.survivorEnemyCrest,fragment:this.survivorFragment,mado:this.survivorMado,wind:this.survivorMildWind,arrow:this.survivorArrowElement,converter:this.survivorConverterElement??""}'),
        ('(1-k.left/Math.max(.01,k.total)).toFixed(3)',
         '(Number.isFinite(k.left)?1-k.left/Math.max(.01,k.total):0).toFixed(3)'),
        ('M.querySelector(".bt").textContent=E?"":String(Math.ceil(k.left))',
         'M.querySelector(".bt").textContent=Number.isFinite(k.left)?(E?"":String(Math.ceil(k.left))):"",M.title=Number.isFinite(k.left)?"":"整場有效"'),
        ('this.events.onLevelUp(n&&"level"in n&&n.level.length?n.level:this.rollChoices())',
         'this.events.onLevelUp(survivorRestoredLevelChoices(this,n))'),
        ('get skillDeityOpen(){return!this.endless&&this.level>=Hu.level&&!this.runItems.skillDeity()}',
         'get skillDeityOpen(){return false}'),
        ('(i!=="deity"||Rs[r.item]||this.endless)&&this.runItems.slots.set',
         '(i!=="skill"&&(i!=="deity"||Rs[r.item]||this.endless))&&this.runItems.slots.set'),
        ('if(this.banished.has(t.id)||coffeeBlocksUpgrade(this,t.id))',
         'if(!survivorLevelCard(this,t.id)||this.banished.has(t.id)||coffeeBlocksUpgrade(this,t.id))'),
        ('if(this.banished.has(t)||coffeeBlocksUpgrade(this,t))',
         'if(!survivorAttackCard(t)||this.banished.has(t)||coffeeBlocksUpgrade(this,t))'),
        ('const s=this.buffValue("agiDex");t.agi*=1+s',
         'survivorRenewalStats(this,t);const s=this.buffValue("agiDex");t.agi*=1+s'),
        ('if(!s)e*=coffeeIncomingMultiplier(this.stats,t?.def?.id,element);',
         'if(!s){e*=survivorSongResistance(this.stats,element)*survivorProvidenceResistance(this.stats,element,renewalMonsterRecord(t,survivorMonsterCatalog,survivorMonsterMapping));'
         'e*=survivorSkinTemperMultiplier(this.stats,element,survivorNormal)*survivorFaithResistance(this.stats,element);if(t?.survivorProvoke?.until>this.time)e*=1+t.survivorProvoke.attack;if(survivorEsEffectActive(this,t,"ro_sl_ske"))e*=4;}'),
        ('damageEnemy(e,t,s){var M,E,$;s=coffeePrimaryHit(this,s);if(e.dead||e.removed||e.hiddenUntil>this.time)return;',
         'damageEnemy(e,t,s){var M,E,$;if(!this.survivorCanHit(e))return;s=coffeePrimaryHit(this,s);if(e.dead||e.removed||e.hiddenUntil>this.time)return;s=survivorBasicElementOverride(this,s);if(s.survivorFistRatio){s.survivorFistDouble=survivorSpellFistDouble(this);t=Math.max(1,Math.round(this.stats.matk*s.survivorFistRatio*s.survivorRunDamageRate));}if(!s.final&&!s.survivorSecondary&&s.src&&this.hiddenUntil>this.time)survivorEndHiding(this);const survivorAccuracy=survivorBasicAccuracy(this,e,t,s);if(survivorAccuracy?.landed===false){if(this.fxRoom?.())this.addFx(survivorCombatMessage("miss",e,50));return;}if(survivorAccuracy){s={...s,survivorCritical:survivorAccuracy.critical,survivorRightLanded:survivorAccuracy.rightLanded,element:survivorEndowedWeaponElement(this,s.element)};if(this.classDef.id==="gunslinger")t+=survivorGunslingerAttackBonus(this,e);t*=survivorAccuracy.profile.multiplier;s.survivorReactRate=survivorPoisonReactBoost(this,e,ge);t*=s.survivorReactRate;}t*=survivorKihopMultiplier(this,s);'),
        ('upgradeChoices(){const e=[];', 'upgradeChoices(hand=[]){const e=[];'),
        ('const s=t.rollUpgrade(this);s&&e.push', 'const s=survivorRollVariant(this,t,hand);s&&e.push'),
        ('this.banished.has(t.id)||coffeeBlocksUpgrade(this,t.id)',
         'this.banished.has(t.id)||survivorBanned(this,t.id)||coffeeBlocksUpgrade(this,t.id)'),
        ('this.banished.has(t)||coffeeBlocksUpgrade(this,t)',
         'this.banished.has(t)||survivorBanned(this,t)||coffeeBlocksUpgrade(this,t)'),
        ('!this.skillLevel(s)&&!this.banished.has(s)&&e.push',
         '!this.skillLevel(s)&&!this.banished.has(s)&&!survivorBanned(this,s)&&e.push'),
        ('return this.basicAttack&&Tj(this.basicAttack)&&e.push(this.basicAttack),coffeeDeities(this,e)',
         'return this.basicAttack&&Tj(this.basicAttack)&&e.push(this.basicAttack),coffeeDeities(this,e).filter(id=>!survivorBanned(this,id))'),
        ('rerollCard(e){if(', 'rerollCard(e,hand=[]){if('),
        ('const o=t.rollUpgrade(this);return o?', 'const o=survivorRollVariant(this,t,hand.filter(card=>card!==e));return o?'),
        ('a.rerollCard(c);', 'a.rerollCard(c,e);'),
        ('banishUpgrade(e){if(', 'banishUpgrade(e,hand=[]){if('),
        ('const i=t.rollTower(e.rarity,this);', 'const i=survivorRollVariant(this,t,hand.filter(card=>card!==e),e.rarity);'),
        ('const m=a.banishUpgrade(c);m&&(e[u]=m),n(e,m?[u]:[])',
         'const m=a.banishUpgrade(c,e);if(m){e[u]=m;survivorRefreshBannedCards(a,e)}n(e,m?[u]:[])'),
        ('const m=a.banishCard(c,e);m?e[u]=m:e.splice(u,1),e.length||',
         'a.banishCard(c,e);const m=e[u];e.length||'),
        ('choose(e){if(this.hand=null,e.id==="potion")',
         'choose(e){this.hand=null;if(e&&survivorLevelCard(this,e.id)&&survivorWithinAspectCaps(this,e)&&(!e.upgrade||survivorAllowedUpgrade(e.upgrade,this.weapons.find(w=>w.id===e.id)))){if(e.id==="potion")'),
        ('coffeePassiveLearn(this,e.id);this.pendingLevelUps--',
         'coffeePassiveLearn(this,e.id);}this.pendingLevelUps--'),
        ('onLevelUp:T=>{const q=W;if(q.autoPick)',
         'onLevelUp:T=>{const q=W;if(!T.length){queueMicrotask(()=>{if(W===q&&q.state===\"levelup\"&&q.pendingLevelUps>0){if(q.autoPick&&survivorCardRun(q)&&typeof survivorInspectAppend==="function")survivorInspectAppend(q,"技能",null,"沒有可選項目");q.choose(null);if(q.state!==\"levelup\")Ts()}});return}if(q.autoPick&&survivorCardRun(q)){survivorAutoLevel(q,T);return}if(q.autoPick)'),
        ('()=>{q.autoPick=!0,rf(),ve("skill-tip");',
         '()=>{q.autoPick=!0;if(survivorCardRun(q)){survivorUi.update({autoCards:true});'
         'survivorAutoLevel(q,q.hand?.level??T);return}rf(),ve("skill-tip");'),
        ('rerollDeck(e=[]){return this.perksLeft.reroll<=0?null:(this.perksLeft.reroll--,',
         'rerollDeck(e=[]){const free=survivorCardRun(this);return !free&&this.perksLeft.reroll<=0?null:(free||this.perksLeft.reroll--,'),
        ('if(this.perksLeft.reroll_card<=0||!this.canRerollCard(e))',
         'if(!survivorCardRun(this)&&this.perksLeft.reroll_card<=0||!this.canRerollCard(e))'),
        ('return n&&this.perksLeft.reroll_card--,n}banishCard',
         'return n&&!survivorCardRun(this)&&this.perksLeft.reroll_card--,n}banishCard'),
        ('if(this.perksLeft.banish<=0||e.id==="potion")return null;this.perksLeft.banish--,',
         'const free=survivorCardRun(this);if(!free&&this.perksLeft.banish<=0||e.id==="potion")return null;free||this.perksLeft.banish--,'),
        ('if(this.perksLeft.banish_up<=0||!this.canBanishUpgrade(e)||e.noBanUp)',
         'if(!survivorCardRun(this)&&this.perksLeft.banish_up<=0||!this.canBanishUpgrade(e)||e.noBanUp)'),
        ('return i?(this.perksLeft.banish_up--,',
         'return i?(survivorCardRun(this)||this.perksLeft.banish_up--,'),
        ('o=a.perksLeft,i=c=>(a.perksMax[c]??0)>0,r=i("reroll")',
         'o=survivorFreeCardActions(a),i=c=>(a.perksMax[c]??0)>0||o[c]===Infinity,r=i("reroll")'),
        ('${a.left!==void 0?`<small>${a.left}</small>`:""}',
         '${a.left!==void 0?`<small>${a.left===Infinity?"∞":a.left}</small>`:""}'),
        ('title:d("Elige esta y todas las siguientes cartas de habilidad al azar, sin parar la partida. Los cofres siguen a mano."),run:s',
         'title:survivorCardRun(a)?"依目前職業的技能設定自動選卡":'
         'd("Elige esta y todas las siguientes cartas de habilidad al azar, sin parar la partida. Los cofres siguen a mano."),run:s'),
        ('const k=["fx_angelwing","fx_angelfeather"],[M]=await Promise.all([Ta(Cn(a),a.look,Qs(a)),re.loadMap(m.map),re.loadSheets([...x,...k,...v?[Wo(oo(v))]:[]])]);',
         'const survivorVersion=!c&&!i&&(!n||typeof survivorParty!=="undefined"&&survivorParty?.active())&&(e?e.survivorExpeditionVersion===1:true)?1:0,survivorCustom=survivorVersion===1&&survivorExpedition?.customRaid===true&&survivorRaidFor(survivorExpedition)?.custom===true,survivorCombatLoadout={...yg(a,undefined,survivorCustom),survivorExpeditionVersion:survivorVersion,survivorExpedition},k=["fx_angelwing","fx_angelfeather"],[M]=await Promise.all([Ta(Cn(a),a.look,Qs(a)),re.loadMap(survivorExpedition?.sourceId?"terrain/"+survivorExpedition.sourceId:m.map),re.loadSheets([...x,...k,...survivorMapSheets(s,survivorExpedition),...(survivorExpedition?.finalId??survivorExpedition?.mvpId)?[survivorExpedition.finalId??survivorExpedition.mvpId]:[],...v?[Wo(oo(v))]:[]]),survivorPreloadCombatEffects(survivorCombatLoadout)]);'),
        ('new Is(Es,Oc(a),M,yg(a),E,s)', '(survivorCombatLoadout.survivorExpeditionVersion===1&&survivorExpedition?.sourceId&&!n&&!i&&!c&&!m.story&&!m.arena?survivorStartWithMeal(a,survivorCombatLoadout,e,()=>new Is(Es,Oc(a),M,survivorCombatLoadout,E,s)):new Is(Es,Oc(a),M,survivorCombatLoadout,E,s))'),
        ('e&&W.restore(e),e&&W.serverDrops', 'e?(survivorBindRunCards(W,a),W.restore(e)):capsuleStart(W),survivorApplyBattleOptions(W,retryTotals,a.id,e?.survivorAttackElements,retrySeconds),e&&W.serverDrops'),
        ('onSkillDeity:T=>{const q=W,j=WE(q.level);', 'onSkillDeity:T=>{const q=W,j=WE(q.level);if(survivorAutoDeity(q,T))return;'),
        ('if(j.autoChest){const B=N(T);', 'if(survivorAutoChest(j,T))return;if(j.autoChest){const B=N(T);'),
        ('R=()=>{j.autoChest=!0;const B=j.hand&&"chest"in j.hand?j.hand.chest:T,U=N(B);',
         'R=()=>{const B=j.hand&&"chest"in j.hand?j.hand.chest:T;'
         'if(survivorCardRun(j)){survivorUi.update({autoCards:true});j.autoPick=!0;survivorAutoChest(j,B);return}'
         'j.autoChest=!0;const U=N(B);'),
        ('return{banished:this.banishedItems,focused:this.focusedItems,useless:this.uselessItems()}',
         'return{banished:survivorChestBans(this),focused:this.focusedItems,useless:this.uselessItems()}'),
        ('rerollChest(e=[]){return this.perksLeft.reroll<=0?null:(this.perksLeft.reroll--,',
         'rerollChest(e=[]){const free=survivorCardRun(this);return !free&&this.perksLeft.reroll<=0?null:(free||this.perksLeft.reroll--,'),
        ('if(this.perksLeft.reroll_card<=0||!this.canRerollChestCard(e))',
         'if(!survivorCardRun(this)&&this.perksLeft.reroll_card<=0||!this.canRerollChestCard(e))'),
        ('return n&&this.perksLeft.reroll_card--,n}banishChestCard',
         'return n&&!survivorCardRun(this)&&this.perksLeft.reroll_card--,n}banishChestCard'),
        ('banishChestCard(e,t){return this.perksLeft.banish<=0?null:(this.perksLeft.banish--,',
         'banishChestCard(e,t){const free=survivorCardRun(this);return !free&&this.perksLeft.banish<=0?null:(free||this.perksLeft.banish--,'),
        ('i=a.perksLeft,r=u=>(a.perksMax[u]??0)>0,l=r("reroll")',
         'i=survivorFreeCardActions(a),r=u=>(a.perksMax[u]??0)>0||i[u]===Infinity,l=r("reroll")'),
        ('title:d("Elige este y todos los siguientes cofres al azar, sin parar la partida. Las habilidades siguen a mano."),run:n',
         'title:survivorCardRun(a)?"依目前職業的設定自動選技能與寶箱卡":'
         'd("Elige este y todos los siguientes cofres al azar, sin parar la partida. Las habilidades siguen a mano."),run:n'),
        ('WL(e.upgrade,o,n.countUnit(),n.speedKey(),n.durNote)',
         'survivorAspectPreview(a,n,e.upgrade)'),
        ('W.advance(u.deltaMS/1e3*(tr>0&&W.endless?lW(W):qc))', 'survivorForeground(W,u.deltaMS/1e3*(tr>0&&W.endless?lW(W):qc))'),
        ('rl.hidden&&rl.frames++;try{Ko?', 'if(document.hidden&&survivorNormalRun(W))return;rl.hidden&&rl.frames++;try{Ko?'),
        ('h(),f&&qe(d("Continuará...")', 'h(),survivorSettle(r,i,e||f),f&&qe(d("Continuará...")'),
    )
    for old, new in replacements:
        source = replace_once(source, old, new)

    # A single account wallet. Migrate the raw record in one write so reloading,
    # switching characters and importing legacy saves cannot re-credit points.
    source = replace_once(source, 'kafra:a.kafra??0,materials:', 'zeny:a.zeny??0,materials:')
    source = replace_once(source, 'kafra:0,materials:{},unlocks:[]', 'zeny:0,materials:{},unlocks:[]')
    start = source.index('function I7(a){')
    end = source.index('function TA(a){', start)
    source = source[:start] + 'function Xc(a,e,t=!1){return (t?"<b>"+e(a)+"</b>":e(a))+" Zeny"}' + source[end:]
    source = re.sub(r"\.kafra\b", ".zeny", source)
    source = source.replace("kafra:", "zeny:").replace("{kafra}", "{zeny}")
    source = replace_once(source, 'function Pt(){var t;const a=Lw(xa(Ir));if(a){', """function Pt(){var t;const a=Lw(xa(Ir));if(a){
      const moved=survivorMigrateSealed(a);
      if(survivorMigrateCash(a)||moved)jw(xa(Ir),a);
    """)
    source = replace_once(source, '${d("Comprar")} · ${Wn}</button>', '${d("Comprar")} · ${Wn} Zeny</button>')
    trade_start = source.index("function KU(a,e)")
    trade_end = source.index("const xo=a=>", trade_start)
    trade = source[trade_start:trade_end]
    if trade.count('Xc(v.zeny,fs)') != 2:
        raise ValueError("Unexpected ore shop balance references")
    trade = trade.replace('Xc(v.zeny,fs)', 'fs(v.zeny)+" Zeny"')
    trade = replace_once(trade, 'Xc(l.zeny,Wd)', 'Wd(l.zeny)+" Zeny"')
    trade = trade.replace('d("Puntos Kafra")', '"Zeny"').replace('d("{n} Puntos Kafra cada una",{n:fs(Vd(V))})', 'fs(Vd(V))+" Zeny／張"').replace('d("{n} Puntos Kafra cada una",{n:fs(Vd(_))})', 'fs(Vd(_))+" Zeny／張"')
    # Solo transactions must not use the legacy remote Kafra endpoints.
    trade = trade.replace("if(en())", "if(!survivorSolo&&en())")
    source = source[:trade_start] + trade + source[trade_end:]



    # Use the audited Renewal price table keyed by numeric item ID.
    source = "const survivorNpcPrices=" + json.dumps({str(row["Id"]): {"buy": row.get("Buy"), "sell": row.get("npcSell")} for row in equipment.values()}, separators=(",", ":")) + ";\n" + source
    source += """
function survivorNpcBasePrice(id,direction,fallback){
  const value=survivorNpcPrices[id]?.[direction];
  return Number.isSafeInteger(value)&&value>=0?value:fallback;
}
"""
    source = replace_once(source, 'function Kd(a){return $_(M_(Ae[a.itemId]),a,R5(Ae[a.itemId])??"weapon")}', 'function Kd(a){return survivorNpcBasePrice(a.itemId,"sell",$_(M_(Ae[a.itemId]),a,R5(Ae[a.itemId])??"weapon"))}')
    source = replace_once(source, 'function Vd(a){return GU(a)}', 'function Vd(a){return survivorNpcBasePrice(a,"sell",GU(a))}')
    source = replace_once(source, 'const M=hb[k],E=v.materials[k]??0', 'const M=survivorNpcBasePrice(k,"buy",hb[k]),E=v.materials[k]??0')
    source = replace_once(source, 'C=hb[M]*E', 'C=survivorNpcBasePrice(M,"buy",hb[M])*E')


    # Apply learned trade ranks only to the character opening the NPC shop.
    source = 'import {merchantNpcPrice} from "./survivor-ro-job-progress.mjs";\n' + source
    source += """
// Resolve the shared inventory once per shop session, including equipped cards.
function survivorTradeQuote(characterId){
  const character=st(characterId);
  if(!character)return price=>price;
  // Temporary equipment grants must never be written to permanent job progress.
  const rows=zo(character).flatMap(({inst})=>[survivorOriginalEquipment[inst.itemId],...(inst.cards??[]).map(id=>survivorOriginalCards[id])]);
  const grants=renewalCollectEquipmentSkills(rows).granted;
  return (price,direction)=>Number.isSafeInteger(price)&&price>=0?merchantNpcPrice(character,price,direction,grants):price;
}
function survivorTradePrice(characterId,price,direction){
  return survivorTradeQuote(characterId)(price,direction);
}
"""
    shop_start = source.index("function KU(a,e)")
    shop_end = source.index("const Rl=a=>", shop_start)
    shop = source[shop_start:shop_end]
    if shop.count("Kd(") != 5 or shop.count("Vd(") != 5:
        raise ValueError("Unexpected trade quote references")
    shop = shop.replace("Kd(", "tradeGear(").replace("Vd(", "tradeCard(")
    shop = replace_once(shop, 'function KU(a,e){', 'function KU(a,e){let priceFor=survivorTradeQuote(e);const tradeGear=item=>priceFor(Kd(item),"sell"),tradeCard=id=>priceFor(Vd(id),"sell");')
    shop = replace_once(shop, 'const M=survivorNpcBasePrice(k,"buy",hb[k]),', 'const M=survivorTradePrice(e,survivorNpcBasePrice(k,"buy",hb[k]),"buy"),')
    shop = replace_once(shop, 'C=survivorNpcBasePrice(M,"buy",hb[M])*E', 'C=survivorTradePrice(e,survivorNpcBasePrice(M,"buy",hb[M]),"buy")*E')
    shop = replace_once(shop, 'v.zeny>=M*C', 'zenyAvailable(v)>=M*C')
    shop = replace_once(shop, 'if($.zeny<C)return;', 'if(zenyAvailable($)<C)return;')
    shop = replace_once(shop, '$.zeny-=C,$.materials', 'if(!spendZeny($,C))return;$.materials')
    # Reuse the vendor's real price, card return and shared wallet paths.
    shop = replace_once(shop, 'function KU(a,e){', '''function KU(a,e,bag=false){
      const root=Xt("shop");
      root.classList.toggle("bag-sale",bag);
      root.querySelector(".ro-title").textContent=bag?"背包 · 批次販售":"礦石商人";
      const ruleButton=Xt("shop-rule");
      ruleButton.onclick=()=>survivorEditSaleRule(()=>{o.clear();i.clear();c()});
      const saleQualities=[...Ue,{name:"特殊"}];
      const saleQuality=item=>isCapsuleEquipment(item.itemId)?Ue.length:(item.quality??0);
      const qualityName=index=>index===1?"優良（罕見）":saleQualities[index].name;
      const qualityColor=index=>index===Ue.length?"#8256c8":ia(index);
    ''')
    shop = replace_once(shop, 'const k=v.inventory.filter(A=>Ae[A.itemId]&&(!e||!A.owner||A.owner===e)),M=Object.entries(v.cards)',
                        'const k=v.inventory.filter(A=>Ae[A.itemId]&&(!e||!A.owner||A.owner===e)&&!survivorKeepGear(A)),M=bag?[]:Object.entries(v.cards)')
    shop = replace_once(shop, 'for(const A of k)E.set(A.uid,En(A));',
                        '''for(const A of k){
                          E.set(A.uid,survivorGearCode(Ae[A.itemId]));
                          if(!x.has(A.uid)&&!(tradeGear(A)>0))x.set(A.uid,"不可販售");
                        }''')
    shop = replace_once(shop, 'T$.map(A=>', 'T$.filter(A=>!bag||A.id!=="cards").map(A=>')
    # Cards have no weapon/armor level. Keep them separate even in the combined sale view.
    shop = replace_once(shop, 'Tier:</span>', '裝備等級</span>')
    shop = replace_once(shop, 'C(((_=Zt[A])==null?void 0:_.tier)??1)', 'C(20)')
    shop = replace_once(shop, 'const _=((O=Zt[A])==null?void 0:O.tier)??1;', 'const _=20;')
    shop = replace_once(shop, 'data-t="${A}">${A} <small>', 'data-t="${A}">${survivorGearLabel(A)} <small>')
    shop = replace_once(shop, '${d("Marcar por calidad:")}', '按品質勾選')
    # Special is a sale selection only. Never change saved rarity or combat stats.
    shop = replace_once(shop, 'const j=Ue.map(()=>0),N=Ue.map(()=>0);', 'const j=saleQualities.map(()=>0),N=saleQualities.map(()=>0);')
    shop = replace_once(shop, 'const _=A.quality??0;j[_]++', 'const _=saleQuality(A);j[_]++')
    shop = replace_once(shop, '${Ue.map((A,_)=>', '${saleQualities.map((A,_)=>')
    shop = replace_once(shop, '(ne.quality??0)!==_', 'saleQuality(ne)!==_')
    shop = replace_once(shop, '${Ue[_].name}', '${qualityName(_)}')
    shop = replace_once(shop, 'const J=F.quality??0;', 'const J=saleQuality(F);')
    shop = replace_once(shop, '${Ue[J].name}', '${qualityName(J)}')
    shop = shop.replace('ia(_)', 'qualityColor(_)').replace('ia(J)', 'qualityColor(J)')
    shop = replace_once(shop, '${A.name} <small>${j[_]}', '${qualityName(_)} <small>${j[_]}')
    shop = replace_once(shop, '${d("Marcar todo")}', '${D&&R===D?"取消本頁":"全選符合裝備"}')
    shop = replace_once(shop, '${d("Desmarcar todo")}', '全部清除')
    shop = replace_once(shop, 'data-uid="${A.uid}"><img', 'data-uid="${A.uid}" aria-label="${Fn(ea(A))}" aria-pressed="${o.has(A.uid)}"><img')
    shop = replace_once(shop, 'return gl(_,F?', 'return gl(_,F==="不可販售"?"<div class=worn-note>此裝備無售價，不能販售。</div>":F?')
    shop = replace_once(shop, 'if(V)n=', 'if(V==="不可販售")n="此裝備無售價，不能販售。";else if(V)n=')
    shop = replace_once(shop, 'const G=l();Xt("shop-total")', '''const G=l();
      const tokenButton=Xt("shop-token");
      tokenButton.hidden=!v.zenyTokens;
      tokenButton.textContent="一億 Zeny 代幣 × "+(v.zenyTokens??0).toLocaleString()+" · 賣出 1 枚";
      tokenButton.onclick=()=>{
        const account=Pt();
        if(redeemZenyToken(account)){
          Yo(account);n="已賣出 1 枚代幣，獲得 100,000,000 Zeny。";c();
        }
      };
      ruleButton.textContent=survivorUi?.preferences.autoSellQuality===5?"一般裝備全賣 · 修改篩選":survivorUi?.preferences.autoSellQuality===4?"已隱藏保留裝備 · "+survivorRuleLabel(survivorUi.preferences.sellRule):"詞條保留設定";
      if(!n)Xt("shop-info").textContent="先選部位，再按品質或全選。切換部位會保留勾選，可跨部位出售。全選包含特殊裝備。穿戴中及受保護的裝備不會賣出。";
      Xt("shop-total")''')
    shop = replace_once(shop, 'ga(d("Vendedor de minerales"),d(v===1?', '''const selected=Pt().inventory.filter(item=>o.has(item.uid));
      const counts=new Map;
      for(const item of selected){
        const key=isCapsuleEquipment(item.itemId)?"特殊 · "+ea(item):qualityName(item.quality??0)+" · "+d(T$.find(group=>group.slots?.includes(Ae[item.itemId].slot)).name);
        counts.set(key,(counts.get(key)??0)+1);
      }
      const refined=selected.filter(item=>item.refine>0).length,slotted=selected.filter(item=>item.cards?.some(Boolean)).length;
      const breakdown=[...counts].map(([key,num])=>Fn(key)+" × "+num).join("、");
      const quote=r();
      ga("確認販售",d(v===1?''')
    shop = replace_once(shop, '+M+E,d("Vender"),()=>m(v)', '''+M+E+
      (selected.some(item=>isCapsuleEquipment(item.itemId))?"<p>包含特殊裝備，請確認要賣出的品項。</p>":"")+
      (breakdown?"<p style='max-height:26dvh;overflow:auto'>"+breakdown+"</p>":"")+
      (refined?"<p>含 "+refined+" 件精煉裝備。</p>":"")+
      (slotted?"<p>"+slotted+" 件裝備上的卡片會退回卡冊。</p>":""),
      "確認賣出",()=>{
        priceFor=survivorTradeQuote(e);
        const wallet=Pt(),worn=Zm();
        const valid=wallet.inventory.filter(item=>o.has(item.uid)&&!survivorKeepGear(item)&&!item.safe&&!worn.has(item.uid)&&(!item.owner||item.owner===e)&&Ae[item.itemId]&&tradeGear(item)>0);
        if(valid.length!==o.size||[...i].some(([key,num])=>!(wallet.cards[key]>=num))||quote!==r()||!Number.isSafeInteger(wallet.zeny+quote)){
          o.clear();i.clear();n="背包已變更，請重新選取。";c();return;
        }
        m(v);
      }''')
    shop = replace_once(shop, '${d(mb[k])}', '${mb[k]} · 單價 ${fs(M)} Zeny')
    shop = replace_once(shop, '${$(1)}${$(10)}', '${$(1)}${$(10)}${$(100)}')
    shop = replace_once(shop, 'll(),ve("shop")', 'll(),ve("shop"),a?.()')
    shop = replace_once(shop, 'y("sell"),gt("shop")', 'y(bag?"sell":"buy"),gt("shop")')
    source = replace_once(source, 'Se("cp-kafra").innerHTML=Xc(Ho(),xe=>xe.toLocaleString(d("es-ES")));',
                          '''Se("cp-kafra").textContent=Pt().zeny.toLocaleString()+" Zeny";
                          Se("solo-sell").onclick=()=>KU(()=>{t=st(a);J()},a,true);''')
    # Recompute offsets after editing the panel before the shop.
    shop_start = source.index("function KU(a,e){")
    shop_end = source.index("const Rl=a=>", shop_start)
    source = source[:shop_start] + shop + source[shop_end:]
    shutil.copyfile(ROOT / "scripts" / "survivor-ro-job-progress.mjs", bundle.parent / "survivor-ro-job-progress.mjs")
    shutil.copyfile(ROOT / "scripts" / "survivor-ro-skill-tree.mjs", bundle.parent / "survivor-ro-skill-tree.mjs")


    # Gunslinger skills require their actual weapon categories.
    source = replace_once(source, 'const t=k_.filter(l=>Ae[l]&&Ao(e,Ae[l]));',
                          'const t=[...new Set([...k_,13158,13160])].filter(l=>Ae[l]&&Ao(e,Ae[l]));')
    # Armory uses per-item prices, including the learned merchant discount.
    armory_start = source.index("function VU(a)")
    armory_end = source.index("const xo=a=>", armory_start)
    armory = source[armory_start:armory_end]
    armory = replace_once(armory, 'function VU(a){', 'function VU(a){const price=id=>survivorTradePrice(a,survivorNpcBasePrice(id,"buy",Ml),"buy");')
    armory = replace_once(armory, '<small>${d("Arma de inicio")}</small>',
                          '<small>${m===13158?"格林機槍":m===13160?"榴彈發射器":d("Arma de inicio")}</small>')
    armory = replace_once(armory, 'l.zeny<Ml', 'zenyAvailable(l)<price(m)')
    armory = replace_once(armory, 'Wd(Ml)} ${"Zeny"}</button>', 'Wd(price(m))} ${"Zeny"}</button>')
    armory = replace_once(armory, 'who:`<b>${Rl(e.name)}</b>`,price:`<b>${Wd(Ml)} ${"Zeny"}</b>`', 'who:`<b>${Rl(e.name)}</b>`,price:"依武器標示價格"')
    armory = replace_once(armory, 'price:`<b>${Wd(Ml)} ${"Zeny"}</b>`', 'price:`<b>${Wd(price(l))} Zeny</b>`')
    armory = replace_once(armory, 'Pt().zeny<Ml', 'zenyAvailable(Pt())<price(l)')
    armory = replace_once(armory, 'c.zeny-=Ml,c.inventory', 'if(!spendZeny(c,price(l)))return;c.inventory')
    source = source[:armory_start] + armory + source[armory_end:]


    # Strip tier-three challenge controls and discard their flags on new and resumed runs.
    source=replace_section(source,'const Br=[{key:"bossUp"', 'const wN=.2,', 'const Br=[];')
    source=replace_section(source,'function Cu(a){return(a.bossUp', 'function xN(a)', 'function Cu(){return 0}function kN(){return 0}')
    source=replace_once(source,'function Sn(a,e=!1){const t={...a};','function Sn(a,e=!1){const t=xN(a);')
    source=replace_once(source,'this.t3Loot=!this.endless&&xn(this.stageId)>=Oi','this.t3Loot=false')
    source=replace_section(source,',p=!n&&xn(e)>=Oi;for(const B of Br)', ';qe(d(n?"Subidas"', ',C=""')
    source=replace_section(source,'const U=document.querySelector("#npc-text .diff-t3")','for(const B of document.querySelectorAll("#npc-text .diff [data-bank]"))','};')
    source=replace_once(source, """,document.querySelector('#npc-text [data-out="drop"]').textContent=`×${Qe(Dr(o),2)}`""", "")

    # Normalize new games, saved preferences and restored sessions at the same boundary.
    source=replace_once(source,'t.easy!==void 0&&(t.easy=t.easy===1?1:0)','delete t.easy')
    source=replace_once(source,'...$N,easy:a.easy===1?1:0','...$N')
    source=replace_once(source,'this.mobHp=this.difficulty.easy===1?this.difficulty.hp*_2:this.difficulty.hp,this.mobDmg=this.difficulty.easy===1?this.difficulty.damage*_2:this.difficulty.damage','this.mobHp=this.difficulty.hp,this.mobDmg=this.difficulty.damage')
    source=replace_once(source,'xj(this.difficulty.easy!==1)','xj(true)')
    source=replace_once(source,'l=n.easy===1?` · ${d("Modo fácil")}`:""','l=""')
    source=replace_once(source,'o.easy=o.easy===1?1:0;','')
    source=replace_once(source,'bank:o.bank,easy:o.easy,pace:o.pace','bank:o.bank,pace:o.pace')
    source=replace_section(source,',y=`<div class="diff-bank"><span>${d("Modo")}',',C="";qe(d(n?"Subidas"',',y=g')
    source=replace_section(source,'for(const B of document.querySelectorAll("#npc-text .diff [data-easy]"))','for(const B of document.querySelectorAll("#npc-text .diff [data-bank]"))','')

    source=replace_once(source,'!ce&&!W&&re.releaseScene([Hf])','!ce&&!W&&prepareExpeditionAssets(re,Hf)')
    source=replace_once(source,'W||(re.releaseScene([m.map,Hf]),re.parkMap(Hf))',
                        'W||prepareExpeditionAssets(re,Hf,survivorExpedition?.sourceId?"terrain/"+survivorExpedition.sourceId:m.map,survivorExpedition?.sourceId)')
    source=replace_once(source,'healPlayer(e){const t=this.hp;', 'healPlayer(e){if(this.survivorCrest==="water2")e+=Math.floor(e/10);if(this.survivorRunes?.has(12728))e*=1.5;const t=this.hp;')
    source=replace_once(source,'d("quedan {n} s",{n:o})','Number.isFinite(o)?d("quedan {n} s",{n:o}):"整場有效"')
    source=replace_once(source,'l=t.text.split(" · ").map(c=>','l=survivorBuffDescription(a,t).split(" · ").map(c=>')
    source=replace_once(source,'function o4(a,e){','function o4(a,e){if(survivorRenewal[e]&&e!==a.basicAttack)return survivorBattleSkillTip(a,e);')
    # The original tooltip compares independent cooldown with a different legacy timer.
    start=source.index('const y=r.finalCooldown(a),p=1-y/')
    end=source.index('const x=c.count+',start)
    source=source[:start]+'m.push(...survivorTimingRows(a,r));'+source[end:]
    # A Renewal attack may reuse a projectile class without firing its native volleys.
    source=replace_once(source,'h=r.aspects(),m=[]','h=r.survivorCardAspects?r.upgradeAspects():r.aspects(),m=[]')
    source=replace_once(source,'const x=c.count+', 'const x=r.survivorCardAspects?0:c.count+')
    source=replace_once(source,'const T=r.up.targets+c.targets;',
        'const T=r.survivorCardAspects?(h.includes("targets")?survivorExtraTargetCount(r,a):0):r.up.targets+c.targets;')
    source=replace_once(source,'for(const k of this.cdEls){const M=(x=e.loadout)!=null&&x.missingWeapon?1:k.w.cdFraction();',
        'survivorRefreshTiming(e);for(const k of this.cdEls){const clock=survivorReadyClock(e,k.w),M=(x=e.loadout)!=null&&x.missingWeapon?1:clock.fraction;')
    source=replace_once(source,'const E=k.w.timer;k.txt.textContent=M>0&&E>=.95?String(Math.ceil(E)):""', 'const E=clock.left;k.txt.textContent=M>0&&E>0?(E<1?(Math.ceil(E*10)/10).toFixed(1):String(Math.ceil(E))):""')
    # Use the native per-rank cost, caps, save and refresh path for both input modes.
    source = replace_once(source,'let Ug=new Map;const zh=(I=0)=>{', 'let survivorBatch=1,Ug=new Map;const zh=(I=0)=>{')
    source = replace_once(source,'const Z=Se("cp-prim");Z.innerHTML=da.map', '''const Z=Se("cp-prim");
    const warning=Se("cp-budget-warning"),over=survivorFreeStats(t);
    warning.hidden=over>=0&&da.every(({id})=>t.stats[id]<=survivorStatCap(t));
    warning.textContent=warning.hidden?"":(over<0?"超額 "+(-over)+" 點":"超過目前職業上限 "+survivorStatCap(t))+"。已保留配點，暫停加點。可減點或免費重配。";
    const steps=Se("cp-batch");
    steps.value=String(survivorBatch);
    steps.onchange=()=>{survivorBatch=Number(steps.value);zh()};
    Z.innerHTML=da.map''')
    source = replace_once(source,'Ye=Pe<ul?lw(Pe):0;return`<div class="prim-row"', '''batch=survivorStatBatch(t,de,survivorBatch),Ye=batch.cost;return`<div class="prim-row"''')
    source = replace_once(source,'data-d="-1" ${Pe>el?"":"disabled"}>−</button>', 'data-d="-${batch.down}" ${batch.down?"":"disabled"}>−${survivorBatch>1&&batch.down?batch.down:""}</button>')
    source = replace_once(source,'data-d="1" ${bu(t.level,t.stats,de)?"":"disabled"}>+</button>', 'data-d="${batch.up}" ${batch.up?"":"disabled"}>+${survivorBatch>1&&batch.up?batch.up:""}</button>')
    source = replace_once(source,'${Ye?`${d("coste")} ${Ye}`:d("máx.")}', '${Ye?Ye+" 點":Pe>=survivorStatCap(t)?"已滿":"不足"}')
    source = replace_once(source,'Fh(le,Ge*10)', 'Fh(le,Math.sign(Ge)*10)')
    source += """
function survivorStatBatch(character,key,count){
  const stats={...character.stats},start=stats[key];
  let cost=0;
  while(stats[key]-start<count&&bu(character.level,stats,key)){
    cost+=lw(stats[key]);stats[key]++;
  }
  return {up:stats[key]-start,down:Math.min(count,start-el),cost};
}
"""
    # Render the canonical Renewal skill list in the existing character panel.
    source = 'import {renewalJobGrowth,upperRoutes,upperSkillTree,tierLevels,remainingJobPoints,adjustTrait,traitAllocation,traitBonuses,traitKeys,upperPromotion,promoteUpper,upperNames,progressionJob,availableRebirths,routeRecords,advancedNames,advancedActive,canRebirth,rebirth,learnJobSkill,resetJobSkills,saveCurrentJob,inheritedSkills,switchJob,canSwitchJob,firstJobs,secondParents,plagiarismRank,selectPlagiarism,oreRefineRate} from "./survivor-ro-job-progress.mjs";\nconst survivorSkillTree=' + (ROOT / "scripts" / "survivor-ro-skill-tree.json").read_text(encoding="utf-8").strip() + ";\n" + source
    source = replace_once(source, 'Uh=()=>{const I=Se("cp-trees"),P=', 'Uh=()=>{if(survivorSolo&&survivorSkillTree.jobs[t.job]){survivorRenderSkillTree(t,next=>{const changed=t.job!==next.job||!!t.advanced!==!!next.advanced||t.emperor!==next.emperor||t.rebirthJob!==next.rebirthJob;if(changed)runeBindPreviousJob(t);Object.assign(t,next);n();if(changed){coffeeUseJob(t.job);ve("charpanel");e.onBack();return}Ja()});return}const I=Se("cp-trees"),P=')
    source += """
function survivorTreeEffect(id,rank){
  return (rank>0?"":"Lv.1 預覽　")+survivorRenewalDescription(id,Math.max(1,rank));
}
function survivorRenderSkillTree(character,save){
  const root=Se("cp-trees"), tree=survivorHighTree(character), job=progressionJob(character), current=tree.jobs[job], progress=saveCurrentJob(character);
  // Rebuilding the tree can move rows above the clicked skill (prerequisites,
  // support choices, cost text). Anchor the actual button, not the old scrollTop.
  const lastSupport=root.querySelector(":scope > details[data-support-area]");
  const supportOpen=lastSupport?.open??true;
  let customSupport=lastSupport?.dataset.supportArea==="custom";
  function saveAt(next,button){
    const y=button.getBoundingClientRect().top,action=button.dataset.skillAction;
    const focused=document.activeElement===button;
    const scroll=[];
    for(let node=root;node;node=node.parentElement){
      if(node.scrollHeight>node.clientHeight&&/auto|scroll/.test(getComputedStyle(node).overflowY))scroll.push(node);
    }
    save(next);
    const anchor=Array.from(root.querySelectorAll("[data-skill-action]")).find(el=>el.dataset.skillAction===action);
    if(!anchor)return;
    if(focused&&!anchor.disabled)anchor.focus({preventScroll:true});
    for(const node of scroll){
      const delta=anchor.getBoundingClientRect().top-y;
      if(Math.abs(delta)<.5)break;
      // The game scales the panel to fit the viewport. Convert screen
      // pixels to the scroll container's layout pixels.
      const scale=node.getBoundingClientRect().height/node.offsetHeight;
      node.scrollTop+=delta/(scale||1);
    }
  }
  root.replaceChildren();root.style.display="flex";root.style.flexDirection="column";root.style.alignItems="stretch";root.style.gap="10px";
  const jobs=document.createElement("div");jobs.className="ro-jobs";
  const normal=character.advanced?(character.jobProgress??{}):progress;
  const records=routeRecords(character);
  const valueFor=(id,route)=>route?(route===character.rebirthJob?"high:":"high:"+route+":")+id:id;
  const selection=()=>{
    const parts=selectedJob.split(":"),advanced=parts[0]==="high",target=parts.at(-1);
    const route=advanced?(parts.length===3?parts[1]:character.rebirthJob):null;
    return {advanced,target,route,p:advanced?records[route]:normal};
  };
  const normalName=id=>id==="super_novice"?"超級初學者":id==="star_emperor"?"拳皇":La(_e(id),character.look.gender);
  const jobName=id=>character.advanced?advancedNames[id]:normalName(id);
  const active=(character.advanced?"high:":"")+job;
  let selectedJob=active;
  const choices=[],picker=document.createElement("div"),caption=document.createElement("button");
  const dialog=document.createElement("dialog"),bar=document.createElement("div"),close=document.createElement("button");
  dialog.className="job-dialog";dialog.setAttribute("aria-label","切換職業");
  bar.className="job-bar";bar.textContent="切換職業";
  close.type="button";close.textContent="關閉";close.onclick=()=>dialog.close();bar.append(close);
  caption.type="button";caption.className="job-launch";caption.setAttribute("aria-haspopup","dialog");
  picker.className="job-picker";
  const search=document.createElement("input"),filters=document.createElement("div"),grid=document.createElement("div");
  search.type="search";search.placeholder="搜尋職業或路線";search.setAttribute("aria-label",search.placeholder);
  filters.className="job-filters";grid.className="job-grid";
  picker.append(caption,dialog);dialog.append(bar,filters,search,grid);
  const change=document.createElement("button");change.className="ro-btn";change.textContent="轉職";
  const detail=document.createElement("div");detail.className="ro-job-path";detail.setAttribute("aria-live","polite");
  const routes=id=>Object.keys(secondParents).filter(target=>secondParents[target]===id&&
    (normal[target]||!(target==="bard"&&character.look.gender==="f"||target==="dancer"&&character.look.gender==="m")));

  const update=()=>{
    const {advanced,target,route,p}=selection();
    if(target==="star_emperor"){
      change.disabled=active===target||!normal.star_emperor;
      change.textContent=active===target?"目前職業":normal.star_emperor?"轉職":"未解鎖";

      detail.textContent="跆拳少年 → 拳聖 → 拳皇 → 天帝　拳聖 Base 99、Job 50 可進階拳皇。拳皇 Base 200、Job 70 可進階天帝。";
      return;
    }
    const base=secondParents[target]??target;
    const name=advanced?id=>advancedNames[id]:normalName;
    const children=advanced?[route]:routes(base);
    const firstPromotion=secondParents[target]&&!p[target];
    const need=advanced?50:40,unlocked=!firstPromotion&&canSwitchJob(target,p,advanced,character.look.gender),lv=p[base]?.level??0;
    change.disabled=selectedJob===active||!unlocked;
    change.textContent=selectedJob===active?"目前職業":unlocked?"切換":lv>=need?"找轉職天使":"未解鎖";
    const label=document.createElement("strong"),hint=document.createElement("span");
    label.textContent=[name(base),children.map(name).join(" ／ ")].filter(Boolean).join(" → ");
    hint.textContent=(advanced?"轉生職業 · 素質點 +52　":"")+(children.length?"二轉條件　"+name(base)+" Job Lv."+need+"　·　"+(lv>=need?"已達成":"目前 Lv."+lv+"，還差 "+(need-lv)+" 級"):"無前置職業限制");
    if(target==="druid")hint.textContent="可直接切換。Base 99、Job 70 轉 Karnos，Base 200、Job 70 轉 Alitea。";
    if(target==="summoner")hint.textContent="杜蘭族可直接切換。Base 200、Job 60 可進階魂靈師。";
    if(target==="soul_linker")hint.textContent+="。悟靈士 Base 99、Job 50 可進階獵靈士，再於 Base 200、Job 70 進階契靈士。";
    if(target==="super_novice")hint.textContent="可直接切換。Base 99、Job 99 轉進階超級初學者，Base 200、Job 70 轉終極初學者。";
    if(target==="ninja")hint.textContent="Base 99、Job 70 轉"+(character.look.gender==="f"?"朧，Base 200、Job 70 轉疾風忍者。":"影狼，Base 200、Job 70 轉流浪忍者。");
    if(advanced)hint.textContent+="　進階二轉 Base 99、Job 70 可辦理三轉。三轉 Base 200、Job 70 可辦理四轉。";
    if(firstPromotion)hint.textContent+="　請用對應一轉職業找轉職天使。";
    detail.replaceChildren(label,hint);
    if(children.length){
      const meter=document.createElement("progress");meter.max=need;meter.value=lv;meter.setAttribute("aria-label",name(base)+" 職業等級");
      detail.append(meter);
    }
  };
  const groupFor=(base,targets,advanced,route)=>{
    const p=advanced?records[route]:normal,name=advanced?id=>advancedNames[id]:normalName;
    for(const target of targets){
      const key=valueFor(target,route),current=key===active,record=p[target];
      const title=upperNames[current?character.upperJob:record?.upperJob]??name(target);
      const ready=current||((!secondParents[target]||!!record)&&canSwitchJob(target,p,advanced,character.look.gender));
      const family=advanced?advancedNames[route]+"路線":name(base)+"系";
      const status=current?"目前":ready?(record?"Job "+record.level:"可切換"):target==="star_emperor"?"需拳聖 99 / 50":(p[base]?.level??0)>=(advanced?50:40)?"找轉職天使":"需 "+name(base)+" "+(advanced?50:40);
      const line=route??(target==="star_emperor"?"star_gladiator":target);
      const level=current?character.jobLevel:record?.level;
      choices.push({key,current,ready,title,family,status,line,base,target,advanced,level,terms:[title,family,name(target),normalName(base),normalName(target),...(upperRoutes[line]??[]).map(id=>upperNames[id])].join(" ")});
    }
  };
  // Keep the same family order after rebirth and promotion.
  for(const base of firstJobs){
    const children=routes(base);
    groupFor(base,[base,...children,...(base==="taekwon"?["star_emperor"]:[])],false);
    for(const route of children)if(records[route])groupFor(base,[base,route],true,route);
  }
  const highest=new Map();
  for(const c of choices){
    if(!c.ready||c.advanced&&c.target===c.base)continue;
    if(c.target===c.base&&choices.some(other=>other.base===c.base&&other.target!==c.base&&other.ready))continue;
    highest.set(c.line,c);
  }
  for(const c of choices)c.mode=!c.ready?"locked":highest.get(c.line)===c?"ready":"lower";
  choices.sort((a,b)=>firstJobs.indexOf(a.base)-firstJobs.indexOf(b.base)||
    routes(a.base).indexOf(a.line)-routes(b.base).indexOf(b.line));
  let mode="ready";
  const renderJobs=()=>{
    const query=search.value.trim().toLowerCase();
    const matches=choices.filter(c=>c.terms.toLowerCase().includes(query));
    const shown=matches.filter(c=>c.mode===mode);
    for(const button of filters.children)button.setAttribute("aria-pressed",String(button.dataset.mode===mode));
    grid.replaceChildren();
    for(const c of shown){
      const button=document.createElement("button"),name=document.createElement("strong"),meta=document.createElement("small");
      button.type="button";button.dataset.job=c.key;button.setAttribute("aria-pressed",String(c.key===selectedJob));
      name.textContent=c.title+(c.current?"（目前）":"");
      meta.textContent=c.ready?(mode==="lower"?c.family+" · ":"")+(c.level?"Job Lv."+c.level:"可直接切換"):c.status;
      const parent=c.mode==="locked"&&!c.advanced&&secondParents[c.target]&&choices.find(o=>o.key===c.base&&o.ready);
      if(parent){
        const goal=upperNames[upperRoutes[c.target]?.[1]];
        if(goal)name.textContent+=" → "+goal;
        meta.textContent=parent.current?c.status:"切換至"+parent.title+" →";
      }
      button.append(name,meta);
      button.onclick=()=>{
        const next=parent&&!parent.current?parent:c;
        selectedJob=next.key;
        update();
        detail.style.display="grid";
        if(parent&&!parent.current)detail.textContent="先切換至"+parent.title+"，再找轉職天使轉為"+c.title+"。";
        change.style.display="block";
        if(!change.disabled)change.textContent="切換至"+next.title;
        for(const node of grid.children)node.setAttribute("aria-pressed",String(node===button));
      };
      grid.append(button);
    }
    if(!shown.length)grid.textContent=matches.length?"此分類無結果，請切換分頁":query?"查無符合的職業":"目前沒有符合的職業";
  };
  for(const [id,label] of [["ready","快速切換"],["lower","其他職階"],["locked","轉職"]]){
    const button=document.createElement("button");button.type="button";button.dataset.mode=id;button.textContent=label;
    filters.append(button);
  }

  const currentTitle=choices.find(c=>c.current)?.title??jobName(job);
  caption.textContent="切換職業";
  const currentLabel=document.createElement("strong");
  currentLabel.className="job-current";
  currentLabel.textContent=currentTitle+" · Job Lv."+character.jobLevel;
  const clearChoice=()=>{selectedJob=active;detail.style.display=change.style.display="none";renderJobs()};
  caption.onclick=()=>{mode="ready";search.value="";clearChoice();dialog.showModal()};
  search.oninput=clearChoice;
  for(const button of filters.children)button.onclick=()=>{mode=button.dataset.mode;clearChoice()};
  dialog.append(detail,change);
  change.onclick=()=>{
    if(selectedJob===active)return;
    const {advanced,target,route,p}=selection();
    if(secondParents[target]&&!p[target])return;
    const next=switchJob(character,target,advanced,route);if(!next)return;
    next.talents={};
    survivorCleanEquipment(next);
    if(!p[target]?.equipment)rC(next);
    dialog.close();save(next);
  };
  change.classList.add("job-apply");
  dialog.addEventListener("close",()=>caption.focus({preventScroll:true}));
  jobs.append(currentLabel,picker);root.append(jobs);
  if(job==="druid")drPanel(root,character,save);
  const supportSection=document.createElement("details");supportSection.open=supportOpen;
  const supportTitle=document.createElement("summary");supportTitle.textContent="輔助技能攜帶設定";supportTitle.style.fontWeight="bold";supportSection.append(supportTitle);
  const supportHelp=document.createElement("p"),supportPanel=document.createElement("div"),supportList=document.createElement("ol"),supportReset=document.createElement("button");
  supportList.style.padding="0";supportList.style.listStyle="none";supportReset.type="button";supportReset.className="ro-btn small";
  const supportArea=document.createElement("div");
  supportArea.className="solo-support-area";
  supportArea.setAttribute("role","group");supportArea.setAttribute("aria-label","編輯輔助技能的區域");
  supportPanel.append(supportList);supportSection.append(supportArea,supportHelp,supportPanel,supportReset);root.append(supportSection);
  const renderSupport=()=>{
    supportSection.dataset.supportArea=customSupport?"custom":"normal";
    for(const button of supportArea.children)button.setAttribute("aria-pressed",String(button.dataset.area===supportSection.dataset.supportArea));
    supportList.replaceChildren();supportPanel.hidden=supportReset.hidden=true;
    survivorRenderSupportOptions(character,null,supportHelp,supportPanel,supportList,supportReset,renderSupport,customSupport);
    supportTitle.textContent="輔助技能攜帶設定 · "+(customSupport?"自創":"普通")+(supportHelp.querySelector("strong")?" ⚠ 演奏衝突，請確認":"");
  };
  for(const [area,label] of [["normal","普通"],["custom","自創"]]){
    const button=document.createElement("button");
    button.type="button";button.dataset.area=area;button.textContent=label;
    button.onclick=()=>{customSupport=area==="custom";renderSupport()};
    supportArea.append(button);
  }
  renderSupport();

  Se("cp-reset").closest(".cp-reset-row").classList.add("hidden");
  Se("cp-spec-reset").classList.add("hidden");
  const learned=inheritedSkills(character,tree);
  survivorConsumablePanel(root,character,learned,save);
  const remaining=remainingJobPoints(tree,job,progress),pools={};
  tierLevels(progress[job],pools);
  const owners=[...new Set([...current.inherits,job])];
  const keys=[...owners,...Object.keys(pools).reverse()];
  const poolName=id=>upperNames[id]??jobName(id);
  const balance=id=>poolName(id)+" "+remaining[id]+" 點";
  const summary=Se("cp-points");
  summary.textContent="剩餘技能點　"+keys.map(k=>remaining[k]).join(" ／ ");
  summary.title=keys.map(balance).join(" ／ ");
  summary.classList.toggle("none",!keys.some(k=>remaining[k]>0));
  const pointSummary=document.createElement("div");
  pointSummary.style.cssText="padding:8px 12px;background:#edf4ff;border-radius:8px;color:#244980;line-height:1.7";
  pointSummary.textContent="各職業技能點分開使用　"+summary.title;
  root.append(pointSummary);
  const copyControls=new Map();
  if(character.job==="rogue"&&learned.ro_rg_plagiarism){
    const section=document.createElement("fieldset");
    section.className="ro-copy-skills";
    section.style.cssText="display:grid;gap:10px;padding:12px 16px;border:1px solid #a9bfe8;border-radius:12px;background:#f2f6ff;color:#263e76";
    const title=document.createElement("legend");
    title.textContent="技能複製與普攻觸發";title.style.fontWeight="bold";section.append(title);
    const pick=(label,entries,value,onChange)=>{
      const row=document.createElement("label"),select=document.createElement("select");
      row.style.cssText="display:flex;flex-wrap:wrap;align-items:center;gap:8px";
      select.style.cssText="flex:1;min-width:150px;padding:6px;border:1px solid #a9bfe8;border-radius:6px";
      select.setAttribute("aria-label",label);
      for(const [id,name] of entries)select.add(new Option(name,id));
      select.value=value??"";if(select.selectedIndex<0)select.selectedIndex=0;
      select.disabled=entries.length<2;
      select.onchange=()=>onChange(select.value||null);
      row.append(label,select);section.append(row);
      const skillId={"抄襲":"ro_rg_plagiarism","繁殖":"ro_sc_reproduce","自動魅影唸咒":"ro_sc_autoshadowspell"}[label];
      copyControls.set(skillId,()=>{
        const inline=select.cloneNode(true);
        inline.value=select.value;
        inline.setAttribute("aria-label",label+"技能選擇");
        inline.style.cssText="display:block;width:100%;max-width:360px;min-width:0;padding:7px;border:1px solid #799de8;border-radius:7px;background:#fff;color:#193a82;font-size:14px";
        inline.onchange=()=>onChange(inline.value||null);
        const field=document.createElement("label");
        field.style.cssText="display:block;margin-top:6px;font-weight:bold;color:#2651ad";
        field.append(label==="自動魅影唸咒"?"選擇普攻觸發法術":"選擇"+label+"技能",inline);
        return field;
      });
    };
    const copies=rankOf=>[["","不攜帶"],...Object.entries(survivorRenewal).flatMap(([id,s])=>{
      const rank=rankOf(character,id);
      return rank?[[id,s.name+" · 記憶 Lv."+rank]]:[];
    })];
    pick("抄襲",copies(survivorCombatCopyRank),character.plagiarismSkill,id=>{
      const next=selectPlagiarism(character,id,survivorRenewal);
      if(next){if(id&&id===next.reproduceSkill)next.reproduceSkill=null;save(next)}
    });
    if(character.upperJob&&learned.ro_sc_reproduce)
      pick("繁殖",copies(survivorReproduceRank),character.reproduceSkill,id=>save({...character,reproduceSkill:id}));
    if(character.upperJob&&learned.ro_sc_autoshadowspell){
      const choices=survivorShadowOptions(character),r=learned.ro_sc_autoshadowspell;
      pick("自動魅影唸咒",choices.length?choices.map(o=>[o.id,o.slot+" · "+survivorRenewal[o.id].name+" · 記憶 Lv."+o.memoryRank+" · 自詠 Lv."+o.rank]):[["","尚無可觸發的法術"]],character.shadowSpellSkill,id=>save({...character,shadowSpellSkill:id}));
      const hint=document.createElement("small");
      hint.textContent=choices.length?"啟用輔助技能後，普攻命中有 "+(r===10?15:30-2*r)+"% 機率自詠選定的一、二轉法術。自詠沿用普攻的傷害與範圍強化。":"限可自詠的一、二轉法術，例如火箭術。繁殖的毀滅彗星只能主動施放。";
      section.append(hint);
    }
    root.insertBefore(section,supportSection);
  }
  if(job==="star_emperor"){
    const info=document.createElement("strong");info.textContent=Ju(character)+" · Job "+character.jobLevel+" / "+Wi(character)+"　繼承跆拳少年與拳聖技能，不加轉生素質點。請在輔助技能勾選所需姿態，優先使用宇宙姿態，否則依輔助順位擇一。";
    root.append(info);
  }
  if(advancedActive(character)){
    const banner=document.createElement("strong");banner.textContent=Ju(character)+" · Job "+character.jobLevel+" / "+Wi(character)+" · 額外素質點 +52";
    root.append(banner);
  }
  const hint=document.createElement("small");
  hint.textContent="額外技能滿足前置後自動學滿，不耗技能點。按「＋」可自動補齊一般技能的前置。延遲與詠唱顯示基礎時間，未計入裝備與戰鬥效果。";
  root.append(hint);
  const name=row=>row.name??survivorSkillCatalog.renewal[row.id]?.name??survivorSkillCatalog.ported[row.id]?.name??survivorLegacySkillNames[row.id]??row.key;
  const allRows=Object.values(tree.jobs).flatMap(entry=>entry.skills);
  const collapsed=root.survivorCollapsed??=new Set();
  function section(key,title){
    const block=document.createElement("details"),heading=document.createElement("summary");
    block.dataset.skillGroup=key;
    heading.textContent=title;
    heading.style.cssText="cursor:pointer;font-weight:bold;padding:8px 0";
    block.open=!collapsed.has(key);
    block.ontoggle=()=>{if(block.isConnected)block.open?collapsed.delete(key):collapsed.add(key)};
    const list=document.createElement("div");list.style.display="grid";list.style.gap="6px";
    const reset=resetJobSkills(tree,character,key);
    const toolbar=document.createElement("div"),button=document.createElement("button"),note=document.createElement("small");
    toolbar.className="skill-refund";
    button.type="button";button.className="ro-btn small";button.textContent="重置本職階";
    button.dataset.skillAction="reset:"+key;
    button.setAttribute("aria-label","重置"+poolName(key)+"技能");
    button.disabled=!reset?.refunded;
    note.textContent=(reset?.refunded?"可退還 "+reset.refunded+" 點":"無可退還點數")+(reset?.retained?" · 保留其他職階所需前置 "+reset.retained+" 點":"");
    button.onclick=()=>{if(reset?.refunded)saveAt(reset.next,button)};
    toolbar.append(note,button);
    block.append(heading,toolbar,list);root.append(block);
    return list;
  }
  for(const owner of owners){
    let list=section(owner,jobName(owner)+(owner===job?"":"（繼承）")+" · 剩餘 "+remaining[owner]+" 點");
    let group=2;
    for(const row of [...tree.jobs[owner].skills].sort((a,b)=>(a.tier??2)-(b.tier??2))){
      if(row.tier>group){
        group=row.tier;
        list=section(row.owner,upperNames[row.owner]+" · Job "+pools[row.owner]+" · 剩餘 "+remaining[row.owner]+" 點");
      }
      const rank=row.automatic?(learned[row.id]??0):(progress[owner]?.skills?.[row.id]??0);
      const line=document.createElement("div");line.className="ore-row";line.dataset.skillKey=row.key;
      const head=document.createElement("div");head.className="sv-skill-head";
      const src=re.icons.get(we[row.id]?.icon);
      if(src){const icon=document.createElement("img");icon.src=src;icon.alt="";head.append(icon)}
      const title=document.createElement("strong"),level=document.createElement("span");
      title.textContent=name(row);
      level.textContent="Lv "+rank+"/"+row.max;
      head.append(title,level);
      const effect=document.createElement("small");
      effect.className="survivor-tree-effect";
      effect.textContent=survivorTreeEffect(row.id,rank);
      line.append(head,effect);
      const timing=survivorBaseSkillTiming(row.id,Math.max(1,rank));
      if(timing)line.append(survivorSkillTimePanel(timing));
      const details=document.createElement("div");details.className="sv-skill-requirements";
      line.append(details);
      const req=Object.entries(row.requires).map(([key,lv])=>name(allRows.find(r=>r.key===key)??{key})+" Lv"+lv);
      if(row.jobLevel)req.push("Job Lv."+row.jobLevel);
      if(req.length){const small=document.createElement("small");small.textContent="前置："+req.join("、");details.append(small)}
      if(copyControls.has(row.id))details.append(copyControls.get(row.id)());
      if(row.automatic){
        const tag=document.createElement("small");tag.style.color=rank?"#12643e":"#715014";
        tag.textContent=rank?"已自動學滿 · 免點":"前置達成後自動學習 · 免點";
        details.append(tag);list.append(line);continue;
      }
      for(const [delta,caption] of [[-1,"−"],[1,"+"]]){
        const button=document.createElement("button");button.className="ro-btn small";button.textContent=caption;
        const next=learnJobSkill(tree,character,row.key,rank+delta,true);
        button.setAttribute("aria-label",(delta>0?"增加":"減少")+name(row)+"等級");
        if(next&&delta>0&&req.length){
          const costs=[],after=remainingJobPoints(tree,job,saveCurrentJob(next));
          for(const id of keys){
            const used=remaining[id]-after[id];
            if(used>0)costs.push(poolName(id)+" "+used+" 點");
          }
          const note=document.createElement("small");note.style.display="block";
          note.textContent="本次消耗："+costs.join("、");details.append(note);
        }
        button.dataset.skillAction=owner+":"+row.key+":"+delta;
        button.disabled=!next;button.onclick=()=>{if(next)saveAt(next,button)};head.append(button);
      }
      list.append(line);
    }
  }
}
"""

    source = replace_once(source, 'function cC(a){return _e(a.job).mount==="peco"&&(a.talents[DL(a.job)]??0)>0}',
                          'function cC(a){return _e(a.job).mount==="peco"&&survivorRidingLearned(a)}')
    # Remove native talent, job damage, weapon haste and reach modifiers entirely.
    source = replace_section(source, 'const l=i.reduce((v,x)=>v*(lI[x]??1),1);', 'const c=(y=zo(a).find', '')
    source = replace_section(source, 'for(const[v,x]of Object.entries(a.talents)){const k=It[v];', 'let survivorArmorRefineTotal=0;', '')
    source = replace_once(source,'get maxSkills(){return GE(this.classDef.rank)}','get maxSkills(){return Math.max(GE(this.classDef.rank),this.slots?.length??0)}')
    source = replace_once(source, 'function coffeeEligible(g){return [...new Set([...survivorEligibleSkills(g),...Object.keys(g.loadout?.survivorAttackRanks??{})])].filter(survivorAttackCard)}', 'function coffeeEligible(g){return Object.keys(g.loadout?.survivorAttackRanks??{}).filter(survivorAttackCard)}')


    source = replace_once(source, 'function Yo(a){KI(a.inventory)', 'function Yo(a){bankSurplusZeny(a);KI(a.inventory)')
    # Keep the counter in the same account write as cards, including recovered runs.
    source = replace_once(source, 'const s={inventory:a.inventory??[],cards:a.cards??{},zeny:',
                          'const s={inventory:a.inventory??[],cards:a.cards??{},mvpPity:a.mvpPity??{},mvpCapsules:a.mvpCapsules??0,...(a.raidMaterials?{raidMaterials:a.raidMaterials}:{}),...(a.customPerks?{customPerks:a.customPerks}:{}),...(a.customRunes?{customRunes:a.customRunes}:{}),...(a.capsuleState?{capsuleState:a.capsuleState}:{}),...(a.offline?{offline:a.offline}:{}),...(a.zenyTokens?{zenyTokens:a.zenyTokens}:{}),...(a.redeemedCash?{redeemedCash:a.redeemedCash}:{}),zeny:')
    source = replace_once(source, 'Yo({...Pt(),inventory:a.inventory,cards:a.cards})',
                          'Yo({...Pt(),inventory:a.inventory,cards:a.cards,...runPity})')
    source = replace_once(source, 'for(const c of e.cards)a.cards[c]=',
                          'const runPity=survivorSettleMvpCards(a,e);for(const c of e.cards)a.cards[c]=')

    # The tower does not dispatch hit callbacks. Refresh from live HP after each frame.
    source = replace_once(source, 'const e=this.game,t=performance.now();this.minimap.update', 'const e=this.game,t=performance.now();if(e.bosses?.length||this.bossList.length)this.bosses(e.bosses??[]);this.minimap.update')
    source = replace_once(source, 'const s=Math.max(0,e.hp/e.maxHp);if(Math.abs(s-t.frac)>.002)', 'const s=survivorBossFraction(e);if(e.def.boss?s!==t.frac:Math.abs(s-t.frac)>.002)')
    source = replace_once(source, 's[n]&&o&&(s[n].style.width=`${Math.max(0,o.hp/o.maxHp*100)}%`)', 'if(s[n]&&o){const value=survivorBossFraction(o);if(s[n].hpFraction!==value){s[n].hpFraction=value;s[n].style.width=value*100+"%"}}')
    # Current equipment stays selected while browsing candidates.
    source = replace_section(source, ',T=I=>{const{gain:P,lose:X}=B7(', ';let q=null,j=null;const N=', '')
    source = replace_once(source, ',Z=N(),ae=q?Z.find(Ye=>Ye.g.uid===q):void 0;let pe=', ';let pe=')
    # Inventory and hover share Am() with the worn view. Only inventory allows socket edits.
    source = replace_section(source, 'function Am(a){var t;', 'function LM(a)', '')
    source = replace_section(source, '${a.cards.length?`<div class="muted">${d("Cartas")}: ${r.length?', '${e}`}function rd(', '')
    source = replace_once(source,'${R7(survivorCardLines(a))}', '${survivorCardEffectRows(a)}')
    source = replace_once(source,'${g(survivorCardLines(oe))}', '<div class="card-detail-lines">${survivorCardEffectRows(oe)}</div>')
    source = replace_once(source,'${wn(survivorCardLines(Ce)).join(" · ")}','${survivorCardEffectRows(Ce)}')
    source = replace_once(source, 'const s=Mi;a.onmousemove=', 'const s=Mi;survivorTipScroll(a,s,()=>d0);a.onmousemove=')
    source = replace_once(source, 's.innerHTML=h,s.classList.remove("hidden")}const i=Xi()', 's.innerHTML=h,s.classList.remove("hidden"),s.scrollTop=0,s.style.maxHeight=(innerHeight-20)/Xi()+"px",s.style.maxWidth=Math.min(440,(innerWidth-20)/Xi())+"px"}const i=Xi()')
    source = replace_once(source,'tn(Se("cp-inventory"),"[data-uid], [data-ore]",I=>{', 'tn(Se("cp-inventory"),"[data-uid], [data-ore], [data-shadow-detail]",I=>{if(I.shadowDetail)return shadowInfo(I.shadowDetail);')
    source = replace_section(source, '${p(P)}${Am(P)}${x(P,"cp-cur-sockets")}', '<button class="ro-btn small" id="cp-unequip">', '${p(P)}</div></div>${survivorWornSections(P)}<div class="wear-actions"><div><div class="btn-row">')
    source = replace_section(source, '${p(P)}${Am(P)}', '${le}', '${p(P)}</div></div>${Am(P,Z?"detail":"inventory")}<div class="inventory-actions"><div>')
    source = replace_section(source, 'Se("cp-eq-cmp").innerHTML=', ';const le=document.getElementById("cp-add-cards")', 'Se("cp-eq-cmp").innerHTML=survivorSocketPanel(P)')
    source = replace_once(source, 'ae.onpointerenter=le=>{le.pointerType!=="mouse"||q===pe||(q=pe,D())},ae.onclick=', 'ae.onclick=')
    source = replace_once(source, 'ae.classList.add("sel"),D()},ae.ondblclick=', 'ae.classList.add("sel")},ae.ondblclick=')
    source = replace_once(source, ',Z.onpointerleave=()=>{q!==j&&(q=j,D())}', '')
    source = replace_once(source,'wt=Pt().materials,ha=[...CG,...vi].filter(xe=>wt[xe]>0)', 'wt=shadowMaterials(Pt()),ha=[...new Set([980099,...CG,...vi,...Object.keys(wt).map(Number).filter(shadowMaterialName)])].filter(xe=>wt[xe]>0)')
    source = replace_once(source,'P=F===null?0:Pt().materials[F]??0;', 'P=F===null?0:shadowMaterials(Pt())[F]??0;if(P&&shadowMaterialDetail(I,F,P))return;')
    source = replace_once(source,'const Z=Number(I.dataset.ore);','const Z=Number(I.dataset.ore);if(shadowMaterialName(Z))return `<div class="tip-item">${shadowMaterialIcon(Z)}<b>${ot(shadowMaterialName(Z))}</b></div>`;')
    source = replace_once(source,'data-ore="${xe}"><img src="${Ee(xe)}">','data-ore="${xe}" aria-label="${ot(shadowMaterialName(xe)||kt(xe))} × ${wt[xe]}">${shadowMaterialIcon(xe)}')
    source = replace_once(source, 'Se("cp-inv-filters").innerHTML=k0.map', 'Se("cp-inv-filters").innerHTML=survivorCapsuleBadge()+k0.map')
    source = replace_once(source,'jn=S0===ZM;Se("cp-inv-filters")','shadowTab=S0==="shadow",jn=S0===ZM||shadowTab;Se("cp-inv-filters")')
    source = replace_once(source,'${jn?" active":""}" data-f="${ZM}"','${shadowTab?" active":""}" data-f="shadow">影子裝備 <small>${shadowStock(Pt(),t).length}</small></button><button class="inv-chip${S0===ZM?" active":""}" data-f="${ZM}"')
    source = replace_once(source,'if(jn){I.innerHTML=ha.length?', 'if(shadowTab){shadowInventory(I,Se("cp-inv-detail"),t);return}if(jn){I.innerHTML=ha.length?')
    # Sell only fresh eligible gear, never pre-existing inventory or cards.
    source = replace_once(source, 'for(const c of e.loot)a.inventory.push', 'for(const c of survivorAutoSellLoot(a,e))a.inventory.push')
    source += """
function survivorSalePlan(character,result,draft){
  if(!survivorSolo||!character||character.dev||character.id==="dev"||result.skipped)return {kept:result.loot,zeny:0,count:0};
  const limit=draft?.limit??survivorUi?.preferences?.autoSellQuality??-1;
  const wallet=draft?.wallet??Pt(), balance=(wallet.zeny??0)+Math.max(0,Math.floor(result.zeny??0));

  return autoSellRunLoot(result.loot,limit,item=>{
    const base=survivorNpcPrices[item.id]?.sell??(isSpecialDrop(item.id)?1:null);
    return Number.isSafeInteger(base)&&base>0?merchantNpcPrice(character,base,"sell"):null;
  },balance,draft?.rule??survivorUi?.preferences?.sellRule,draft?draft.sellSpecial===true:survivorUi?.preferences?.sellSpecial===true,
      draft?draft.sellKeep:survivorUi?.preferences?.sellKeep);
}
function survivorAutoSellLoot(character,result,draft){
  const sold=survivorSalePlan(character,result,draft);
  result.zeny=(result.zeny??0)+sold.zeny;
  survivorRunSales.set(result.loot,sold);
  return sold.kept;
}
"""


    # Keep native inventory selection and closing handlers, replace the smith transaction.
    source = 'import {survivorSmithQuote,runSmithBatch} from "./survivor-renewal-stats.mjs";\n' + source
    # Ore belongs to the item, never to its current or target refine rank.
    source = replace_section(source, 'function pb(a,e){', 'function ic(a)', """
function survivorSmithLevel(def){
  const row=survivorOriginalEquipment[def.id];
  return def.slot==="weapon"?(row?.WeaponLevel??def.base?.wlv??1):(row?.ArmorLevel??1);
}
// UI filter keys only. Do not persist them as map tiers or use them for prices.
function survivorGearCode(def){
  if(!def)return 0;
  if(isCapsuleEquipment(def.id))return 21;
  return (def.slot==="weapon"?0:10)+Number(survivorSmithLevel(def));
}
function survivorGearLabel(code){
  if(code===21)return "特殊";
  if(code===20)return "卡片";
  return code?"一二三四五"[code%10-1]+(code<10?"級武器":"級防具"):"";
}
function pb(def){
  if(!def)return null;
  if(def.slot!=="weapon")return Ut.elunium;
  const level=survivorSmithLevel(def);
  return level===1?Ut.phracon:level===2?Ut.emveretarcon:Ut.oridecon;
}
""")
    # Use the same equipment metadata as the smith, including for starter items.
    source = replace_once(source, '${s.tier?` · Tier ${s.tier}`:""}', ' · ${survivorGearLabel(survivorGearCode(Ae[s.id]))}')
    source = replace_once(source, '${t.starter?"":`Tier ${En(a)} · `}', '${survivorGearLabel(survivorGearCode(t))} · ')
    source = replace_once(source, '((P=Ae[I.itemId])!=null&&P.starter?"":`Tier ${En(I)} · `)', '`${survivorGearLabel(survivorGearCode(Ae[I.itemId]))} · `')
    source = replace_once(source, '{id:"tier",name:"Tier"}', '{id:"gearLevel",name:"裝備等級"}')
    source = replace_once(source, 'zd==="tier"', 'zd==="gearLevel"')
    source = replace_once(source, 'const At=En(xe);pe.set', 'const At=survivorGearCode(Ae[xe.itemId]);pe.set')
    source = replace_once(source, 'ri=Ba=>pe.get(Ba.uid)??0', 'ri=Ba=>(pe.get(Ba.uid)??0)%10')
    source = replace_once(source, '${d("Tier")}</span>', '裝備等級</span>')
    source = replace_once(source, '>T${At} <small>', '>${survivorGearLabel(At)} <small>')
    source = replace_section(source, 'const mb={[Ut.phracon]:', '[Ut.enrichedOridecon]:', """
const mb={[Ut.phracon]:"武器等級 1 專用",[Ut.emveretarcon]:"武器等級 2 專用",
  [Ut.oridecon]:"武器等級 3 以上專用",[Ut.elunium]:"防具專用（含盾牌、頭飾、披肩、鞋子）",
""")
    source = replace_once(source, 'C_(t,e.refine??0)', 'C_(Ae[e.itemId],e.refine??0)')
    source = replace_once(source, 'hb[pb(a,s)]', '(hb[pb(a)]??0)')
    source = replace_section(source, 'zs=10,I5=', 'function R5(a)', 'zs=20;')
    source = replace_section(source, 'function ic(a){return coffeeRules?.refine', 'const mb={[Ut.phracon]:', '')
    source = replace_once(source, 'Math.min(10,h.refine)', 'Math.min(zs,h.refine)')
    source = source.replace("用礦石將裝備精煉到 +10。小心：+5 起可能會損毀。","可精煉至 +20。裝備達 +4 後可加料保護，失敗不爆不降。")
    smith_start = source.index("function WU(a,e)")
    smith_end = source.index("const Dt=a=>",smith_start)
    smith = source[smith_start:smith_end]
    left = smith.index(',f=()=>{const M=xo("smith-detail")')
    right = smith.index('const b=()=>{i=!1,So===')
    panel = (ROOT / "scripts/survivor-smith.js").read_text(encoding="utf-8")
    chooser=replace_once(smith[:left], 's=null,n="",o=!1,i=!0', 's=null,n="",i=!0')
    chooser=replace_once(chooser, 'j$.set(a,s),n="",o=!1,g()', 'j$.set(a,s),n="",protect=true,goal=20,g()')
    chooser=replace_once(chooser, 'h=()=>{const M=nu(t);','h=()=>{if(smithMode!=="refine")return smithCandidates();const M=nu(t);')
    chooser=replace_once(chooser, 'j$.set(a,s),n=""', 'smithMode==="refine"&&j$.set(a,s),n=""')
    chooser=replace_once(chooser, 'L$=T.dataset.f,m()', 'L$=T.dataset.f,s=null,n="",g()')
    chooser=replace_once(chooser,'const L=M.filter(T=>$(C,T));','const L=M.filter(T=>$(C,T)&&smithMatches(ea(T)+" "+T.itemId+" "+(T.equipmentGrade??"")));')
    chooser=replace_once(chooser, 'Ns(j)', 'Ns(j+(T.equipmentGrade?" · "+T.equipmentGrade+" 階":""))')
    chooser=replace_once(chooser, 'd("No tienes nada que se pueda refinar.")','smithMode==="enchant"?d("背包沒有符合附魔條件的裝備，請先卸下裝備。"):smithMode==="refine"?d("No tienes nada que se pueda refinar."):smithMode==="grade"?"沒有可評級的未裝備物品":"沒有可改造的未裝備物品"')
    source = source[:smith_start]+chooser+';\n'+panel+smith[right:]+source[smith_end:]
    source = replace_section(source, 'function D_(a,rate){', 'const bw=', '')
    source = replace_once(source,'refine:D_.toString()', 'refine:runSmithBatch.toString()')

    # Collect resolved drops at their source.
    source = replace_once(source, 'dropGem(e,t,s){if(this.pickups.length>J8)',
                          'dropGem(e,t,s){if(!survivorDirectRewards(this)&&this.pickups.length>J8)')
    source = replace_once(source, 'const h=new EP(e,t,s,n,c,u);h.ref=o,h.src=r,',
                          'if(survivorCollectDirectReward(this,e,n,o,i,r))return;const h=new EP(e,t,s,n,c,u);h.ref=o,h.src=r,')
    source += """
function survivorDirectRewards(game){
  return !game.coop&&!game.serverDrops&&!game.replayMoves&&game.stageId!==coffeeTrainingId;
}
function survivorCollectDirectReward(game,kind,value,ref,quality,src){
  if(!survivorDirectRewards(game))return false;
  switch(kind){
    case "gem_blue":
    case "gem_yellow":
    case "gem_red":
      game.gainExp(value);
      return true;
    case "zeny":
      survivorEarnZeny(game,value);
      return true;
    case "loot":
    case "card":
    case "egg":
    case "meat":
      game.collect({kind,value,ref,quality,src},undefined,true);
      return true;
    case "magnet":
      return true;
    default:
      return false;
  }
}
"""

    # Settlement labels use the same terminology as the character UI.
    source = replace_once(source, '${m("Job",a.jobLabel||a.classDef.name)}',
                          '${m("職業",a.jobLabel||a.classDef.name)}')
    source = replace_once(source, ' · Base Lv <b>${s.level}</b>', ' · 基本等級 <b>${s.level}</b>')
    source = replace_once(source, ' · Job Lv <b>${vg(s)}</b>', ' · 職業等級 <b>${vg(s)}</b>')

    for old, localized in (
        ('<br>Base Lv ${C.level} · Job Lv ${vg(C)}', '<br>基本等級 ${C.level} · 職業等級 ${vg(C)}'),
        ('`Base Lv ${t.level}`', '`基本等級 ${t.level}`'),
        ('`Job Lv ${vg(t)}`', '`職業等級 ${vg(t)}`'),
        ('>Base Lv ${s.level}</b>', '>基本等級 ${s.level}</b>'),
        ('>Job Lv ${vg(s)}</b>', '>職業等級 ${vg(s)}</b>'),
        ('data-devjob="@max">Job Lv ', 'data-devjob="@max">職業等級 '),
    ):
        source = replace_once(source, old, localized)

    for old, localized in (
        ('需要 <b>基本 Lv ${o}</b>', '需要 <b>基本等級 ${o}</b>'),
        ('i.push(`Job Lv ${e.jobLvMin}`)', 'i.push(`職業等級 ${e.jobLvMin}`)'),
    ):
        source = replace_once(source, old, localized)

    # The splash canvas loads images relative to the document, including on Pages.
    source = replace_once(source, 'const IK="/splash/geffen.jpg",RK="/splash/geffen-mask.svg"',
                          'const IK="./splash/geffen.jpg",RK="./splash/geffen-mask.svg"')

    source = replace_once(source, 'this.difficulty=Sn(e,!this.coop),', 'this.difficulty=Sn(this.script.fixedRewards?{...e,damage:An.damage,hp:An.hp,speed:An.speed}:e,!this.coop),')
    source = replace_once(source, 'const m=n*L7*this.stats.zenyMult;', 'const m=n*L7*this.stats.zenyMult*survivorRewardFactor(this);')
    # Capture the precise script time of a chest choice, even between kills.
    source = replace_once(source, 'Mj(t.discovery),this.stats=t,', 'Mj(t.discovery),this.stats=t,survivorTrackZeny(this),')
    # Record income at collection. Chest debits and refunds only move the spendable balance.
    source = replace_once(source, 'case"zeny":this.zeny+=e.value,', 'case"zeny":survivorEarnZeny(this,e.value),')
    source = replace_once(source, 'zeny:this.zeny+(n?this.openingCost:0),', 'zeny:this.zeny+(n?this.openingCost:0),survivorEarnedZeny:this.survivorEarnedZeny??this.zeny,')
    source = replace_once(source, 'this.zeny=e.zeny,this.kills=', 'this.zeny=e.zeny,this.survivorEarnedZeny=e.survivorEarnedZeny??e.zeny,this.kills=')
    source = replace_once(source, 'let o=Math.max(0,...Ff(a,s));', 'const available=Ff(a,s),last=We.findIndex(row=>row.id===survivorExpeditionSettings(a.id).stage);let o=available.includes(last)?last:Math.max(0,...available);if(!picker.maps[o]?.length)o=picker.maps.findIndex(rows=>rows.length);')
    source = replace_once(source, 'o=Number(p.dataset.i),u()', 'o=Number(p.dataset.i),survivorRememberExpedition(a.id,{stage:We[o].id}),u()')

    source = replace_once(source, 'baseExp:a.charExp.base,jobExp:a.charExp.job,killsBy:Object.fromEntries(a.killsBy??[])', 'baseExp:a.charExp.base,jobExp:a.charExp.job,zeny:runZenyIncome(a),killsBy:Object.fromEntries(a.killsBy??[])')
    source = replace_once(source, 'baseExp:W.charExp.base,jobExp:W.charExp.job,killsBy:Object.fromEntries(W.killsBy)', 'baseExp:W.charExp.base,jobExp:W.charExp.job,zeny:runZenyIncome(W),killsBy:Object.fromEntries(W.killsBy)')
    # Settlement uses saved character progress, distinct from the temporary run level.
    source = replace_once(source,'u=t?`${d("EXP base")}:', 'u=t?`<small>擊殺經驗已結算，本局等級不保留。等級差不扣經驗，擊殺高於自身 Base 等級 3～15 級的怪物可獲額外經驗。</small><br>${d("EXP base")}:')
    source = replace_once(source,'基本等級 <b>${s.level}</b><br>', '基本等級 <b>${s.level}</b> · ${s.level>=kh?"已滿級":s.exp+" / "+Zr(s.level)}<br>')
    source = replace_once(source,'職業等級 <b>${vg(s)}</b><br>', '職業等級 <b>${vg(s)}</b> · ${s.jobLevel>=Wi(s.job)?"已滿級":s.jobExp+" / "+xh(s.jobLevel,s.job)}<br>')
    source = replace_once(source,'talentPoints:Math.max(0,hk(a.jobLevel)-hk(r))','talentPoints:Math.max(0,a.jobLevel-r)')
    source = replace_once(source,'${d(t.talentPoints>1?"+{n} puntos de talento":"+{n} punto de talento",{n:t.talentPoints})}','+${t.talentPoints} 技能點')
    source = replace_once(source, 'return io(a),hB(e.stage),e.skipped||', 'return io(a,runPity),survivorCreditRunZeny(a,e),hB(e.stage),e.skipped||')
    source += """
function survivorCreditRunZeny(character,result){
  if(!survivorSolo||!character?.id||character.id==="dev"||character.dev||result.skipped)return 0;
  const amount=Math.floor(result.zeny??0);
  if(!Number.isSafeInteger(amount)||amount<=0)return 0;
  const wallet=Pt(),balance=wallet.zeny??0;
  if(!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(balance+amount))return 0;
  wallet.zeny=balance+amount;Yo(wallet);return amount;
}
"""

    source = replace_once(source, 't.beforeTick(),this.step(e)}finally{',
                          't.beforeTick(),this.step(e);survivorFlushSpread(this)}finally{')
    source += '\nimport {e3 as survivorSpreadRing,dz as survivorUpgradeRate} from "./soul_linker-JI7_ZzFw.js";'
    source = replace_section(source, "function coffeeTrainingEntry(c){", "function coffeeTrainingEconomy(", (ROOT/"scripts/survivor-training.js").read_text(encoding="utf8")+"\n")
    source = replace_once(source, 'function coffeePlaceTargets(game,targetId="poring"){', 'function coffeePlaceTargets(game,targetId="poring",single=false){')
    source = replace_once(source,'for(let i=0;i<10;i++){\n    const x=best.x+(i-4.5)*gap','for(let i=0;i<(single?1:10);i++){\n    const x=single?best.x:best.x+(i-4.5)*gap')
    source = replace_once(source,'if(Array.from({length:19},(_,i)=>valid(x+(i-9)*gap/2,y)).every(Boolean))','if(single?valid(x,y)&&valid(x,y+21):Array.from({length:19},(_,i)=>valid(x+(i-9)*gap/2,y)).every(Boolean))')
    source = replace_once(source, '${Ha(s/n)} ${d("DPS")}', '${a.trainingDamage?"最高 "+Ha(a.trainingDamage.peak):Ha(s/n)} ${d("DPS")}')
    # Route only offline pickup rolls through the session stream. Live games use the original defaults.
    source = replace_once(source, "this.t3Loot,false);if(i===null)return", "this.t3Loot,false,this.offlineRandom);if(i===null)return")
    source = replace_once(source, "o=coffeeDropCard(o);", "o=coffeeDropCard(o,this.offlineRandom);")
    source = replace_once(source, "Sh(n,i,e.ref,this.classDef.id)", "isSpecialDrop(e.ref)?[]:Sh(n,i,e.ref,this.classDef.id,this.offlineRandom)")
    source += "\nconst survivorSkillEquipment=" + (ROOT / "scripts/survivor-skill-equipment.json").read_text(encoding="utf8") + ";\n"
    for script in ("survivor-economy.js", "survivor-hud-layout.js", "survivor-play-options.js", "survivor-combat-report.js", "survivor-combat-inspect.js", "survivor-loadout-tools.js", "survivor-loot-goals.js", "survivor-weapon-rules.js", "survivor-gear-export.js", "survivor-readers.js", "survivor-skill-timing.js", "survivor-solo-runtime.js", "survivor-infinite-tower.js", "survivor-custom-gauntlet.js", "survivor-rune-data.js", "survivor-rune-defense.js", "survivor-rune-auras.js", "survivor-runes.js", "survivor-rune-zones.js", "survivor-offline.js", "survivor-skill-hp.js", "survivor-renewal-skills.js", "survivor-skill-catalog.js", "survivor-detail-panel.js"):
        source += "\n" + (ROOT / "scripts" / script).read_text(encoding="utf-8")
    if cloud_url:
        source = replace_once(source, 'document.hidden&&Be.autoPause&&(W==null?void 0:W.state)',
                              'document.hidden&&survivorShouldAutoPause()&&(W==null?void 0:W.state)')
        source = replace_once(source, 'd("Cargando… {p}%",{p:n})', '"正在載入遊戲素材 "+n+"%"')
        # The Worker serves versioned bundles. Never reload an active page on a
        # controller handoff, including the gap between automatic retry rounds.
        source = replace_once(source, 'let s=!1;return a.addEventListener("controllerchange",()=>{!e||s||(s=!0,location.reload())}),',
                              'return a.addEventListener("controllerchange",()=>{pf=null;clearTimeout(Sy)}),')
        source = replace_once(source, 'b4({quiet:()=>!W&&!ce,playing:()=>!!W})',
                              'b4({quiet:()=>!W&&!ce,playing:()=>!!W||!!coffeeTraining||!!document.getElementById("solo-offline")||gi("loading")})')
        # Allow WebGL restoration. Save the run but leave control of navigation to the player.
        source = replace_once(source, 'document.addEventListener("webglcontextlost",s=>{var n;',
                              'document.addEventListener("webglcontextlost",s=>{var n;s.preventDefault();')
        source = replace_once(source, 'Ts(),ah("webgl"),location.reload()',
                              'Ts(),ah("webgl"),yt?.toast("繪圖暫時中斷，等待瀏覽器恢復。")')
        # Repaint only the live character selector. No navigation is needed for a restored slot.
        for action in ("add", "remove"):
            listener = f'window.{action}EventListener("keydown",h),window.{action}EventListener("ro-lang",o)'
            source = replace_once(source, listener, listener + f',window.{action}EventListener("survivor-cloud-restored",o)')
        source = replace_once(source, "  survivorBindLootPanel();", """
  survivorBindLootPanel();
  window.addEventListener("survivor-cloud-restored",()=>{survivorUi.restore();js()});
  const cloud=survivorCloud=mountCloud(survivorCloudConfig,{...survivorSaveApi,repairSave:survivorRepairSave},()=>!!coffeeTraining?.game?.towerRun||!!W&&W.state!=="over",signedIn=>{
    const label=document.querySelector(".lobby-name.self");
    if(!label)return;
    if(!signedIn)return f$(label);
    label.classList.remove("guest");
    delete label.dataset.guest;
  },()=>survivorNormalRun(W)&&W.state!=="over");
  survivorParty=mountParty(survivorCloudConfig,cloud,{
    transfer:survivorCloud.transfer={
      shadows:shadowBook,
      protectedSet:(w,uid)=>svRefs(w,new Set([uid])).length>0,
      releaseSet:svReleaseItem,
      material(source,key){
        if(source==="materials")return [984,985,1010,1011,7619,7620].includes(+key)?kt(+key):null;
        if(source==="raidMaterials")return !shadowBook[key]&&survivorRaidMaterials[key];
        if(source==="bag")return capsuleMaterials[key]??(capsuleBalls[key]?.[0]?capsuleBalls[key][0]+"號碼球":null);
      },
      label(i){
        if(i.tradeKind==="material")return this.material(i.source,i.key)+" × "+i.count;
        if(i.tradeKind==="shadow")return [shadowLabel(i),...(i.instance?.lines??[])].filter(Boolean).join(" · ");
        return [ea(i),isCapsuleEquipment(i.itemId)?"特殊":Ue[i.quality??0]?.name].filter(Boolean).join(" · ");
      }
    },
    look:Yf,
    stages:()=>We.filter(s=>!s.story&&!s.arena&&!s.season&&supportsTimedSoloExpedition(pt[s.id])).map(s=>[s.id,Th(s.id)]),
    allowed:(c,id)=>!!st(c.id)&&!Ah(c.id)&&!!pt[id]&&supportsTimedSoloExpedition(pt[id])&&!L3(c.id,{stage:id,diff:An}),
    start:(c,id,members)=>{const active=st(c.id);Ws();Zi(active,undefined,Sn(An),id,members)},
    item:i=>[ea(i),isCapsuleEquipment(i.itemId)?"特殊":Ue[i.quality??0]?.name].filter(Boolean).join(" · "),
    details(i){
      const def=Ae[i.itemId],stats=kn(i);
      return {
        type:[survivorGearLabel(survivorGearCode(def)),survivorSlotLabel(def)||ua.find(x=>x.gear===def.slot)?.name],
        stats:[stats.atk&&"ATK +"+stats.atk,stats.matk&&"MATK +"+stats.matk,stats.def&&"DEF "+Qe(stats.def,1)],
        bonuses:Ri(i).map(b=>b.text(1)),
        slots:i.cards.map(id=>id?jt(id):"空槽")
      };
    }
  });
""")
        source = replace_once(source,'ws()||f$(this.nameLabel)','survivorCloud?.client.account||f$(this.nameLabel)')
        source = replace_once(source,'async function localJoinCity(city,character){if(survivorSolo)return;',
                              'async function localJoinCity(city,character){if(survivorSolo)return survivorParty?.town(city,character);')
        source = replace_once(source,'ce.setPet(Zn(e)&&oo(Zn(e))))}function Yf(', 'ce.setPet(Zn(e)&&oo(Zn(e))),survivorParty?.refreshLook(e))}function Yf(')
        source = replace_once(source,'function Ws(){ce&&' ,'function Ws(){if(ce)survivorParty?.exit();ce&&')
        source = replace_once(source,'this.link=new GG(DG(),()=>({name:o,look:s}),{','this.link=survivorParty.battle({')
        source = replace_once(source,'openMenu(e,t,s){var f,g,y;this.closeMenu(),this.closeChannels();',
                              'openMenu(e,t,s){if(survivorParty?.select(e.id))return;var f,g,y;this.closeMenu(),this.closeChannels();')
        source = replace_once(source, 'function survivorSettle(game, characterId, abandoned, won) {',
                              'function survivorSettle(game, characterId, abandoned, won) {if(!abandoned&&survivorNormalRun(game))queueMicrotask(()=>window.dispatchEvent(new Event("survivor-settled")));')
    shutil.copyfile(ROOT / "scripts" / "survivor-tw-gacha.mjs", bundle.parent / "survivor-tw-gacha.mjs")
    shutil.copyfile(ROOT / "scripts" / "survivor-solo-controls.mjs", bundle.parent / "survivor-solo-card-controls.mjs")
    shutil.copyfile(ROOT / "scripts" / "survivor-renewal-stats.mjs", bundle.parent / "survivor-renewal-stats.mjs")
    shutil.copyfile(ROOT / "scripts" / "survivor-taiwan-renewal.mjs", bundle.parent / "survivor-taiwan-renewal.mjs")
    shutil.copyfile(ROOT / "scripts" / "survivor-renewal-drops.mjs", bundle.parent / "survivor-renewal-drops.mjs")
    shutil.copyfile(ROOT / "scripts" / "survivor-expedition.mjs", bundle.parent / "survivor-expedition.mjs")
    source = replace_once(source, 'const ux=a=>d(zL[a]??a)',
                          'const ux=a=>a==="moc_pryd06"?"金字塔 B2":d(zL[a]??a)')
    # Unlock the existing Pyramid stage with the original B2 encounter pool.
    source = replace_once(source, 'const We=[{id:"prontera",',
                          'delete pt.goblin_camp;delete pt.goblin_throne;pt.pyramid={map:"moc_pryd06",bgm:"payon_cave",start:[91,117],waves:pt.geffen.waves.map(({from,to,perSecond,maxAlive})=>({from:from*600/pt.geffen.runLength,to:to*600/pt.geffen.runLength,perSecond,maxAlive,pool:["mimic","vorit","arclouse","ancient_mummy"]})),runLength:600,bosses:[{t:600,id:"amon_ra"}],mood:"cave",mobDmg:1,gemExp:.42};const We=[{id:"prontera",')
    source = replace_once(source, '{id:"pyramid",name:"Pirámides de Morroc",place:"Desierto de Morroc",levels:"41–50",tier:3,monsters:["zombie","orc_skeleton"],minis:[{id:"ghostring"},{id:"deviling"}],mvp:{id:"osiris"},gsMin:1200}',
                          '{id:"pyramid",name:"金字塔",place:"夢羅克",levels:"52–114",tier:3,gsMin:0,...sn("pyramid")}')
    areas = json.loads((ROOT / "scripts/survivor-areas.json").read_text())
    anchor = 'for(const a of We)Yv(a,["name","place"]);'
    source = replace_once(source, anchor, anchor + 'const survivorAreas=' + json.dumps(areas, ensure_ascii=False) +
                          ';for(const [id,{parent,name}] of Object.entries(survivorAreas)){pt[id]={...pt[parent]};We.push({id,name,place:name,levels:"",tier:1,gsMin:0,...sn(id)})}')
    # Project pages share an origin. Keep this site's browser saves separate.
    source = source.replace('"ro-survivors.', '"survivor-solo.').replace('"ro-survivors-', '"survivor-solo-')
    # Show only updates for the solo game in the existing News panel.
    start = source.index("const g3=`# Changelog")
    end = source.index('`,y3="survivor-solo.news-seen"', start)
    updates = json.loads((ROOT / "scripts/survivor-updates.json").read_text(encoding="utf-8"))
    if not cloud_url:
        updates.pop("cloud-save")
    latest = next(iter(updates.values()))
    lines = ["## " + latest["date"] + " — " + latest["name"]]
    for heading, changes in latest["sections"].items():
        lines.append("### " + heading)
        lines.extend("- " + change for change in changes)
    # v3 hashes g3 for the unread marker. All three paths must read the same release.
    source = source[:start] + "const g3=" + json.dumps("\n".join(lines), ensure_ascii=False) + ",hV=g3,pV=g3" + source[end+1:]
    # Both the splash and the town use the standalone current guide.
    # Retire the disconnected in-bundle guide (including its +10 refine table).
    # The language selector S is also used by the error dialog.
    source = replace_once(source, 'const am=a=>document.getElementById(a),S=', 'const S=')
    # Coordinates relative to the south bridge in Amatsu, 32 units per GAT cell.
    # Compensate for perspective at the default camera. Nameplates target
    # three aligned rows with the departures together just north of spawn.
    # Keep a wider central aisle. Scale column offsets for perspective.
    rows = [
        (-142, 98, [("tablet",-446),("sealed",-284),("kafra",-122),("smith",122),("vendor",284)]),
        (87, 105, [("worldGuide",-405),("infiniteGuide",-258),("captain",-111),("hardGuide",111),("raidGuide",258)]),
        (279, 110, [("customGate",-372),("postman",-237),("stylist",-102),("rebirth",102),("capsule",237)]),
        (463, 117, [("customWorld",-345),("customMedals",-192)]),
    ]
    source = replace_once(source, ',ce.addNpc("armory","npc_weapons",d(YA),d("Hablar con el armero"),362,720,3,()=>VU(a))', '')
    positions = {key:[x,y,height-6] for y,height,members in rows for key,x in members}
    source = replace_once(source, ',ce.addNpc("librarian","npc_librarian",d("Bibliotecario"),d("Hablar con el bibliotecario"),-211,910,0,()=>i3())', '')
    source = replace_once(source, 'addNpc(e,t,s,n,o,i,r,l){',
                          'addNpc(e,t,s,n,o,i,r,l){const spot=' + json.dumps(positions) +
                          '[e];if(spot){[o,i]=spot;r=o<0?7:1;}')
    source = replace_once(source, 'top:p,onTalk:l', 'top:spot?.[2]??p,onTalk:l')
    source = replace_once(source, 'this.spot(0,330)', 'this.spot(0,147)')
    # Both full towns carry a walk grid. The old plaza diamond clipped streets
    # well inside its edges. Keep native pathing, collision and pet movement.
    source = replace_once(source, 'inPlaza(e,t){let s=Math.min(',
        'inPlaza(e,t){if(this.walk&&this.map.center)return['
        'Math.min(this.map.width*dt-1,Math.max(0,e)),Math.min(this.map.height*dt-1,Math.max(0,t))];'
        'let s=Math.min(')
    source = replace_once(source, 've("mailbox"),t3(),o3()', 've("mailbox"),t3()')
    source = replace_section(source, 'function bV(){const a=c=>document.getElementById(c),e=a("news-btn")', 'const U0="survivor-solo.perf"', """
function bV(){
 const button=document.getElementById("news-btn");
 button.classList.toggle("fresh",!yV());
 button.onclick=()=>{
  if(!survivorOpenReader("updates"))return;
  button.classList.remove("fresh");
  try{localStorage.setItem(y3,v3())}catch{}
 };
 survivorBindReaders();
}
""")
    start = source.index(',qs=()=>Be.lang==="es"?"es-ES":')
    end = source.index('const r3="ros-license-panel"', start)
    source = source[:start] + ';function i3(){survivorOpenReader("wiki")}' + source[end:]
    source = replace_section(source, 'const uN={towerkeeper:{nav:"#tk-nav",detail:"#tk-detail"},wiki:{nav:"#wk-nav"', 'function pN()', '')
    source = replace_once(source, 'for(const[n,{nav:o,detail:i}]of Object.entries(uN))hN(n,o,i);', '')
    source = replace_once(source, 'e.onclick=()=>i3(),Eo({lang:"zh-TW"})', 'Eo({lang:"zh-TW"})')
    # Keep old save keys readable, but retire duplicate routes and their achievements.
    for left, right, replacement in [
        ('{id:"goblin_camp",name:', '{id:"pyramid",name:', ''),
        ('ce.addNpc("jeweler"', 'ce.addNpc("captain"', ''),
        ('ce.addNpc("festival"', 'ce.addNpc("stylist"', ''),
        (',!e.dev){const l=ce;ce.addNpc("postman"', 'document.getElementById("lobby-char").onclick', '){}'),
        ('function m9(a,e){if(!st(a))return;', 'const wr=a=>document.getElementById(a)', ''),
        ('const P0=new Set;function y9(a)', 'function t3(){Po', ''),
        ('["Bronze Sentry","Se desbloquea en la Endless Tower', '["Shadow","Se desbloquea al superar Shadow', ''),
        ('const o=Dg.find(r=>r.name===(n==null?void 0:n.name));return o?', 'd(((i=Av.find', 'return '),
        ('async function et(a,e,t,s=!1){', 'function QC(a)', 'async function et(){throw new Error("僅支援本機存檔")}'),
        ('async function o$(a=5e3)', '}function Ac(', 'async function o$(){return null'),
        ('async function $m(){', 'function R4(a)', 'async function $m(){}async function _4(){return $a}function I4(){window.addEventListener("ro-lang",XC)}'),
        ('function coffeeRefresh(){', 'function coffeeLimit(stage)', 'function coffeeRefresh(){return Promise.resolve()}'),
        ('async function sW(a){Gt.hide', 'function Rm(a)', 'async function sW(){}'),
    ]:
        start = source.index(left)
        end = source.index(right, start)
        source = source[:start] + replacement + source[end:]
    if cloud_url:
        source = replace_once(source,'ce.addNpc("vendor"', '((town)=>registerPostman(town,e,survivorCloud,()=>ce===town&&pc===a,()=>gt("mailbox"),()=>ve("mailbox"),()=>{Object.assign(e,st(a));tc(a)}))(ce),ce.addNpc("vendor"')
    source = replace_once(source,'ce.addNpc("captain"', 'christmasNotice(),ce.addNpc("tablet","npc_librarian","石碑研究員","符文石碑",-446,-142,5,()=>tabletOpen(a)),ce.addNpc("kafra","npc_kafra","卡普拉","帳號倉庫",-122,-142,5,()=>svWarehouse(a)),survivorRegisterInfiniteTower(ce,()=>st(a)),survivorRegisterHardGuide(ce,()=>st(a),K1),survivorRegisterRaidGuide(ce,()=>st(a),K1),ce.addNpc("sealed","npc_minister","卡片回收員","回收卡片與抽取封印王卡",-362,720,5,()=>sealedTown()),ce.addNpc("capsule","npc_capsule","MVP 轉蛋機","開啟轉蛋機",-153,384,6,()=>capsuleTown()),ce.addNpc("rebirth","npc_job_angel","轉職天使","與轉職天使交談",560,496,0,()=>survivorJobAngel(a)),ce.setNpcAlert("rebirth",survivorAngelReady(e)),ce.addNpc("captain"')
    source = replace_once(source,'function Ju(a){return La(FI(a),a.look.gender)}','function Ju(a){return a.upperJob?upperNames[a.upperJob]:a.emperor?"拳皇":advancedActive(a)?advancedNames[a.job]:a.job==="super_novice"?"超級初學者":La(FI(a),a.look.gender)}')
    # Preserve legacy allocations even when the corrected budget is smaller.
    source = replace_once(source,',_r(e.level,e.stats)<0&&(e.stats=zi())','')
    source = replace_once(source,'Math.min(ul,s)','Math.min(130,s)')
    source = replace_once(source,'Math.min(ul,t.stats[h])','Math.min(130,t.stats[h])')
    source = replace_once(source,'s[m.id]<=ul)&&_r(a.level,s)>=0','s[m.id]<=survivorStatCap(a))&&survivorFreeStats(a,s)>=0')
    source = source.replace('_r(t.level,t.stats)','survivorFreeStats(t)').replace('_r(t.level,zi())','survivorFreeStats(t,zi())')
    source = replace_once(source,'bu(t.level,t.stats,I)','survivorCanRaise(t,t.stats,I)')
    source = replace_once(source,'bu(character.level,stats,key)','survivorCanRaise(character,stats,key)')
    for var in ("s","t","a"):
        source=source.replace(f'xh({var}.jobLevel,{var}.job)',f'xh({var}.jobLevel,{var})').replace(f'Wi({var}.job)',f'Wi({var})')
    source = replace_once(source,'level=>xh(level,a.job)','level=>xh(level,a)')
    source = replace_once(source,'Qu(a.level,a.exp,n,Zr,kh)','Qu(a.level,a.exp,n,lv=>Zr(lv,a),baseCap(a))')
    for var in ("s","t"):
        source=source.replace(f'{var}.level>=kh',f'{var}.level>=baseCap({var})').replace(f'Zr({var}.level)',f'Zr({var}.level,{var})')
    source += "\nconst survivorUpperData="+(ROOT / "scripts/survivor-upper.json").read_text(encoding="utf-8")+";\n"
    source += (ROOT / "scripts/survivor-consumables.js").read_text(encoding="utf-8")+"\n"
    source += (ROOT / "scripts/survivor-skill-effects.js").read_text(encoding="utf-8")+"\n"
    source += (ROOT / "scripts/survivor-upper.js").read_text(encoding="utf-8")
    source += "\n"+(ROOT/"scripts/survivor-druid.js").read_text("utf8")+"\n"
    source += "const drRows="+(ROOT/"scripts/survivor-druid.json").read_text("utf8")+";\n"
    source += "Object.assign(survivorUpperData,drRows);drSetup(drRows);\n"
    source += "\nconst survivorHighData="+(ROOT / "scripts/survivor-rebirth-skills.json").read_text(encoding="utf-8")+";\n"
    source += (ROOT / "scripts/survivor-rebirth.js").read_text(encoding="utf-8")
    source += (ROOT / "scripts/survivor-emperor.js").read_text(encoding="utf-8")
    source += (ROOT / "scripts/survivor-advanced-art.js").read_text(encoding="utf-8")
    source = replace_once(source,'const s=Cn(t),n=Qs(t),o={...t.look},i={...t.look};','let s=Cn(t);const n=Qs(t),o={costume:"",...t.look},i={...o},costume=survivorStylistSelect(i,id=>{i.costume=id;u="";g()});')
    source = replace_once(source,'i.cloth===o.cloth,g=()=>{const E=yu(i.gender);','i.cloth===o.cloth&&i.costume===o.costume,g=()=>{s=Cn({...t,look:i});costume.value=i.costume;const E=yu(i.gender);')
    source = replace_once(source,'E.look={...E.look,hair:i.hair,hairColor:i.hairColor,cloth:i.cloth}', 'E.look={...E.look,hair:i.hair,hairColor:i.hairColor,cloth:i.cloth,costume:i.costume}')
    assert source.count("yu(i.gender)")==2
    source = source.replace('yu(i.gender)','(["summoner","spirit_handler"].includes(s)?Array.from({length:10},(_,index)=>index+1):yu(i.gender))')
    source = replace_once(source,'nb(i.gender,i.hair)','["summoner","spirit_handler"].includes(s)?{json:"advanced/doram_head"+i.hair+"_"+i.gender+".json",palettes:9}:nb(i.gender,i.hair)')
    source = replace_once(source,'ss("st-hair").textContent=`${E.indexOf(i.hair)+1} / ${E.length}`','survivorHairChoice(E,i.hair,id=>{i.hair=id;u="";g()})')


    source = replace_once(source, 'function Cn(a){const e=a.promotion??a.job;', 'function Cn(a){const body=(a.job==="druid"&&["wolf","raptor"].includes(drForm(a))?drAppearance(a):survivorCostumeBody(a))??survivorBody(a);if(body)return body;const e=a.promotion??a.job;')
    # No campaign routes, skip rewards, or campaign save prompts in solo mode.
    source = replace_once(source, 'delete pt.goblin_camp;', 'delete pt.sunken_story;delete pt.prt_castle;delete pt.goblin_camp;')
    for token in ['story:"sunken_story",', '["sunken_story","Historia del Barco hundido",2],',
                  '["prt_castle","Castillo de Prontera",3],', 'va("stg-skip"),va("stg-story"),',
                  '...y().length>1?[["←/→","Historia / Partir"]]:[],']:
        source = replace_once(source, token, '')
    for left,right,replacement in [
        ('{id:"prt_castle",name:', '{id:"geffen",name:', ''),
        (',m=We.findIndex(y=>y.id===r.stageId),f=a&&m>=0', '}async function sW(', ';h();survivorSettle(r,i,e,a)'),
        ('function P3(a,e){', 'function Pc(a,e=!1)', ''),
        ('function OV(a){', 'function FV(a){', 'function OV(a){const c=st(a);if(c){EG(c,id=>K1(c,id));ce?.setNpcAlert("captain",false)}}'),
        (';C.classList.toggle("hidden",!!p.storyOnly)', '},u=()=>{ve("skill-tip"),r(),c()}', ';C.disabled=!p.map||(!picker.raid?.custom&&!b.unlocked);C.textContent=d("Partir");C.classList.add("primary")'),
        (',va("stg-skip").onclick=', ';const g=()=>document.querySelector("#stg-list .stg-card.sel")', ''),
        ('const v=i(b),x=Tt(p.mvp.id);', 'return`<button class="stg-card', 'if(!picker.maps[b].length)return"";const v=i(b),info=survivorStageInfo(p.id,picker.maps[b]),x=Tt(info.face);'),
        ('const p=We[o],b=Ym(a,o,s),v=i(o),x=new URL', 'const C=va("stg-go");', 'const p=We[o],b=Ym(a,o,s),v=picker.raid?.custom?{cls:"open",text:"可挑戰"}:i(o);va("stg-detail").innerHTML=survivorStageDetail(p,v,picker.maps[o]);'),
    ]:
        start = source.index(left)
        end = source.index(right,start)
        source = source[:start] + replacement + source[end:]
    source = replace_once(source, 'd("Nv {n}",{n:p.levels})', 'd("Nv {n}",{n:info.levels})')
    source = replace_once(source, '<small>MVP ${jo(uu(p.mvp.id))}</small>', '<small title="${jo(info.fullLabel)}">${jo(info.label)}</small>')
    source = replace_once(source, 'const h=t,m=Xe[h.id],f=m.group?', 'const h=t,m=survivorFinalDef(this,h.id),f=m.group?')
    source = replace_once(source, 'cleared:Xm(n,s.mvp.id),storyOk:true', 'cleared:(a.stagesCleared??[]).includes(s.id),storyOk:true')
    source = replace_once(source, 's&&(!s.story||e.win)&&((l=e.mvps)!=null&&l.includes(s.bosses[s.bosses.length-1].id))', 's&&e.win&&supportsTimedSoloExpedition(s)')
    source = replace_once(source, 'function EG(a,e,t){', 'function EG(a,e,t,privateRaid){')
    source = replace_once(source, 'const available=Ff(a,s),last=', 'const picker=survivorMapPicker(a,(groups,detailOnly)=>{if(!groups[o]?.length)o=groups.findIndex((rows,index)=>rows.length&&Ym(a,index,s).unlocked);if(o<0)o=groups.findIndex(rows=>rows.length);if(detailOnly)c();else u()},privateRaid);const available=Ff(a,s),last=')
    source = replace_once(source, 've("stages"),e(We[o].id)', 'survivorDeparturePool={stage:We[o].id,maps:picker.maps[o],finalId:picker.finalId},ve("stages"),e(We[o].id)')
    # Reuse the live progression, gear creation and pity path in a detached batch.
    source = replace_once(source, 'function Rw(a,e){', 'function Rw(a,e,draft){if(e.customRaid)return gauntletSettle(e,survivorSolo?a:null);')
    source = replace_once(source, 'YI(a);for(const c of survivorAutoSellLoot(a,e))',
                          'draft||YI(a);for(const c of survivorAutoSellLoot(a,e,draft))')
    source = replace_once(source, 'const runPity=survivorSettleMvpCards(a,e);',
                          'const runPity=survivorSettleMvpCards(a,e,draft?.wallet);')
    source = replace_once(source, 'return io(a,runPity),survivorCreditRunZeny(a,e)',
                          'if(draft)return survivorCreditOffline(draft,e,runPity);return io(a,runPity),survivorCreditRunZeny(a,e)')
    source = replace_once(source, 'function jc(){Mg()', 'function jc(){if(survivorResumeOffline())return;Mg()')
    source = replace_once(source,'Nf(ss("st-clothcolors"),g9(s,i)', 'survivorDyeLabel(g9(s,i),i.cloth,T=>{i.cloth=T;u="";g()}),Nf(ss("st-clothcolors"),g9(s,i)')
    # Ensure only the latest panel owns the avatar canvas, including job swaps.
    source = replace_once(source,'const P=performance.now(),X=Z=>{if(I)return;const ae=Math.floor((Z-P)/120);if(Xg', 'const owner=Symbol();Se("cp-avatar").survivorOwner=owner;const P=performance.now(),X=Z=>{if(I||Se("cp-avatar").survivorOwner!==owner)return;const ae=Math.floor((Z-P)/120);if(Xg')
    # The demo still uses the arena scenery. Retire the tower route, not its
    # shared map or previously earned cosmetics and character records.
    source = replace_section(source, 'function g9(a,e){const t=Um(a,e.gender)', 'let Po=null', 'function g9(a,e){const body=ZE(a,e.gender);return [...new Set([0,...(body?.jobDyes??[]),...Um(a,e.gender),...$h().map(x=>x.row)])]}function Lv(){return undefined}')
    source = replace_once(source, 'c.title=u?`${m} — ${u}`:m;', 'c.title=n&&l>=101?"職業染色 "+(l-100):u?`${m} — ${u}`:m;c.setAttribute("aria-label",c.title);if(n&&l>=101)c.dataset.jobDye=l-100;')
    source = replace_once(source, 'gt("stylist"),y9(()=>Po&&g())', 'gt("stylist")')
    source = replace_once(source, 'function Ah(a){try{const e=ds.getItem(xa(Sw+a)),t=e?JSON.parse(e):null;return',
                          'function Ah(a){try{const e=ds.getItem(xa(Sw+a)),t=e?JSON.parse(e):null;if(["endless","sunken_story","prt_castle"].includes(t?.stage))return null;return')
    source = replace_once(source, 'async function Zi(...a){if(!X0)', 'async function Zi(...a){if(survivorResumeOffline())return;if(["endless","sunken_story","prt_castle"].includes(a[3]))return;if(!X0)')
    source = source.replace(',"#towerkeeper"', '')
    for row in [',["goblin_camp","Campamento goblin",4],["goblin_throne","Trono goblin",5]', ',["goblin_camp","Campamento goblin"]']:
        source = replace_once(source, row, '')
    source = replace_once(source, 'function en(){return!!se&&!Mt()}function Uc(){return se&&!se.guest?se.token:void 0}', 'function en(){return false}function Uc(){}')
    source = replace_once(source, 'const ec=Number(new URLSearchParams(location.search).get("demo"))||0;', 'const ec=0;')
    for var in ('e','t'):
        source = source.replace('try{'+var+'=new WebSocket(this.url)}catch{return this.retry()}', 'return;')
    source = replace_once(source, 'new WebSocket(t.href)', 'null')
    # One target settlement for direct and secondary hits. Keep the original
    # pre-defence amount and accuracy profile, never the first victim's HP loss.
    source = replace_section(source, 'const n=this.stats,o=s.final===!0;let i=',
                             'e.def.boss==="mvp"&&!e.trap&&(this.mvpDealt+=y)', '''
const n=this.stats,h=t<=0,r=e.guardUntil>this.time,g=50*(e.def.scale??1);
const runeSpell=this.runes&&(s.survivorAttackKind==="magic"||s.survivorAttackKind==="singleMagic")&&(s.runeLink??runeSkill(this,s.src));
let f=!runeSpell&&!h&&!s.final&&(survivorFusionCritical(this,s)||(s.survivorCritical??(survivorSkillCanCrit(s.src)&&ge()<survivorCriticalChance(this,e,s))));
const attack={hit:s,raw:t,accuracy:survivorAccuracy,critical:f};
const survivorContact=survivorContactHit(this,s);
let {damage:survivorSettled,elementRate:u}=survivorTargetDamage(this,e,attack);
if(!h&&!(survivorSettled>0))return;
const sac=this.highSacrifice;
if(!h&&s.src===this.basicAttack&&sac?.left>0&&!s.survivorSecondary){
  const cost=Math.max(1,Math.floor(n.maxHp*.09));
  if(this.hp>cost){
    this.hp-=cost;
    sac.left--;
    const basis=Math.max(1,Math.floor(survivorSkillMaxHp(n)*.09));
    survivorSettled+=Math.floor(basis*(.9+.1*sac.rank));
  }
}
if(r&&!s.final)e.onGuardHit?.();
if(!h&&!s.final&&renewalCanonicalElement(s.element)==="Fire")delete e.survivorCrystalUntil;
const survivorBeforeReduction=h?0:Math.max(1,Math.round(survivorLexDamage(this,e,survivorSettled,s)));
let runeValue=survivorBeforeReduction,runeFeedback;
if(!h&&!s.runeEcho&&(this.runes||this.runeAura)){
 const direct=runeDirect(this,e,s,runeValue,f);
 f=direct.critical;
 runeValue=this.runes?runeHit(this,e,f?{...s,survivorCritical:true}:s,direct.value,survivorAccuracy,direct):direct.value;
 runeFeedback=direct.cueCore;
}
if(this.runes&&!s.mirrorBatch&&!s.resonancePulse){runeValue=runeCoreDamage(this,s,runeValue);if(!h&&runeValue>0)runeValue*=fourCombo(this,e,s)}
if(!h&&s.mirrorSeed)mirrorStore(this,e,s,runeValue);
if(!h&&this.runes?.resonanceEnabled&&!s.resonancePulse)resonanceRecord(this,e,s,runeValue);
if(!h&&this.runes?.styleOn){rockFuse(this,e,s,runeValue);tearFinish(this,e,s,runeValue)}
if(!h&&this.runes?.styleOn)runeValue=moveSettle(this,e,s,runeValue);
let y=survivorRaidDamage(e,e.runeGuard?runeGuard(this,e,s,runeValue):runeValue,this);
if(!h&&this.runes)y=runeCull(this,e,s,y);
if(!h)this.logDamage(s.src,s.part??"Golpe",y,e.hp,y,!!f);
if(!h&&y>0)survivorSkillHitCue(this,e,s,runeFeedback);
''')
    # Return only this hit's settled damage. HP can be frozen (training/world)
    # and nested attacks may deal other damage before this call returns.
    source = replace_once(source, 'this.events.onBosses(this.bosses)}stealMorale(e,t){',
                          'this.events.onBosses(this.bosses);return y}stealMorale(e,t){')
    # Drop native boss actions, including Snake Lord seals and their HP refund.
    source = replace_section(source, 'const Ec={eclipse:', ',Uy={bacsojin:', 'const Ec={}')
    source = replace_section(source, 'function YO(a,e,t,s,n,o,i){', 'function F2(a)', '')
    source = replace_section(source, 'const R=p.def.ranged,B=', 'z&&(q=0)',
                             'const B=!!p.def.boss,R=survivorMonsterRange(p),z=!D&&!L&&!T&&M<=R&&survivorImpactClear(this,p.x,p.y,b.x,b.y);')
    source = replace_section(source, 'p.def.damage>0&&!(p.def.boss&&((y=Ec[p.def.id])', '&&p.attackCd<=0',
                             '!(v&&!C&&!L&&!T&&!D&&p.attackCd<=0&&survivorMobTurn(this,p,M,z))&&p.damage>0&&z')
    source = replace_once(source, 'p.attackCd=survivorMvpAttackInterval(this,p)??1.4;', 'p.attackCd=survivorMonsterInterval(this,p);')
    source = replace_once(source, 'this.hurtPlayer(p.damage,p,false,undefined,true)', 'survivorMonsterSwing(this,p)')
    source = replace_section(source, 'if(R&&v&&M<R.range', 'p.updateView(t,this.time)}for(const p of i)this.hatch', '')
    source = replace_once(source, 'if(e.def.damage>0&&!c.dead&&m<e.def.radius+16', 'if(e.damage>0&&!c.dead&&m<=survivorMonsterRange(e)')
    source = replace_once(source, 'e.face(u,h),e.attackCd=1.4;', 'e.face(u,h),e.attackCd=survivorMonsterInterval(this,e);')
    source = replace_section(source, 'const f=e.def.ranged;if(f&&!c.dead', '}netSpawn(e,t,s,n,o,i,r)', '')
    source = renewal_only_combat(source)
    source = replace_once(source, 'hq as qn,hr as uq,hs as hq,ht as pq,', '')
    source = replace_section(source, 'let o=Date.now();const i=window.setInterval(()=>{Date.now()-o<AV', 've("loading");survivorRegisterSourceSkills()', """
let o=Date.now();
const i=window.setInterval(()=>{
  if(Date.now()-o>=AV)Gt.fail("載入時間較長，按此重試");
},5000);
try{
  await re.load(u=>{o=Date.now();n.textContent="載入中… "+Math.round(u*100)+"%";Gt.progress(u)});
}catch(error){
  const reason=error.startupStatus===404?"素材版本已更新":error.startupStatus===0?"素材下載中斷":
    error.startupStatus?"素材下載失敗（"+error.startupStatus+"）":"素材讀取失敗";
  n.textContent=reason;Gt.fail(reason+"，按此重試");console.error(error);return;
}finally{clearInterval(i)}
""")
    source = replace_once(source,'e.onclick=()=>void Rb(!0).then(N=>N||location.reload())','e.onclick=()=>{const url=new URL(location.href);url.searchParams.set("retry",Date.now());location.replace(url)}')
    # Account statistics read all characters, including older partial saves.
    source = replace_once(source, 'function BI(a){a={...a};',
                          'function BI(a){a={...a,record:{bestTime:0,bestLevel:0,bestKills:0,totalKills:0,runs:0,wins:0,...a.record}};')
    # Respect accessory card sides when equipping a dual-slot item.
    source = replace_once(source, "const o=uI(n,a.job),i=", "const o=uI(n,a.job).filter(slot=>capsuleCardsAllowSlot(s,slot));if(!o.length||(n.slot==='acc'&&t&&!o.includes(t)))return;const i=")
    source = replace_once(source, "X&&W5(t.job,X,Da)&&", 'X&&W5(t.job,X,Da)&&capsuleCardsAllowSlot(P,Da)&&')
    source = replace_once(source, "function W5(a,e,t){", "function W5(a,e,t){if(!capsuleSlotAllowed(e,t))return false;")
    for expr, var in (('((Ie=ua.find(rt=>rt.gear===Ae[J.itemId].slot))==null?void 0:Ie.name)??""','Ae[J.itemId]'),('((i=ua.find(r=>r.gear===(e==null?void 0:e.slot)))==null?void 0:i.name)??""','e')):
        source = replace_once(source, expr, f'(survivorSlotLabel({var})||({expr}))')
    source = replace_once(source, "function uI(a,e){return ua.filter(t=>t.gear===a.slot", "function uI(a,e){return ua.filter(t=>capsuleSlotAllowed(a,t.id)&&t.gear===a.slot")
    source = replace_once(source, "baseExp:g.charExp.base,jobExp:g.charExp.job,", "baseExp:g.charExp.base/(g.capsuleBuffs?.exp?2:1),jobExp:g.charExp.job/(g.capsuleBuffs?.exp?2:1),")
    source = replace_once(source, 'game.applyStatus(target, {slow: seconds, src: weapon.id});\n      break;\n    case "blessing":',
                          'game.applyStatus(target, {slow: seconds, src: weapon.id});capsuleCastBuff(game,"slowShield");\n      break;\n    case "blessing":')
    source = replace_once(source, 'stats.ext.renewalFury=rank;stats.critChance+=(75+25*rank)/1000;});',
                          'stats.ext.renewalFury=rank;stats.critChance+=(75+25*rank)/1000;});if(weapon.id==="fury")capsuleCastBuff(game,"ifrit");')
    source = replace_once(source, "function survivorRenewalStats(game, stats) {", "function survivorRenewalStats(game, stats) { capsuleApplyBuffs(game,stats);capsuleProcStats(game,stats,traitBonuses);")
    source += "\nconst baseGear=" + json.dumps(prizes,ensure_ascii=False) + ";\n"
    source += "const ltGear=" + json.dumps(lt_gear,ensure_ascii=False) + ";\n"
    source += "const capsuleNotes=" + json.dumps({k:v[0] for k,v in capsule_info.items()},ensure_ascii=False) + ";\n"
    source = replace_once(source, 'if(enemy.newPoison===12717)stats.flee-=', 'if(enemy.gospelDef>game.time)stats.hardDef=0;if(enemy.gospelFlee>game.time)stats.flee=0;if(enemy.newPoison===12717)stats.flee-=')
    # Reveal ordinary concealment to this solo player without touching boss phase timers.
    source = replace_once(source,"enemy.hiddenUntil=enemy.survivorConcealedUntil=now+Math.min(5,duration/1000);",
                          "enemy.survivorConcealedUntil=now+Math.min(5,duration/1000);enemy.hiddenUntil=survivorVisibleDeadline(game,enemy);")
    source = replace_once(source,"enemy.hiddenUntil = enemy.survivorConcealedUntil;",
                          "enemy.hiddenUntil = survivorVisibleDeadline(game,enemy);")
    source += (capsule_dir / "survivor-sealed.mjs").read_text().replace('import {zenyAvailable,spendZeny} from "./survivor-solo-controls.mjs";','').replace("export function ", "function ").replace("export const ", "const ")
    source += "const depthGear="+json.dumps([w for w in frontier if w.get("series")],ensure_ascii=False)+";const frontierGear="+json.dumps([w for w in frontier if not w.get("series")],ensure_ascii=False)+";\n"
    source += "\n"+(capsule_dir/"survivor-vault.js").read_text(encoding="utf8")+"\n"
    source += "\nconst tabletBook="+(capsule_dir/"survivor-tablets.json").read_text(encoding="utf8")+";\n"
    source += (capsule_dir/"survivor-tablets.js").read_text(encoding="utf8")+"\n"
    source = replace_once(source, 'sk=I=>{document.querySelectorAll("#charpanel .tab-btn")', 'sk=I=>{if(I==="gearsets"){svSetPanel(a,changed=>{t=st(a);if(changed){K3();svCoreUseJob(t.job);e.onBack();return}Vh="";Ja()});return}document.querySelectorAll("#charpanel .tab-btn")')
    source = replace_once(source,'const x=Pt(),k=Zm();let M=0;x.inventory=x.inventory.filter','const x=Pt(),k=Zm();if(!svDetach(x,o,msg=>confirm(msg)))return;let M=0;x.inventory=x.inventory.filter')
    source = replace_once(source,'J5(t,P.uid),F4(P.uid)','if(!svReleaseItem(P.uid))return;J5(t,P.uid),F4(P.uid)')
    source = replace_once(source, 'function ZI(a){const e=Pt();','function ZI(a){const e=Pt();if(e.capsuleState?.gearSets)delete e.capsuleState.gearSets[a];if(e.customRunes)delete e.customRunes[a];')
    source += "const shadowBook="+(capsule_dir / "survivor-shadow.json").read_text()+";\n"
    source += (capsule_dir / "survivor-shadow.mjs").read_text().split("\n",1)[1].replace("export function ", "function ").replace("export const ", "const ")
    source += '\nimport {costumeCatalog,costumeBytes} from "./soul_linker-JI7_ZzFw.js";\n'
    source += "const costumeJobs="+(capsule_dir/"survivor-costume-stones.json").read_text(encoding="utf8")+";\n"
    source += (capsule_dir/"survivor-wardrobe.mjs").read_text(encoding="utf8").replace("export function ","function ")
    source = replace_once(source,'function Yf(a){return{job:a.job,','function Yf(a){return{job:a.job,body:Cn(a),')
    source = replace_once(source,'const i=e.promotion??e.job;s=await Ta(e.peco?`${i}_peco`:i,e,e.equip)', '[s]=await Promise.all([Ta(survivorPeerBody(e),e,e.equip),e.pet&&fg(e.pet)?re.loadSheets([Wo(e.pet)]):null])')
    source = replace_once(source,'return iI(a,s,e)}const my=', 'return {...iI(a,s,e),wardrobe:costumeState(Pt(),a).outfit}}const my=')
    source = replace_once(source,'const Wh=async I=>{const P=Qs(t,I),X=JSON.stringify(P);','const Wh=async (I,outfit)=>{const P=Qs(t,I);if(outfit)P.wardrobe=outfit;const X=JSON.stringify([Cn(t),t.look,P]);')
    source = replace_once(source,'z=()=>{const I=["head_top"' , 'shadowView={back:false,slot:"weapon"},z=()=>{const exportButton=Se("gear-export");exportButton.onclick=()=>survivorExportEquipment(t,h,exportButton);if(shadowPanel(t,shadowView,z,outfit=>Wh(undefined,outfit)))return;const I=["head_top"')
    source += "const enchantDB="+(capsule_dir / "survivor-enchants.json").read_text()+";\n"
    source += (capsule_dir / "survivor-enchant.mjs").read_text().split("\n", 1)[1].replace("export function ", "function ")
    source = replace_once(source,"XI(a)&&(s=!0),s&&(Yo(a),sd(e)),e}",
        """XI(a)&&(s=!0),capsuleReturnWrongCards(a,e)&&(s=!0),
        s&&!survivorPersistRepair(a,e)&&(Yo(a),sd(e)),e}
function survivorMigrateCash(wallet){
  if(!Object.hasOwn(wallet,"kafra"))return !!bankSurplusZeny(wallet);
  const cash=wallet.zeny??0,legacy=wallet.kafra??0;
  if(!Number.isSafeInteger(cash)||cash<0||!Number.isSafeInteger(legacy)||legacy<0||!Number.isSafeInteger(cash+legacy))
    throw new RangeError("存檔金額超出範圍");
  wallet.zeny=cash+legacy;
  delete wallet.kafra;
  bankSurplusZeny(wallet);
  return true;
}
// Deterministic subset of the normal roster loader. Never roll gear, award
// starters, change hero stats or use the current player's wallet during replay.
function survivorRepairSave(wallet,roster){
  const inv=new Map(wallet.inventory.map(i=>[i.uid,i]));
  if(inv.size!==wallet.inventory.length)return false;
  const moved=survivorMigrateSealed(wallet);
  let changed=survivorMigrateCash(wallet)||moved;
  for(const hero of roster){
    for(const [slot,uid] of Object.entries(hero.equipped)){
      const item=inv.get(uid);
      if(uid&&(!item||(["acc1","acc2"].includes(slot)&&!capsuleSlotAllowed({id:item.itemId},slot)))){
        delete hero.equipped[slot];
        changed=true;
      }
    }
  }
  // Only the non-random capsule branch of WI is eligible.
  if(WI(wallet.inventory.filter(i=>isCapsuleEquipment(i.itemId)),roster))changed=true;
  if(XI(wallet))changed=true;
  if(capsuleReturnWrongCards(wallet,roster))changed=true;
  return changed;
}
// Retain raw character and wallet fields that the runtime projection omits.
// Use this narrow write only when it agrees with the actual loader's output.
function survivorPersistRepair(wallet,heroes){
  const originalHeroes=Lw(xa(Cw));
  if(!Array.isArray(originalHeroes)||originalHeroes.length!==heroes.length||originalHeroes.some(c=>!c.starterGiven||(c.levelRules??1)<6))return false;
  const raw=Lw(xa(Ir));
  if(!raw?.inventory||!raw.cards)return false;
  const roster=structuredClone(originalHeroes);
  if(!survivorRepairSave(raw,roster))return false;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(!same(raw.inventory,wallet.inventory)||!same(raw.cards,wallet.cards)||
     !roster.every((h,i)=>h.id===heroes[i].id&&same(h.equipped,heroes[i].equipped)))return false;
  jw(xa(Ir),raw);
  if(!same(roster,originalHeroes))jw(xa(Cw),roster);
  return true;
}
""")
    source += (capsule_dir / "survivor-capsule.mjs").read_text().replace('import {zenyAvailable,spendZeny} from "./survivor-solo-controls.mjs";','').replace('import cardDatabase from "./survivor-renewal-drop-items.json" with {type:"json"};','').replace('Object.fromEntries(Object.values(cardDatabase.items).filter(t=>t.Type==="Card").map(t=>[t.Id,t]))','survivorOriginalCards').replace('import {enchantApply,enchantCompatible,enchantEntry} from "./survivor-enchant.mjs";','').replace('import depthGear from "./survivor-depth-gear.json" with {type:"json"};','').replace('import frontierGear from "./survivor-frontier.json" with {type:"json"};','').replace('import {baseGear,ltGear} from "./survivor-tw-gacha.mjs";','').replace("export function ", "function ").replace("export const ", "const ")
    bundle.write_text(source, encoding="utf-8")

    shared = client / "build" / "soul_linker-JI7_ZzFw.js"
    source = shared.read_text(encoding="utf-8").replace('"ro-survivors.', '"survivor-solo.').replace('"ro-survivors-', '"survivor-solo-')
    source = replace_once(source,'Vr(1201,"weapon",{jobs:["thief","ninja"]','Vr(1201,"weapon",{jobs:["thief","ninja","super_novice"]')
    source = replace_once(source,'s=lV(e.gender,e.hair)', 's=["summoner","spirit_handler"].includes(t)?{json:"advanced/doram_head"+(1+(Math.max(1,e.hair||1)-1)%10)+"_"+e.gender+".json",palettes:9}:lV(e.gender,e.hair)')
    # Switch-only class. Keep the native creation roster (tm) unchanged.
    source = replace_once(source, 'const nO=[...tm,...sc]', 'const nO=[...tm,...sc,{id:"druid",name:"德魯伊",desc:"自然與化身",hp:40,speed:150,armor:0,start:"ro_dr_ice_totem",castAction:"cast",tier:"extended",scaling:"melee"},{id:"summoner",name:"召喚師",desc:"杜蘭族",hp:48,speed:150,armor:0,start:"ro_su_bite",castAction:"attack",tier:"extended",scaling:"ranged"},{id:"super_novice",name:"超級初學者",desc:"超級初學者",hp:40,speed:150,armor:0,start:"bash",castAction:"attack",tier:"extended",scaling:"melee"}]')
    source = replace_section(source, "function TP(t,e,a){", "function aJ(t,e,a,o){",
                             (ROOT / "scripts/survivor-weapon-art.js").read_text(encoding="utf8"))
    source = replace_once(source,'"cartBack","shieldBack","body","head","hg0"','"cartBack","robeBack","shieldBack","body","head","robeFront","hg0"')
    source = replace_once(source,'t.drawImage(d.sheet.canvas,c.x,c.y','t.drawImage(c.canvas??d.sheet.canvas,c.x,c.y')
    source += (capsule_dir/"wardrobe-art.js").read_text(encoding="utf8")
    # Keep the alternate body, but resolve equipment through its original job.
    source = replace_once(source,'t=kP(t);const i=b=>b?C0(b,0)','t=kP(t).replace(/_alt$/,"");const i=b=>b?C0(b,0)')
    source = replace_once(source,'function aJ(t,e,a,o){var n,r,i;', 'function aJ(t,e,a,o){if(typeof e==="string")e=e.replace(/_alt$/,"");var n,r,i;')
    source = replace_once(source,'return{body:c,head:u,weapon:m,shield:h,cart:p,','const robe=await costumeLayers(a.wardrobe,r,f).catch(console.warn);return{robe,body:c,head:u,weapon:m,shield:h,cart:p,')
    source = replace_once(source,'return b&&f("shieldBack"','return mV.has(v)||f("robeBack",t.robe,!0),b&&f("shieldBack"')
    source = replace_once(source,'f("head",t.head,!0),t.headgear','f("head",t.head,!0),mV.has(v)&&f("robeFront",t.robe,!0),t.headgear')
    source = replace_once(source,"n=o?(l=Lo[o])==null?void 0:l.wtype:void 0","n=o?af(o):void 0")
    source = replace_once(source,"dV(t,r,a.weapon,a.offhand)??TP(",
                          "dV(t,r,a.weapon,a.offhand)??dV(n?.weaponParents?.[t],r,a.weapon,a.offhand)??TP(")
    source = replace_once(source,'if(e-n.lastUsed<YN)continue;',
                          'if(e-n.lastUsed<YN&&!this.towerRetired?.has(s))continue;')
    source = replace_once(source,'pruneBatches(){const e=performance.now();',
                          'warmTowerSheet(s){if(!this.gone&&!this.restoring&&!zu(s))this.renderer.initTexture(hn(s))}pruneBatches(){const e=performance.now();')
    # Tower sprite blobs have no path extension. Keep Pixi's normal texture loader.
    source = replace_once(source, 'return $d(t,LL)||Yd(t,qL)',
                          'return t.startsWith("blob:")&&t.endsWith("#tower.png")||$d(t,LL)||Yd(t,qL)')
    if cloud_url:
        # All persistent game writes, including gear, cards, pets and run checkpoints.
        source = replace_once(source, "if(a===null)return localStorage.setItem(t,e);",
            'if(a===null){if(localStorage.getItem(t)===e)return;localStorage.setItem(t,e);window.dispatchEvent(new CustomEvent("survivor-save-changed",{detail:t}));return}')
        source = replace_once(source, "if(e===null)return localStorage.removeItem(t);",
            'if(e===null){if(localStorage.getItem(t)===null)return;localStorage.removeItem(t);window.dispatchEvent(new CustomEvent("survivor-save-changed",{detail:t}));return}')
    # Renewal statpoint.yml, Base 1–200. Transcendent bonus is applied per active route.
    budget = (ROOT / "scripts" / "survivor-stat-points.json").read_text(encoding="utf-8").strip()
    source = replace_once(source,'function NP(t){return Math.floor((t-1)/10)+2}', 'function NP(t){return t<100?Math.floor((t-1)/10)+2:16+4*Math.floor((t-100)/5)}')
    source = replace_once(source,'function dU(t){let e=iU;for(let a=1;a<t;a++)e+=Math.floor(a/5)+3;return e}', 'const survivorStatPoints='+budget+';function dU(t){return survivorStatPoints[Math.min(200,t)]}')
    # The retired smith's multiplier and rank-based ore descriptions have no callers.
    source = re.sub(r'"(?:Refinado \+\{n\}: ×\{m\}|Refina (?:cualquier pieza|armas|armaduras)[^"]*)":"[^"]*",', '', source)
    source = renewal_damage_engine(source)
    # Renewal bolts use the same damage cards as other attacks. Remove the
    # native three-bolt exclusion from both regular and tower rolls.
    source = replace_once(source, ',qw=["firebolt","coldbolt","lightning"]', '')
    source = replace_once(source, 's=qw.includes(this.id),n=e==null', 's=!1,n=e==null')
    # A temporary exclusion set lets sibling cards offer different upgrades.
    source = replace_once(source, 'rollUpgrade(e){const a=XP()', 'rollUpgrade(e,blocked){const a=XP()')
    source = replace_once(source, 'n=e==null?void 0:e.upBanned.get(this.id);if(a<ml)',
                          'n=blocked??e?.upBanned.get(this.id);if(a<ml)')
    source = replace_once(source, 'rollTower(e,a){return this.withDmgSpeed(', 'rollTower(e,a,blocked){return this.withDmgSpeed(')
    source = replace_once(source, 'qw.includes(this.id),a==null?void 0:a.upBanned.get(this.id),a))',
                          '!1,blocked??a?.upBanned.get(this.id),a))')
    # The manifest stores both body sets and equipment overlays under bard.
    source = replace_once(source, 'function kP(t){return t.endsWith("_peco")',
                          'function kP(t){if(t==="dancer")return "bard";return t.endsWith("_peco")')
    # Both second jobs have independent skill trees and saves.
    source = replace_once(source, 'name:"Bard",nameF:"Dancer",', 'name:"Bard",')
    source = replace_once(source, 'for(const t of[...tm,...sc])Wn(t,',
                          'sc.splice(sc.findIndex(job=>job.id==="bard")+1,0,{...sc.find(job=>job.id==="bard"),id:"dancer",name:"Dancer"});for(const t of[...tm,...sc])Wn(t,')
    source = replace_once(source, 'const e=new Set(t.jobs);for(const a of sc)',
                          'const e=new Set(t.jobs);if(e.has("bard")){if(t.wtype==="채찍")e.delete("bard");if(t.wtype!=="악기")e.add("dancer")}for(const a of sc)')
    # Verified Divine Pride twRO names; distinguish same-name Goblin variants by native ID.
    for native_id, old_name, twro_name in (
        ("coco", "Coco", "松鼠"),
        ("flora", "Flora", "噬人花"),
        ("thief_bug_female", "Thief Bug Female", "浮勒盜蟲"),
        ("goblin_2", "Goblin", "鏈錘哥布靈"),
        ("goblin_3", "Goblin", "大斧哥布靈"),
        ("goblin_4", "Goblin", "鎯頭哥布靈"),
        ("goblin_5", "Goblin", "刺錘哥布靈"),
    ):
        source = replace_once(source, f'Q({{id:"{native_id}",name:"{old_name}",',
                              f'Q({{id:"{native_id}",name:"{twro_name}",')
    # Register RAGX-imported MVPs before Coffee derives the monster and card pools.
    # Original stats are sourced from the existing Renewal catalog. Radius/scale
    # are provisional Coffee world geometry; no other boss's skills are inherited.
    monsters = json.loads((ROOT / "scripts" / "survivor-renewal-monsters.json").read_text(encoding="utf-8"))["monsters"] | raid["monsters"]
    priority = json.loads((ROOT / "scripts" / "survivor-priority-sources.json").read_text(encoding="utf-8"))
    # Renewal Yao Jun is a normal monster. Only a selected final becomes elite.
    source = replace_once(source, 'Q({id:"hyegun",name:"Hyegun",level:29,hp:15e4,speed:105,damage:58,exp:700,radius:26,boss:"mini",undead:!0,scale:1.35});',
                          '')
    # Replace the former mini-boss definition before registering the normal spawn.
    source = replace_once(source, 'Q({id:"dancing_dragon",name:"Dancing Dragon",level:27,hp:15e4,speed:125,damage:48,exp:500,radius:60,boss:"mini",scale:2.7});', '')
    definitions = []
    card_defs = ['de(%d,"sealed_%d","%s",3,[]);' % (r["record"]["Id"],r["record"]["Id"],r["slot"]) for r in sealed_meta]
    registered_cards = set()
    priority += raid["priority"]
    captain_cards = {str(e["Id"]):e["Name"] for e in json.loads((ROOT/"scripts/survivor-renewal-drop-items.json").read_text(encoding="utf8"))["items"].values() if 300585<=e["Id"]<=300602}
    assert len(captain_cards)==18
    apostles = {"27322":"魔神使徒阿哈特卡片","27323":"魔神使徒許乃任卡片"}
    card_defs.extend('de(%s,"raid_3097","accessory",3,[]);' % cid for cid in apostles)
    card_defs.extend('de(%s,"raid_22370","weapon",3,[]);' % cid for cid in captain_cards)
    card_defs.extend('de(%s,"vt_%s","%s",1,[]);' % (cid,cid,"shoes" if cid in ("300933","300671") else "headgear") for cid in vt_cards)
    card_defs.extend('de(%s,"bio_%s","accessory",1,[]);' % (cid,cid) for cid in range(301051,301063))
    card_defs.append('de(27262,"raid_2564","accessory",1,[]);')
    for entry in priority:
        tier = 3 if monsters[str(entry["mob"])]["Modes"].get("Mvp") else 1
        if entry["card"] is None or entry["card"] in registered_cards:
            continue
        registered_cards.add(entry["card"])
        card_defs.append('de(%d,"%s","%s",%d,[]);' % (entry["card"], entry["id"], entry["slot"], tier))
    for native_id, original_id, name, is_mvp in (
        *((e["id"], str(e["mob"]), e["name"], monsters[str(e["mob"])]["Modes"].get("Mvp")) for e in priority if e["card"] != 4557),
        ("hyegun", "1512", "妖君", False),
        ("orc_lord", "1190", "獸人酋長", True), ("amon_ra", "1511", "古埃及王", True),
        ("mimic", "1191", "邪惡箱", False), ("vorit", "1032", "木乃伊犬", False),
        ("arclouse", "1194", "卷甲蟲", False), ("ancient_mummy", "1297", "狂暴木乃伊", False),
    ):
        row = monsters[original_id]
        definition = {"id": native_id, "name": name, "level": row["Level"],
                      "hp": row["Hp"], "speed": 32000 / row["WalkSpeed"],
                      "damage": row["Attack"], "exp": row["BaseExp"],
                      "radius": 41 if is_mvp else 20, "scale": 1.5 if is_mvp else 1}
        if native_id == "hyegun":
            definition["undead"] = True
        if is_mvp:
            definition["boss"] = "mvp"
        definitions.append(definition)
    marker = 'Q({id:"osiris",name:"Osiris",'
    source = replace_once(source, marker, "".join("Q(" + json.dumps(row, ensure_ascii=False, separators=(",", ":")) + ");" for row in definitions) + marker)
    # Register missing boss cards before derived pools.
    source = replace_once(source, "de(4144,\"osiris\",\"accessory\",3,[CP(1)]);", "".join(card_defs) + "de(4144,\"osiris\",\"accessory\",3,[]);de(4135,\"orc_lord\",\"armor\",3,[]);de(4236,\"amon_ra\",\"shoes\",3,[]);de(4205,\"mimic\",\"accessory\",1,[]);de(4107,\"vorit\",\"shoes\",1,[]);de(4240,\"arclouse\",\"shield\",1,[]);de(4248,\"ancient_mummy\",\"shield\",1,[]);")
    source = replace_once(source, "stopped(e){return this.freezeUntil>e||this.stunUntil>e}",
                          "stopped(e){return this.freezeUntil>e||this.stunUntil>e||this.survivorSleepUntil>e||this.sirenUntil>e||this.survivorNoActionUntil>e||survivorBladeStopEnemyLocked(this,e)}")
    source = replace_once(source, 'ae(13160,"weapon",0,[X(.16),wP(1)],{jobs:["gunslinger"],rare:!0,wtype:"샷건"});',
                          'ae(13158,"weapon",0,[],{jobs:["gunslinger"],rare:!0,wtype:"개틀링건"});ae(13160,"weapon",0,[],{jobs:["gunslinger"],rare:!0,wtype:"그레네이드건"});')
    source = replace_once(source, 'new Set(["활","권총","라이플","샷건","수리검","롯드","악기"])',
                          'new Set(["활","권총","라이플","샷건","개틀링건","그레네이드건","수리검","롯드","악기"])')
    source = replace_once(source, '"양손도끼","활","권총","라이플","샷건","수리검","카타르"]);',
                          '"양손도끼","활","권총","라이플","샷건","개틀링건","그레네이드건","수리검","카타르"]);')
    source = replace_once(source, '샷건:"atk_gun",수리검:"atk_shuriken"',
                          '샷건:"atk_gun",개틀링건:"atk_gun",그레네이드건:"atk_gun",수리검:"atk_shuriken"')
    source = 'import {renewalBaseStats,renewalNaturalHpPerSecond} from "./survivor-renewal-stats.mjs";\n' + source
    run_items = (ROOT / "scripts/survivor-run-items.inc").read_text(encoding="utf-8")
    source = replace_section(source, ',Et={dmg:{curve:"damageMult"', 'for(const t of Object.values(xs))Wn(t,["name"]);', ';\n'+run_items)
    source = replace_once(source, 't.img=`runitems/${t.id}.png`', 't.img=`runitems/${t.art??t.id}.png`')
    source = replace_section(source, 'mt({id:"b_double"', 'mt({id:"b_plenty"', '')
    source = replace_section(source, 'const o=this.type!=="buff"&&this.type!=="orbit"&&!this.noRepeat,s=o&&!On(this)&&e.spendBuff("windWalk");', 'e.onSkillCast(this),e.stats.fireMirror', 'return ')
    source = replace_once(source, 'this.echo&&(this.echo.left-=e)<=0&&this.fireEcho(a),', '')
    source = replace_section(source, 'fireEcho(e){const a=this.echo.aim;', 'echoAim(e,a){', '')
    source = replace_once(source, 'clearScene(e){this.echo=null,', 'clearScene(e){')
    source = replace_once(source, 'const XU=.2;', '')
    source = replace_once(source, '["Doble casteo",t=>t.doubleChance,"pct"],', '')
    source = replace_once(source, 'critMult:1.6,doubleChance:0', 'critMult:1.4,doubleChance:0')
    source = replace_once(source, 'function MJ(t,e=1,a=""){const o=P0(t.str),s=P0(t.dex);', 'function MJ(t){')
    source = replace_once(source, 't.atkRanged=t.atk+o+3*s,t.atk+=3*o,t.matk+=3*P0(t.int),t.doubleChance+=IP*t.dex,',
                          # Apply missing gear flats once at finalization, after proc updates.
                          # Basic ATK and TW magic settlement read equipAtk/otherMatk separately.
                          'const level=t.ext?.renewalLoadout?.level??1;{const melee=renewalBaseStats(level,t),ranged=renewalBaseStats(level,t,"Bow");const song=t.ext.songAtkMultiplier??1;const frontAtk=t.ext.renewalFrontAtk={melee:2*melee.statusAtk*song,ranged:2*ranged.statusAtk*song};t.atk+=t.ext.renewalLoadout?.capsuleAtk??0;t.matk+=t.ext.renewalLoadout?.capsuleMatk??0;t.atkRanged=t.atk+frontAtk.ranged;t.atk+=frontAtk.melee;t.matk+=melee.statusMatk;t.critChance+=melee.criticalTenths/1000-.03;}')
    source = replace_section(source, 't.haste+=aU*t.agi,t.flee+=jP*t.agi,', 't.potionMult+=SU*t.vit,',
                             'const totalHp=hp=>(hp+(t.ext?.renewalLoadout?.baseHp??hp)*t.vit/100)*(1+t.maxHpPct+(t.vit>=80?.03*(t.ext?.renewalLoadout?.cardSpecial?.giantWhisperCount??0):0))*(t.ext?.songMaxHpMultiplier??1);if(t.ext?.skillMaxHp!=null)t.ext.skillMaxHp=totalHp(t.ext.skillMaxHp)*(t.berserk>0?.4:1);t.maxHp=totalHp(t.maxHp);t.regen+=t.ext?.renewalLoadout?.cardSpecial?.noRegen?0:renewalNaturalHpPerSecond(t)*Math.max(0,1+(t.ext?.renewalLoadout?.cardSpecial?.hpRecoveryRate??0)/100);')
    source = replace_once(source, 't.critChance+=tU*t.luk,t.flee+=oU*t.luk,t.doubleChance+=sU*t.luk,', '')
    # Basic projectiles stop on impact. Secondary hits are resolved by the combat step.
    source = replace_once(source, 'pierce:(s.coffeePierce?.()==null?', 'pierce:(this.id===a.basicAttack?0:s.coffeePierce?.()==null?')
    # Retain the original hyperbolic curve and knee. Only the damage asymptote changes.
    source = replace_once(source, 'Ap={dmg:[2,4],poison:[2,4],cd:[.5,1.2]}', 'Ap={dmg:[2,2.5],poison:[2,4]}')
    # Normal rarity weights give ~10 percentage points per damage pick.
    source = replace_once(source, 'xu={dmg:{base:.2,max:1/0}', 'xu={dmg:{base:.09,max:1/0}')
    source = replace_once(source, 'd=l.int?YP(a):i==="pierce"?', 'd=i==="dmg"?[9,10,12,13,15,15][a]/100:l.int?YP(a):i==="pierce"?')
    source = replace_once(source, '_u(o.dmg,Ap.dmg)', 'Xb("dmg",o.dmg)')
    source = replace_once(source, '_u(o.cd,Ap.cd)', 'o.cd')
    source = replace_once(source, 'li(t.areaRun,BP)', 'Math.min(3,t.areaRun)')
    source = replace_once(source, 'li(t.areaRun+a,BP)', 'Math.min(3,t.areaRun+a)')
    source = replace_once(source, 'xw(t.reachMult-1-t.reachBase)', 'Math.min(1.5,t.reachMult-1-t.reachBase)')
    source = replace_once(source, 'reach:a.reach+o.reach', 'reach:a.reach+Math.min(o.reach,Math.max(0,1.5-((e.stats.reachMult??1)-1-(e.stats.reachBase??0))))/(e.stats.reachMult||1)')
    source = replace_once(source, 'function Xb(t,e){const a=Ap[t];', 'function Xb(t,e){if(t==="dmg")return li(e,Ap.dmg);if(t==="area")return Math.min(3,e);if(t==="reach")return Math.min(1.5,e);const a=Ap[t];')
    # Preview the effective value, including chest effects and shared caps.
    # Keep skill cooldown cards and serialized upgrade values unchanged.
    source = replace_once(source, 'function FU(t,e,a,o="projSpeed",s=""){',
                          'function survivorDamageText(rate){return "+"+Number((rate*100).toFixed(4))+"%"}'
                          'function survivorSpeedText(rate){return "+"+Number(Math.min(50,rate).toFixed(2))+"%"}'
                          'function FU(t,e,a,o="projSpeed",s="",pace=null){')
    source = replace_once(source, 'JP(t.parts).map(u=>FU(u,e,a,o,s))',
                          'JP(t.parts).map(u=>FU(u,e,a,o,s,pace))')
    source = replace_once(source, 'const[n,r]=e(t.aspect),i=r+Xb(t.aspect,n),',
                          'const[n,r]=e(t.aspect);if(t.aspect==="dmg")return survivorDamageText(r+Xb("dmg",n))+" → "+survivorDamageText(r+Xb("dmg",n+t.amount))+" 傷害";'
                          'if(t.aspect==="cd"&&pace!=null){'
                          'const next=pace+20*(Xb("cd",n+t.amount)-Xb("cd",n));'
                          'return survivorSpeedText(pace)+" → "+survivorSpeedText(next)+" 攻擊速度加成"}'
                          'const i=r+Xb(t.aspect,n),')
    source = replace_once(source, 'c=zd({aspect:i,amount:d},this.countUnit()',
                          'c=i==="dmg"?survivorDamageText(d)+" 傷害":i==="cd"?On(this)?survivorSpeedText(d*20)+" 攻擊速度加成":"+"+Number((Math.min(1,d)*100).toFixed(2))+"% 共通延遲減免":zd({aspect:i,amount:d},this.countUnit()')
    source = replace_once(source, 'return{text:u?`${c} · ${u}`:c,rarity:o.get(r)', 'return{aspect:i,text:u?`${c} · ${u}`:c,rarity:o.get(r)')
    source = replace_once(source, 'text:zd(a,this.countUnit(),this.speedKey(),this.durNote),rarity:e.rarity',
                          'text:a.aspect==="dmg"?survivorDamageText(Xb("dmg",this.up.dmg)-Xb("dmg",this.up.dmg-a.amount))+" 傷害":On(this)&&a.aspect==="cd"?survivorSpeedText(20*(Xb("cd",this.up.cd)-Xb("cd",this.up.cd-a.amount)))+" 攻擊速度加成":zd(a,this.countUnit(),this.speedKey(),this.durNote),rarity:e.rarity')
    source = replace_once(source, '"Poción de enfriamiento":"冷卻藥水"', '"Poción de enfriamiento":"攻速藥水"')
    source = replace_once(source, '"Bendición de enfriamiento":"冷卻祝福"', '"Bendición de enfriamiento":"攻速祝福"')
    # Chest effects scale linearly. Keep Xb and Ap on weapon upgrades only.
    source = replace_once(source, 'a(n,Yb(o,r),i),text:n=>s(Yb(o,n))', 'a(n,r,i),text:n=>o==="haste"?survivorSpeedText(n*20)+" 攻擊速度加成":s(n)')
    source = replace_once(source, 'm=this.upgradeAspects().filter(g=>!(c&&g==="count")', 'm=this.upgradeAspects().filter(g=>g!=="pierce"&&!(c&&g==="count")')
    source = replace_once(source, 'piercesAll(){var a,o;return(((o=(a=this.cfg).pierce)',
                          'piercesAll(){var a,o;return On(this)||(((o=(a=this.cfg).pierce)')
    source = replace_once(source, 'this.cfg.aim==="ring"?"area":this.piercesAll()?"pierce":',
                          'this.cfg.aim==="ring"?"area":!On(this)&&this.piercesAll()?"pierce":')
    source = source.replace("切換分頁或 App 時暫停遊戲","開啟時切換分頁會暫停。關閉時一般關卡可背景戰鬥，返回後補算。請勿關閉分頁。")
    # Both basic attack classes read the persisted target card counter.
    source = replace_once(source, 'targets(a){return 1+this.up.targets+this.mod(a).targets}aim(a){const o=this.cfg.range??600;',
                          'targets(a){return 1+a.sharedUpgrades(this).up.targets+this.mod(a).targets}aim(a){const o=this.cfg.range??600;')
    source = replace_once(source, 'targets(a){const o=this.mod(a);return 1+o.count+o.targets}',
                          'targets(a){const o=this.mod(a);return 1+o.count+o.targets+(On(this)?a.sharedUpgrades(this).up.targets:0)}')
    source = replace_once(source, 'return this.cfg.cone?this.cfg.coneByReach?["dmg","cd","reach","count"]',
                          'if(On(this))return ["dmg","cd","reach","targets"];return this.cfg.cone?this.cfg.coneByReach?["dmg","cd","reach","count"]')
    source = replace_once(source, 'upgradeAspects(){const e=HU[this.type].aspects;return this.aspects().filter(a=>e.includes(a))}',
                          'upgradeAspects(){const e=HU[this.type].aspects;const aspects=this.aspects().filter(a=>a!=="pierce"&&(e.includes(a)||On(this)&&a==="targets"));if(On(this)&&!aspects.includes("area"))aspects.push("area");return aspects}')
    # Save independent cooldowns without serializing casts, targets or idle retry timers.
    source = replace_once(source, 'saveState(){return{id:this.id,level:this.level,rank:this.rank,',
                          'saveState(){return{id:this.id,level:this.level,rank:this.rank,...renewalSaveWeaponCooldown(this),')
    source = replace_once(source, 'this.history=[...e.history]}onPlayerHit',
                          'this.history=[...e.history];renewalRestoreWeaponCooldown(this,e)}onPlayerHit')
    # Gate actual release, including completed casts; echoes remain independent damage events.
    source = replace_once(source, 'release(e,a){if(this.shot=a,!this.fire(e,a))return!1;', 'release(e,a){if(e.survivorCanAttack&&!e.survivorCanAttack(this))return!1;if(this.shot=a,!this.fire(e,a))return!1;e.survivorCommitAttack?.(this);')
    source = replace_once(source, 'if(this.casting)return this.tickCast(e,a);if(this.finalCastTime(a)>0)', 'if(this.casting&&a.stats?.ext?.renewalBerserk&&this.id!==a.basicAttack)return this.endCast(a,!1);if(this.casting)return this.tickCast(e,a);if(a.survivorCanAttack&&!a.survivorCanAttack(this)){this.timer=0;return;}if(this.finalCastTime(a)>0)')
    source = replace_once(source, 'beginCast(e){const a=this.aim(e);if(!a)return this.idle();',
                          'beginCast(e){const a=this.aim(e);if(!a)return this.idle();e.survivorCastTargeted?.(a);')
    # Replace only the generic cylinder. Keep targeting and the progress bar.
    source = replace_once(source, 'IG(e,s,o*1e3,this.element)', 'IG(e,s,o*1e3,this.element,e.survivorStartCastArt?.(this))')
    source = replace_once(source, 'function IG(t,e,a,o){const s=Ma.fxTextures.get(BG[o]);',
                          'function IG(t,e,a,o,custom){const s=!custom&&Ma.fxTextures.get(BG[o]);')
    # Lock-on markers are only valid for real enemies. Ground points use HG.
    source = replace_once(source, 'Pr(e.aim).filter(r=>!r.dead)', 'Pr(e.aim).filter(r=>r?.def&&!r.dead&&!r.removed)')
    # Keep casting when a target dies; retarget during the remaining cast time.
    # If no replacement exists at completion, finish without hitting a dead target.
    source = replace_once(source, 'if(!n)return this.endCast(a,!1);o.st.aim=n}o.left<=0&&this.endCast(a,!0)',
                          'if(n)o.st.aim=n;else if(o.left<=0)return this.endCast(a,!1)}o.left<=0&&(!a.survivorCanAttack||a.survivorCanAttack(this))&&this.endCast(a,!0)')
    # Renewal's bow-hit proc replaces the legacy talent's independent proc.
    source = replace_once(source, 'if(ie(t,"autoBlitz")&&o.src&&fc(o.src)&&!o.part&&Ha()<A5){const s=M5(t,"blitz_beat");s&&t.schedule(.12,()=>yy(t,s,e,Do(t,s,15),E5(t,s),!1,"Halcón libre"))}', '')
    # The open Pyramid pools drop these unrestricted accessories. Register
    # their original definitions before the item library snapshots the registry.
    registry_snapshot = "const coffeeOriginalGear={...Lo},coffeeOriginalCards={...Df};"
    accessory_ids = {"Silver_Ring", "Flower_Ring"}
    accessories = [row for name, row in equipment.items() if name in accessory_ids]
    if len(accessories) != len(accessory_ids):
        raise ValueError("Missing original data for an open Pyramid accessory")
    registrations = [f'if(Df[{key}])Df[{key}].compound="{slot}";' for key, slot in card_slots.items()]
    registrations.append('te(2153,"shield",1,{"atk":0,"matk":0,"def":120,"elv":102},{"jobs":["crusader"]});')
    for row in accessories:
        if (row["Type"] != "Armor" or row["Locations"] != {"Both_Accessory": True}
                or any(row.get(key) for key in ("Jobs", "Classes", "Gender", "Script"))):
            raise ValueError(f"Unsupported accessory restrictions or effects: {row['Id']}")
        base = {"atk": 0, "matk": 0, "def": row.get("Defense", 0), "elv": row.get("EquipLevelMin", 1)}
        registrations.append(
            f'te({row["Id"]},"acc",{row.get("Slots", 0)},{json.dumps(base, separators=(",", ":"))});'
        )
    job_tree = json.loads((ROOT / "scripts" / "survivor-ro-skill-tree.json").read_text(encoding="utf-8"))["jobs"]
    non_novice_jobs = sorted(set(job_tree) - {"novice", "high_novice", "super_novice"})
    for aegis, (_, slot, weapon_type, jobs) in OPEN_GEAR_VARIANTS.items():
        row = equipment[aegis]
        base = {"atk": row.get("Attack", 0), "matk": row.get("MagicAttack", 0),
                "def": row.get("Defense", 0), "elv": row.get("EquipLevelMin", 1)}
        restrictions = {"jobs": jobs or non_novice_jobs}
        if weapon_type:
            base["wlv"] = row["WeaponLevel"]
            restrictions["wtype"] = weapon_type
        registrations.append(
            f'te({row["Id"]},{json.dumps(slot)},{row.get("Slots", 0)},'
            f'{json.dumps(base)},{json.dumps(restrictions, ensure_ascii=False)});'
        )
    extra_items = register_ragx_items(ragx_items or ROOT / "assets" / "ragx-items", client, equipment, registrations)
    capsule_slots = {"頭上":"head_top","頭中":"head_mid","頭下":"head_low","披肩":"garment",
                     "盾牌":"shield","靴子":"shoes","鎧甲":"armor"}
    capsule_slots.update({i["slot"]:"weapon" for i in frontier if "subtype" in i})
    for item in prizes + lt_gear + shadow_gear:
        slot = capsule_slots.get(item["slot"], "acc")
        base = {"atk":0, "matk":0, "def":item["defense"], "elv":item["level"] or 1}
        restrictions = {"jobs":item.get("jobs",["rogue"])} if item in shadow_gear and item.get("series") not in ("yorscalp","morocc","garnet","asprika","black","curse") else {}
        fixed_jobs = {460118:"super_novice",460119:"super_novice",480944:"star_gladiator",480830:"ninja"}
        if item["id"] in fixed_jobs:
            restrictions["jobs"] = [fixed_jobs[item["id"]]]
        if slot == "weapon":
            restrictions["wtype"] = {"1hSword":"검","2hSpear":"양손창","Dagger":"단검","1hSpear":"창","2hSword":"양손검","2hStaff":"롯드","Bow":"활","Book":"책","Katar":"카타르","Knuckle":"너클","Mace":"클럽","Staff":"롯드","1hAxe":"도끼","Huuma":"수리검","Whip":"채찍","2hAxe":"양손도끼","Musical":"악기","Gatling":"개틀링건","Grenade":"그레네이드건","Shotgun":"샷건","Rifle":"라이플","Revolver":"권총"}[item["subtype"]]
            base.update(atk=item["atk"],matk=item["matk"],wlv=5)
        registrations.append(f'te({item["id"]},"{slot}",{item["sockets"]},{json.dumps(base)},{json.dumps(restrictions)});')
    registrations.append('Lo[1377].jobs=["swordsman","merchant","knight","crusader","blacksmith","alchemist"];')
    # Socket capacity belongs to the Renewal item ID, independent of rarity.
    # Include items outside the current loot pools for returning inventories.
    # Manifest slot counts for legacy-only IDs match the pinned db/re/item_db_equip.yml.
    items = json.loads((client / "assets" / "manifest.json").read_text(encoding="utf-8"))["items"]
    slots = {key: entry.get("slots", 0) for key, entry in items.items()}
    slots.update({str(row["Id"]): row.get("Slots", 0) for row in equipment.values()
                  if row["Type"] in ("Weapon", "Armor")})
    registrations.append('const survivorSlotCounts=' + json.dumps(slots, separators=(",", ":"))
                         + ';for(const [id,item] of Object.entries(Lo))item.cardSlots=survivorSlotCounts[id]??0;')
    source = replace_section(source, 'const NO=[0,1,2,3,4,4],GO=', 'function ae(t,e,a,o,s={})',
                             'function WX(t){return Lo[t]?.cardSlots??0}')
    source = replace_once(source, registry_snapshot, "\n".join([*registrations, registry_snapshot]))

    # Browser-only shared gear generation; retain native stat bonus factories.
    source = 'import {renewalRollAffixes,renewalAffixStats,renewalSaveWeaponCooldown,renewalRestoreWeaponCooldown,survivorBladeStopEnemyLocked} from "./survivor-renewal-stats.mjs";\n' + source
    source = replace_once(source, 'function WJ(t,e=1,a=0,o){const preset=coffeeGear[a]?.affixes?.[t];if(preset?.pool)return coffeeAffixes(preset);return coffeeSystemDraw(coffeeAffixCount(a,t),t,e,a,o)}',
                          'function WJ(t,e=1,a=0,o,random){return renewalRollAffixes(t,random)??[]}')
    source = replace_once(source, 'function KJ(t){return(t??[]).map(B8).filter(e=>!!e)}',
                          'function KJ(t){return(t??[]).filter(a=>a&&Object.hasOwn(Nu,a.stat)&&Number.isInteger(a.value)&&a.value>=1&&a.value<=6).map(B8).filter(e=>!!e)}')
    source = replace_once(source, 'function $J(t,e=1){const a=[];', 'function $J(t,e=1){return [];const a=[];')
    start = source.index('export function coffeeCompleteGear(item,tier,job){')
    end = source.index('function coffeeAffixes(rule){', start)
    source = source[:start] + """export function coffeeCompleteGear(item,tier,job){
  const q=item.quality===5?4:item.quality??0;
  if(!Lo[item.itemId]||!Number.isInteger(q)||q<0||q>4)throw Error('bad');
  const rolls=renewalAffixStats(item.affixes,q)!==null?item.affixes:renewalRollAffixes(q);
  const out={...item,quality:q,tier,affixes:rolls};
  delete out.unid;delete out.coffeeAffixCount;
  return out;
}
""" + source[end:]
    source += """
export function survivorNativeBoltFx(kind, x, y, playSound) {
  const fire = kind === "fire";
  if (playSound) {
    const sounds = fire ? ["ef_firearrow", "ef_firearrow2", "ef_firearrow3"]
      : ["ef_icearrow1", "ef_icearrow2", "ef_icearrow3"];
    ik(sounds, .35, 4);
  }
  return Hu(x, y, fire ? kT() : [Xa("tex_icearrow")], 450, .55);
}
"""
    source += "\nexport function survivorNativeFrostFx(game,x,y,origin=game.player){return new L7(game,origin.x,origin.y,x,y,550)}\nexport function survivorNativeBlitzFx(game,target){game.addFx(es(target.x,target.y-20,Xa(\"tex_pok2\"),6,16773840,500,64,.3));he.play(\"hit_arrow\",.35)}\nexport function survivorNativeTrapBlastFx(x,y,area,scale=1){he.play(\"ef_firehit\",.5,3);return C1(\"fx_blast\",x,y,{scale:scale*Math.max(.6,(area+.5)*32/80)})}\n"
    removed_skills = json.dumps(json.loads((ROOT / "scripts" / "survivor-job-skills.json").read_text(encoding="utf-8"))["removed"])
    source += """
export const survivorRemovedSkills = new Set(""" + removed_skills + """);
for (const [id, node] of Object.entries(Js)) {
  const skill = node.learn ?? node.start?.skill ?? node.path?.split(".")[0];
  if (survivorRemovedSkills.has(skill)) delete Js[id];
}
"""
    source = replace_once(source, 'function oJ(t,e,a){var o;return a<', 'function oJ(t,e,a){var o;return (_1(t,e)?.jobDyes??[]).includes(a)||a<')
    source = replace_once(source, 'const d=Math.min(Math.max(0,e),l.height-1)*256*4,c=l.data,u=i.data',
        'const dye=r.jobDyes?.[e],d=e>=101?0:Math.min(Math.max(0,e),l.height-1)*256*4,c=dye?Uint8Array.from(atob(dye),b=>b.charCodeAt(0)):l.data,u=i.data')
    # Advanced bodies only supply a base palette. Map universal swatches to their existing tones.
    source = replace_once(source,'u=i.data,m=new ImageData(i.width,i.height),h=m.data;for(let v=0;v<u.length;v+=4)', 'u=i.data,m=new ImageData(i.width,i.height),h=m.data,tone=!dye&&e>=l.height&&r.jobDyes&&zP().find(x=>x.row===e)?.rgb;for(let v=0;v<u.length;v+=4)')
    source = replace_once(source,'h[v+2]=c[g+2],h[v+3]=255','h[v+2]=c[g+2],h[v+3]=255;if(tone){const R=c[g],G=c[g+1],B=c[g+2],lum=(R*3+G*6+B)/10;if(lum>20&&lum<239&&!(R>G&&G>B&&R-B>18&&G-B<48)){for(let q=0;q<3;q++)h[v+q]=lum<140?lum*tone[q]/140:tone[q]+(255-tone[q])*(lum-140)/115}}')
    # Use the shared client loader for the lobby, the dye preview and both battle renderers.
    source = replace_once(source, 'const s=aV+t,n=s.slice','if(t.startsWith("druid/"))return drLoad(t);const s=aV+t,n=s.slice')
    source = replace_once(source, 'const f=new tV(p,r);return Eh','const f=new tV(p,r);if(r.dr)f.dr=r.dr;return Eh')
    source = replace_once(source, 'p.push({role:"body",sheet:t.body,frame:c,x:0,y:0}),f("head",t.head,!0)', 'p.push({role:"body",sheet:t.body,frame:c,x:0,y:0}),t.body.dr?drOrder(p,t,c,f):f("head",t.head,!0)')
    source = replace_once(source, '"shieldBack","body","head","robeFront"', '"shieldBack","body","drFx","head","robeFront"')
    source = replace_once(source, 'function Pd(t,e,a,o,s,n=!1){', 'function Pd(t,e,a,o,s,n=!1){if(e==="dead"&&t.drBase)t=t.drBase;if(t.drTree&&e!=="dead"&&t.body.actions.tree)e="tree";if(e==="tree"&&t.body.dr)t={body:t.body,headgear:[]};')
    source = replace_once(source, 'async function nJ(t,e,a={}){', """async function nJ(t,e,a={}){
      if(t.endsWith("_werewolf")||t.endsWith("_wereraptor")){
        const [human,animal]=t.split("_");
        const [drBase,body]=await Promise.all([nJ(human,e,a),C0("druid/druid_"+animal+".json",0)]);
        return {drBase,body,head:drBase.head,headgear:[]};
      }""")
    source += "\n"+(ROOT/"scripts/survivor-druid-art.js").read_text("utf8")
    source = replace_once(source, 'str(e){const a=this.strs.get(e);if(a){',
                          'str(e){const a=this.strs.get(e);if(a){if(a.drAtlas||a.stepAtlas)return drFxData(a);')
    source = replace_once(source, 'damageNumbers:!0,straightNumbers:', 'damageNumbers:!0,damageStyle:"default",criticalBackdrop:"red",footprint:"off",straightNumbers:')
    shared.write_text(source, encoding="utf-8")
    entry = client / "index.html"
    html = entry.read_text(encoding="utf-8")
    html = replace_once(html, '<span id="cp-kafra" class="kafra"></span>',
                        '<span id="cp-kafra"></span> <button type="button" id="solo-sell" class="ro-btn small primary">批次販售</button>')
    html = replace_once(html, '<div id="shop-filters"', '<button id="shop-token" type="button" class="ro-btn small" hidden></button><button id="shop-rule" type="button" class="ro-btn small">詞條保留設定</button><div id="shop-filters"')
    html = replace_once(html, 'data-shop="sell">Vender</button>', 'data-shop="sell">批次販售</button>')
    html = replace_once(html, 'data-shop="buy">Comprar</button>', 'data-shop="buy">購買精煉金屬</button>')
    start = html.index('<div id="story"')
    html = html[:start] + html[html.index('<div id="lobby-ui"',start):]
    html = replace_once(html, '<div id="stg-list"', '<label class="stg-filter" title="依一般魔物的刷新數量加權，取等級中位數。MVP 僅篩選有 MVP 的地圖。">主力等級<select id="stg-level"></select></label><button type="button" id="stg-exchange" class="ro-btn small" hidden>王卡 5 換 1</button><button type="button" id="stg-offline" class="ro-btn small" hidden>沿用離線模板</button><input type="search" id="stg-search" placeholder="搜尋怪物或掉落物品" aria-label="搜尋怪物或掉落物品" autocomplete="off"><div id="stg-list"')
    html = re.sub(r' *<button [^>]*id="stg-(?:story|skip)"[^>]*>[^<]*</button>', '', html)
    start = html.index('<!-- el Guardián de la Endless Tower')
    end = html.index('<div id="petkeeper"', start)
    html = html[:start] + html[end:]
    start = html.index('<!-- el Bibliotecario (wiki.ts)')
    end = html.index('<div id="smith"', start)
    html = html[:start] + html[end:]
    html = replace_once(html, '<button class="tab-btn" data-tab="cos">Cosméticos</button>', '<button type="button" class="tab-btn" data-tab="gearsets">套組</button>')
    html = replace_once(html, '<div id="cp-tab-equip" class="tab">', '''<div id="cp-tab-equip" class="tab"><div class="gear-switch" role="group" aria-label="切換裝備面板">
              <button type="button" id="gear-front" aria-pressed="true">一般裝備</button>
              <button type="button" id="shadow-flip" aria-pressed="false">影子與時裝</button>
              <button type="button" id="gear-export" title="將一般裝備、影裝與時裝附魔石存成一張 PNG。開啟自創模式時，一併匯出目前職業的符文與光環。">匯出圖片</button>
            </div>''')
    html = replace_once(html, '<div id="smith-filters"', '<input id="smith-query" type="search" placeholder="搜尋裝備名稱、精煉值或 ID" aria-label="搜尋裝備" style="width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #99b8ef;border-radius:8px;font:inherit;flex:none"><div id="smith-filters"')
    html = replace_once(html, '<div class="hud-portrait">', '<button type="button" class="hud-portrait" aria-label="展開局內角色數值" title="局內角色數值" style="pointer-events:auto;cursor:pointer;padding:0">')
    html = replace_once(html, '<b id="lv">1</b></span></div>', '<b id="lv">1</b></span></button>')
    html = replace_once(html, '<div class="ro-body smith-body">', '<div class="tabs" id="smith-tabs" role="group" aria-label="忽克連服務"><button class="tab-btn active" data-mode="refine">精煉</button><button class="tab-btn" data-mode="grade">評級</button><button class="tab-btn" data-mode="lt">改造</button><button class="tab-btn" data-mode="enchant">附魔</button><button class="tab-btn" data-mode="shadow">影子精煉</button><button class="tab-btn" data-mode="shadowEnchant">影子附魔</button></div><div class="ro-body smith-body">')
    html = replace_once(html, '<button class="sp-news-btn" id="wiki-btn" type="button">Wiki</button>',
                        '<a class="sp-news-btn sp-dl-btn" id="wiki-btn" href="./wiki.html" target="_blank" rel="noopener">Wiki</a>')
    html = html.replace('>Novedades<', '>最新消息<')
    html = replace_once(html, '<button class="ro-btn primary" id="news-close">',
                        '<a class="ro-btn" href="./wiki.html#updates" target="_blank" rel="noopener">查看歷次更新</a><button class="ro-btn primary" id="news-close">')
    html = replace_once(html, '>Talentos</a>', '>技能配點</a>')
    html = html.replace('<html lang="en"', '<html lang="zh-Hant"')
    html = re.sub(r'<!-- arriba a la derecha \(splash\.ts\):.*?-->', '', html, count=1, flags=re.S)
    html = html.replace('property="og:image:width" content="1200"', 'property="og:image:width" content="512"')
    html = html.replace('property="og:image:height" content="630"', 'property="og:image:height" content="512"')
    html = replace_once(html, '<button class="ro-btn" id="btn-pause-options">', '<div class="reader-links"><a class="ro-btn" href="./wiki.html#updates">更新消息</a><a class="ro-btn" href="./wiki.html">Wiki</a></div><button class="ro-btn" id="btn-pause-options">')
    html = replace_once(html, '<div id="lobby-actions">', '<div id="lobby-actions"><a class="ro-btn" id="town-updates" href="./wiki.html#updates">消息</a><a class="ro-btn" id="town-wiki" href="./wiki.html" target="_blank" rel="noopener" style="text-decoration:none">Wiki</a>')
    html = html.replace('<span class="sp-tag">BETA</span>', '<span class="sp-tag">主城連線</span>' if cloud_url else '<span class="sp-tag">單人版</span>')
    html = html.replace("Geffen te espera", "開始遊戲")
    html = re.sub(
        r'<div class="sp-feat">[^\n]+</div>\s*<div class="sp-feat">[^\n]+</div>\s*<div class="sp-feat">[^\n]+</div>',
        '<p class="sp-feat">角色、裝備和進度儲存在目前使用的瀏覽器。</p>',
        html,
        count=1,
    )
    html = html.replace('id="cp-sock-body"', 'id="cp-sock-body" tabindex="0" aria-label="裝備與可插入的卡片"')
    html = html.replace(
        "</head>",
        """<style>
        .sp-logo-name, .brand-name { text-transform:none; }
        .sp-logo-name span, body.sp-backdrop #charselect .brand-name span { font-family:Georgia,serif; }
        /* The character panel is zoomed. Bound the dialog to its actual overlay,
           and keep one scroll owner for the item, sockets and card list. */
        #boss-bar .bar.boss>div{transition:none}
        #cp-tab-equip .eq-work>.inv-box{min-width:0;overflow-wrap:anywhere}
        #cp-eq-current .eq-item{align-items:center}
        #cp-eq-current .eq-name,.shadow-name b{font-size:14px;line-height:1.4;color:#193861}
        #cp-eq-current .btn-row,#cp-eq-cmp .btn-row{display:flex;gap:5px;margin:6px 0;flex-wrap:wrap}
        #cp-eq-current .btn-row button,#cp-eq-cmp .btn-row button{flex:1;margin:0;min-height:32px}
        .shadow-name{display:flex;align-items:center;gap:8px}
        .shadow-name small{display:block;color:#607496;font-size:12px}
        #cp-tab-equip .wear-effects,#cp-tab-equip .wear-enchants{font-size:13px;line-height:1.5;margin:8px 0 0;overflow-wrap:anywhere}
        #cp-tab-equip :is(.wear-effects,.wear-enchants) h4{font-size:13px;margin:0 0 5px;padding:3px 8px;border-left:3px solid #4677bc;background:#eaf2ff;color:#254c82;border-radius:3px}
        #charpanel .cp-tabrow{display:flex;justify-content:center;min-width:0}
        #charpanel .cp-tabrow .tabs:has([data-tab="gearsets"]){display:grid;width:min(100%,600px);box-sizing:border-box;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
        #charpanel .cp-tabrow .tabs .tab-btn[data-tab]{white-space:nowrap;padding-inline:1px;font-size:clamp(12px,3.35vw,16px)}
        #stylist #st-clothcolors{display:flex;flex-wrap:wrap;max-height:155px;overflow:auto;gap:5px;padding:4px}
        #stylist #st-clothcolors .swatch[data-job-dye]{border:2px solid #5085ce;background:#e2eeff}
        #stylist #st-clothcolors .swatch.active{outline:2px solid #e39912}
        #st-dye-label{display:flex;align-items:center;gap:6px;flex-wrap:wrap} #st-dye-label select{max-width:100%;min-width:0;flex:1} #stylist .stylist-window{max-height:94dvh;overflow:auto}
        #charpanel .cp-tabrow .tabs .tab-btn{min-width:0;padding-inline:4px}
        #cp-tab-equip .wear-enchants h4{background:#f1eaff;border-color:#8752be;color:#643397}
        #cp-tab-equip :is(.wear-effects,.wear-enchants) :is(ul,ol){margin:0;padding:0;list-style:none}
        #cp-tab-equip .wear-effects li{color:#294362;padding:4px 1px;margin:0;white-space:normal}
        #cp-tab-equip .wear-effects li+li{border-top:1px solid #e1e9f4}
        #cp-tab-equip .wear-effects li b{color:#24559e}
        #cp-tab-equip .wear-effects small{color:#755124}
        #cp-tab-equip .wear-enchants li{display:flex;align-items:baseline;gap:6px;padding:3px;color:#55387a}
        #cp-tab-equip .wear-enchants li>span{flex:none;border-radius:5px;background:#eee4ff;color:#66349a;font-weight:bold;text-align:center;width:20px}
        #cp-tab-equip .wear-enchants small{display:block;color:#514761;font-size:12px}
        #cp-eq-cmp:has(.shadow-enchants) .box-title{font-size:14px;color:#623398;background:#f2ebff;border-left:3px solid #8752be;padding:3px 7px}
        #cp-eq-cmp .shadow-enchants .socket-summary{margin:0 0 2px;font-size:13px}
        #cp-eq-cmp:has(.shadow-enchants){order:0;min-width:0;overflow:auto}
        .shadow-enchants{font-size:13px;color:#516684;line-height:1.5;overflow-wrap:anywhere}
        .shadow-enchants+.shadow-enchants{border-top:1px solid #bfd0ec;margin-top:5px;padding-top:4px}
        .shadow-enchants :is(.filled,.empty){display:flex;align-items:center;gap:6px;margin:2px 0;background:#f5f1fc;color:#50377b;font-weight:700;border-radius:5px;padding:2px 5px}
        .shadow-enchants .empty{background:#fafbfe;border-style:dashed;color:#63748f;font-weight:400}
        .shadow-enchants :is(.filled,.empty)>span{flex:none;width:18px;height:18px;line-height:18px;border-radius:50%;text-align:center;color:white;background:#8052ae}
        .shadow-enchants .empty>span{background:#7588a4}
        #cp-eq-list .shadow-option{grid-template-columns:30px minmax(0,1fr);text-align:left;overflow-wrap:anywhere;font-size:13px;line-height:1.4;flex:none}
        #cp-eq-list .shadow-option[aria-expanded=true]{background:#edf5ff;border-color:#4577c2}
        .shadow-candidate{line-height:1.5;font-size:13px;color:#27416b;padding:8px;background:#f5f8fe;border-radius:7px;overflow-wrap:anywhere}
        #cp-tab-equip :is(.shadow-candidate,.shadow-current) .ro-btn{display:block;width:100%;min-height:36px;margin:0 0 6px}
        #cp-tab-equip:has(#shadow-flip[aria-pressed=true]) .equip-slot{min-width:0;text-align:left;overflow-wrap:anywhere;line-height:1.35}
        #cp-tab-equip:has(#shadow-flip[aria-pressed=true]) .equip-slot .lbl{font-size:12px;color:#48638c}
        #cp-eq-cmp:has(.socket-summary){overflow:auto;min-width:0;order:0}
        .socket-summary{display:flex;justify-content:space-between;align-items:center;color:#214e99;font-weight:800;margin-bottom:6px}
        .socket-summary small{background:#e6efff;color:#234998;border-radius:10px;padding:2px 8px}
        #pause .reader-links{display:flex;gap:8px;justify-content:center}
        .reader-links a,#town-updates{text-decoration:none}
        @media(max-width:650px){
          #lobby-actions:has(#town-updates){max-width:96vw;gap:3px;flex-wrap:wrap;justify-content:center}
          #lobby-actions:has(#town-updates) .ro-btn{padding:6px;font-size:12px}
        }
        #gear-export{background:#e0f6f1;color:#116456;border-color:#87c6b9;font-weight:700}
        #gear-export:hover{background:#c2eee4}
        @media(max-width:410px){.gear-switch button{font-size:13px;padding:0 1px}}
        .item-tip.tooltip{box-sizing:border-box;max-width:440px;overflow:auto;scrollbar-width:thin;line-height:1.55;font-size:13px;padding:12px 14px;overflow-wrap:anywhere}
        .item-tip .tip-item>div{min-width:0;flex:1}
        .item-tip .tip-item b{font-size:15px}
        #cp-inv-detail,#cp-card-detail{min-width:0;overflow-wrap:anywhere}
        .gear-details{min-width:0;font-size:13px;color:#203d60;line-height:1.55;text-align:left;overflow-wrap:anywhere}
        .gear-details section{margin:9px 0 0}
        .gear-details h4{font-size:14px;font-weight:700;margin:0 0 5px;border-left:3px solid #4677bc;padding:4px 8px;color:#244b87;background:#e8f1ff;border-radius:4px}
        .gear-details .wear-enchants h4{color:#66349a;background:#f1eaff;border-color:#8752be}
        .gear-details .wear-cards h4{color:#136456;background:#ddf4ee;border-color:#288775}
        .gear-details .wear-affixes h4,.gear-details .wear-jewels h4{color:#88500c;background:#fff0d6;border-color:#c78522}
        .gear-details ol,.gear-details .bon-list,.gear-details ul{list-style:none;margin:0;padding:0}
        .gear-details li{padding:4px 2px;white-space:normal;line-height:1.55}
        .gear-details li+li{border-top:1px solid #dce6f5}
        .gear-details .wear-enchants li{display:flex;align-items:baseline;gap:8px}
        .gear-details .wear-enchants li>span{flex:none;border-radius:5px;background:#eee4ff;color:#66349a;text-align:center;width:21px;font-weight:bold}
        .gear-details .wear-enchants b{color:#58377f}
        .gear-details .wear-smith-affixes h4{background:#e1f4f6;color:#13646c;border-color:#28909c}
        .gear-details .wear-smith-affixes li>span{background:#e1f4f6;color:#13646c}
        .gear-details .wear-smith-affixes b{color:#135967}
        .gear-details .wear-enchants small{display:block;font-size:13px;color:#48405e}
        .gear-details .bon-affix{color:#7e4d0e;font-weight:700}
        .gear-details .bon-jewel img{width:20px;vertical-align:middle}
        .gear-details .bon-card,#cp-cur-sockets{display:grid;gap:9px;width:100%;padding:0;border:0;background:none;color:#20365b;text-align:left;font:inherit}
        #cp-inv-sockets,#cp-cur-sockets{cursor:pointer}
        .gear-details .sv-socket,#cp-cur-sockets .sv-socket{display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;align-items:start;min-width:0;border:1px solid #c7dfdc;border-radius:8px;background:#f8fdfc;padding:10px}
        .sv-socket img{width:34px;height:45px;object-fit:contain}
        .sv-socket b,.sv-socket small{display:block;overflow-wrap:anywhere;white-space:normal}
        .sv-socket b{color:#155d55;font-size:14px;line-height:1.45}
        .sv-socket small{font-size:13px;line-height:1.65;margin-top:4px}
        .sv-socket.vacant{color:#586f88;border-style:dashed;background:white;font-size:13px}
        .sv-socket em{font-style:normal;text-align:center;color:#4868ad}
        #cp-cur-sockets .sv-socket:hover,#cp-inv-sockets .sv-socket:hover{border-color:#408d87;background:#ebfaf5}
        .card-effect-line{display:block;line-height:1.65;white-space:normal;overflow-wrap:anywhere;font-size:13px;text-align:left;color:#314e6a}
        .card-effect-line+.card-effect-line{margin-top:4px}
        #cp-card-detail .card-detail-lines{margin:10px 0;border-radius:8px;padding:10px;background:#f1f8fb}
        #cp-card-detail .eq-item,.item-tip .tip-item:has(.tip-card){display:flow-root}
        #cp-card-detail .card-art,.item-tip .tip-card{float:left;margin:0 12px 8px 0}
        #cp-card-detail .card-detail-lines,.item-tip .tip-card+div>.card-effect-line:first-of-type{clear:both}
        .sock-card .cand-info small:has(.card-effect-line){display:block;max-height:none;white-space:normal;overflow:visible;margin-top:4px}
        .sock-card:has(.card-effect-line){align-items:start;padding:9px;gap:10px;grid-template-columns:30px minmax(0,1fr) auto;flex:none}
        .sock-card:has(.card-effect-line) .cand-info b{white-space:normal;overflow-wrap:anywhere;font-size:14px}
        .gear-details .shadow-enchants .socket-summary{border-left:3px solid #8752be;padding:4px 8px;background:#f1eaff;color:#66349a;border-radius:4px}
        @media(max-width:460px){
          .gear-details .sv-socket,#cp-cur-sockets .sv-socket{grid-template-columns:26px minmax(0,1fr);gap:7px;padding:8px}
          .sv-socket img{width:26px;height:35px}
        }
        #cp-sock{box-sizing:border-box;padding:10px;overflow:hidden}
        #cp-sock .sock-window{box-sizing:border-box;width:min(560px,100%);max-height:100%;min-height:0;min-width:0}
        #cp-sock .ro-title,#cp-sock .sock-window>.btn-row{flex:none}
        #cp-sock-body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y pinch-zoom;overflow-wrap:anywhere;scrollbar-gutter:stable}
        #cp-sock-search{box-sizing:border-box;width:100%;padding:8px 12px;border:1px solid #8ba6d6;border-radius:8px;margin:6px 0;font:inherit}
        #cp-sock-body .sock-cards{max-height:none;overflow:visible}
        #cp-sock-body .sock-card{grid-template-columns:30px minmax(0,1fr) auto auto}
        #cp-sock-body .cand-info :is(b,small){white-space:normal;line-height:1.5}
        #cp-sock-body .sock-row{gap:6px}
        #cp-sock-body .sock{width:auto;min-width:0;max-width:100%;flex:0 1 96px}
        #cp-sock-body .eq-info{line-height:1.55}
        #cp-sock-body .eq-info ul{padding-inline-start:1.2em}
        .gear-switch{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-self:center;flex:none;box-sizing:border-box;width:min(100%,450px);margin:4px auto 10px;padding:3px;border:1px solid #afc1e6;border-radius:11px;background:#eaf0fc}
        .gear-switch button{box-sizing:border-box;min-width:0;min-height:36px;padding:0 4px;appearance:none;border:1px solid transparent;border-radius:8px;background:transparent;color:#365282;cursor:pointer;font:inherit;font-size:14px;font-weight:700;letter-spacing:.03em;white-space:nowrap}
        .gear-switch button[aria-pressed="true"]{background:linear-gradient(#507bca,#3058a4);border-color:#3259a2;color:#fff;box-shadow:inset 0 1px #ffffff47,0 1px 3px #24477d38}
        .gear-switch button[aria-pressed="false"]:hover{background:#fff;color:#244785}
        img[src*="capsule/9801"]{mix-blend-mode:multiply;filter:contrast(1.06);background:transparent}
        .gear-switch button:focus-visible{outline:2px solid #c77a13;outline-offset:1px}
        @media(max-width:550px),(pointer:coarse){.gear-switch button{min-height:44px}}
        @media(max-width:550px){
          .eq-item img.big[src*="capsule/9801"][src*="_art."],
          .item-tip img.tip-icon[src*="capsule/9801"][src*="_art."]{
            width:clamp(48px,15vw,75px);height:auto;align-self:flex-start;image-rendering:auto;object-fit:contain
          }
          #cp-sock-body .eq-item{display:block}
          #cp-sock-body .eq-item>.big{float:left;width:38px;height:38px;margin:0 8px 6px 0}
          #cp-sock-body .eq-name{min-height:46px}
          #cp-sock-body .sock-card{gap:5px}
        }
        #charpanel .gear-grade{display:inline-block;vertical-align:middle;margin:0 4px;padding:0 5px;white-space:nowrap;border:1px solid currentColor;border-radius:5px;font:700 11px/15px system-ui;letter-spacing:0;color:#485978;background:#edf2fc}
        #charpanel .grade-A{color:#824400;background:#fff0c5;border-color:#cf8b29}
        #charpanel .grade-B{color:#6534a2;background:#f4ebff;border-color:#ac83dc}
        #charpanel .grade-C{color:#13568d;background:#e5f3ff;border-color:#75aee0}
        #costume-dialog{box-sizing:border-box;width:min(990px,96vw);height:min(740px,94dvh);max-width:none;max-height:none;margin:auto;padding:0;border:1px solid #7597da;border-radius:16px;background:#f4f7ff;color:#24375e;box-shadow:0 20px 64px #0b1d4d66;font:15px/1.45 system-ui;overflow:hidden}
        #costume-dialog[open]{display:grid;grid-template-rows:auto auto minmax(0,1fr)}
        #costume-dialog::backdrop{background:#0e1d42a1}
        #costume-dialog header,#costume-dialog nav,#costume-dialog .costume-tabs{display:flex;align-items:center;gap:6px}
        #costume-dialog header{background:linear-gradient(#5d85d2,#305598);color:white;padding:7px 14px;justify-content:space-between;font-size:17px}
        #costume-dialog nav{padding:10px 14px}
        #costume-dialog .ro-btn{min-width:0;padding:6px 10px;font-size:14px;white-space:normal;overflow-wrap:anywhere;line-height:1.3}
        #costume-dialog nav button,#costume-current .costume-tabs button{flex:1}
        #costume-dialog [aria-pressed=true]{background:#305da9;color:white;opacity:1;border-color:#214477}
        #costume-dialog section{display:grid;grid-template-columns:265px minmax(0,1fr);gap:14px;padding:0 14px 14px;min-height:0}
        #costume-dialog aside,#costume-list{display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0}
        #costume-dialog .costume-stage{background:radial-gradient(ellipse at 50% 78%,#fff 0%,#e1edff 60%,#ccdffd);display:grid;place-items:center;border-radius:12px;min-height:0;flex:0 1 260px}
        #costume-dialog #cp-avatar{position:static;inset:auto;height:min(240px,31dvh);width:auto;max-width:100%;object-fit:contain;cursor:pointer}
        #costume-dialog .costume-info{overflow:auto;background:white;border:1px solid #c8d8f3;padding:10px;border-radius:10px;flex:1;overflow-wrap:anywhere}
        #costume-current>div+div,#costume-choice{margin-top:9px}
        #costume-choice{border-top:1px solid #dde7f9;padding-top:9px}
        #costume-choice button,#costume-current>div:not(.costume-tabs) button{margin:4px}
        #costume-list input{flex:1;min-width:0;padding:8px;border:1px solid #9db9e7;background:white;color:#233963;border-radius:8px;font-size:16px}
        #costume-list .costume-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));align-content:start;overflow:auto;gap:7px;padding:2px 3px 6px;overscroll-behavior:contain}
        #costume-list .costume-grid button{height:auto;min-height:68px;max-height:none;font-size:14px;padding:7px}
        #costume-list .costume-grid button span{display:block;height:30px}
        #costume-list .worn:after{content:" ✓";font-weight:bold}
        @media(max-width:700px){
          #costume-dialog{width:98vw;height:96dvh;font-size:13px}
          #costume-dialog section{grid-template-columns:100%;grid-template-rows:min(28dvh,200px) minmax(0,1fr);gap:8px;padding:0 8px 8px}
          #costume-dialog aside{display:grid;grid-template-columns:32% minmax(0,1fr);gap:5px}
          #costume-dialog #cp-avatar{height:auto;width:100%}
          #costume-dialog nav{padding:7px 8px}
          #costume-dialog .costume-info{padding:6px}
          #costume-dialog .ro-btn{padding:6px 4px;font-size:13px}
          #costume-list .costume-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
          #costume-list .costume-grid button{font-size:13px;padding:7px 4px;min-height:78px}
        }
        .material-cost{display:flex;align-items:center;flex-wrap:wrap;gap:4px 9px;background:#fff4cd;border:1px solid #d1a34c;border-left:4px solid #b97a14;color:#70420a;border-radius:7px;margin:5px 0;padding:6px 9px;font-size:14px;line-height:1.4;font-weight:700}
        .material-cost img{width:26px;height:26px;object-fit:contain;image-rendering:pixelated}.material-cost span{margin-left:auto;white-space:nowrap}.material-cost.short{background:#fff0ef;color:#a01c1c;border-color:#ce4437}
        #smith-detail .enchant-slot{display:grid;gap:5px;margin:8px 0;padding:9px;border:1px solid #a7bdec;border-radius:9px;overflow-wrap:anywhere}#smith-detail .enchant-slot select{width:100%;min-width:0;max-width:100%}#smith-tabs{margin:8px 12px 0;width:auto;flex-wrap:wrap;flex-shrink:0}
        #smith-tabs button{flex:1;padding:6px 3px;white-space:nowrap}
        #smith-detail .smith-cost{cursor:default;grid-template-columns:28px minmax(0,1fr) auto}
        #smith-detail .smith-cost .cand-info>*{white-space:normal;overflow-wrap:anywhere}
        #smith-detail .smith-coin{display:grid;place-items:center;border-radius:50%;width:24px;height:24px;box-sizing:border-box;border:2px solid #e6a525;background:linear-gradient(#fff5ae,#f7c549);color:#835204;font-weight:900}
        #smith-detail .grade-steps{grid-template-columns:repeat(4,minmax(0,1fr))}
        #smith-detail .grade-steps b{white-space:nowrap;font-size:11px}
        #smith-detail summary{cursor:pointer;color:#2359bf;font-weight:bold}
        #smith-detail details ul{padding-left:18px;line-height:1.6}
        .smith-plan{display:grid;gap:7px;background:#f2f6ff;border:1px solid #cad9f7;border-radius:10px;padding:10px;margin:8px 0}
        .smith-plan label{display:flex;align-items:center;gap:4px;font-weight:700;color:#244986}
        .smith-plan small{color:#485f89;line-height:1.5}
        .smith-batch{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
        .smith-batch input,.smith-batch select{font:inherit;color:inherit;background:white;border:1px solid #a8bde9;border-radius:6px;padding:5px;width:66px}
        #smith-protect{width:18px;height:18px;accent-color:#2359bf}
        #smith-detail .ref-result{height:auto;white-space:normal}
        #smith-detail .ref-ladder{grid-template-columns:repeat(auto-fit,minmax(39px,1fr))}
        .stg-filter{display:flex;align-items:center;gap:8px;color:#294984;font-weight:bold;font-size:13px;white-space:nowrap}
        #stg-search{box-sizing:border-box;width:100%;flex:none;padding:7px 9px;font:inherit;font-size:14px;color:#233f80;background:white;border:1px solid #a7bfe5;border-radius:8px}
        #stg-list .stg-card{flex:none;box-sizing:border-box}
        #stg-list .stg-card-info{min-width:0;overflow-wrap:anywhere;white-space:normal}
        #stg-list .stg-match{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;flex:none;gap:4px;padding:10px;overflow-wrap:anywhere;white-space:normal}
        #stg-list .stg-match small{color:#425981;font-size:13px}
        #stg-level{flex:1;min-width:0;border-radius:8px;padding:5px 6px;color:#233f80;background:#fff;border:1px solid #a7bfe5;font:inherit}
        #stg-detail .stg-bosses { flex-wrap:wrap }
        #stg-detail .stg-boss { width:122px }
        #stg-detail .stg-boss small { white-space:normal }
        #shop { z-index:13 }
        #shop .ro-body { overflow:auto }
        #cp-tab-inv .inv-box > .box-title { display:flex; align-items:center; gap:8px; flex-wrap:wrap }
        #shop .ore-buy { flex-wrap:wrap }
        #solo-sell { margin-left:auto; padding:3px 10px }
        #shop .shop-cell.picked { outline:2px solid #3262ce; outline-offset:-2px }
        #shop.bag-sale [data-shop="buy"], #lobby-friends, #lobby-online, #party-frame,
        #chat-toggle, #lobby-chat, #friends, #trade, #party-wait, #presets, #mailbox,
        #festival, #jeweler, #sp-login, #sp-register, #account-popup,
        .sp-tabs, .sp-soon, #pb-register, #lobby-switch, #sp-legal-link, #sp-lang {
            display: none !important;
        }
        .cp-batch { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 0; }
        #cp-prim .prim-row { grid-template-columns:32px minmax(34px,1fr) 40px 40px 52px; gap:3px; }
        #cp-prim .prim-btn { width:40px; min-height:30px; padding:0; font-size:14px; }
        #cp-prim .prim-cost { text-align:right; }
        #minimap:has(#solo-battle-options:not([hidden])) { overflow:visible; }
        #minimap:has(#solo-battle-options:not([hidden])) canvas { border-radius:0 0 8px 8px; }
        #solo-battle-options {
            position:absolute; top:calc(100% + 7px); right:-1px; left:-1px;
            display:grid; gap:4px; padding:5px; pointer-events:auto;
            border:1px solid #8da6d2; border-radius:8px;
            background:#edf3ff; color:#24385e; box-shadow:0 2px 7px #14243f66;
            font:600 12px/1.25 system-ui,sans-serif;
        }
        @media (max-width:600px) {
          #solo-battle-options.tower-controls { left:auto; width:155px; max-width:90vw; grid-template-columns:minmax(0,1fr) }
        }
        #solo-battle-options[hidden], #solo-options-pane[hidden], #opt-body[hidden],
        #opt-defaults[hidden], #solo-skill-panel[hidden], #solo-skill-reset[hidden] { display:none; }
        #solo-battle-options label {
            display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; gap:4px;
            white-space:nowrap;
        }
        .rebirth-progress { display:flex;gap:14px;margin:8px 0;color:#204b81 }
        .rebirth-progress div { flex:1;min-width:0 }
        .rebirth-progress progress { display:block;width:100%;accent-color:#3974b8 }
        .ro-jobs { display:grid;grid-template-columns:40px minmax(0,1fr) auto;align-items:center;gap:8px;padding:10px;border-radius:10px;border:1px solid #b5c9ec;background:linear-gradient(#fff,#edf4ff);color:#254685 }
        .ro-jobs img { object-fit:contain }
        .ro-jobs>img[hidden]{display:none}
        .ro-jobs:has(.job-picker){display:flex;justify-content:space-between;padding:6px 10px;align-items:center}
        .job-current{font-size:14px;color:#234375}
        .job-dialog{width:min(730px,94vw);max-height:85dvh;box-sizing:border-box;border:1px solid #a6bbe5;border-radius:15px;padding:16px;background:#f4f7ff;color:#183665;font:15px/1.5 system-ui;box-shadow:0 14px 50px #132e5c40}
        .job-dialog::backdrop{background:#0c214962}
        .job-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;font-size:18px;font-weight:bold}
        .job-picker .job-bar button{font-size:14px;padding:5px 12px}
        .job-picker .job-launch,.job-picker .job-apply:not(:disabled){background:#315ba2;color:#fff;font-weight:700;white-space:nowrap}
        .job-picker .job-launch:hover,.job-picker .job-apply:not(:disabled):hover{background:#234785}
        .job-dialog .job-apply{margin:12px auto 0;width:100%}
        .job-dialog .ro-job-path{margin-top:12px}
        .job-dialog .job-grid{margin-top:0;max-height:40dvh}
        .job-picker summary,.job-picker input,.job-picker button{border-radius:9px;border:1px solid #b5c9ec;background:#fff;color:#214377;font:inherit;padding:9px 12px;cursor:pointer;line-height:1.45}
        .job-picker summary{font-weight:700}
        .job-picker input{box-sizing:border-box;width:100%;cursor:text;margin:9px 0}
        .job-filters,.job-grid{display:grid;gap:7px;grid-template-columns:repeat(3,minmax(0,1fr))}
        .job-filters button{padding:7px 2px}
        .job-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));margin-top:9px;max-height:min(34vh,300px);overflow:auto;overscroll-behavior:contain;padding:2px 4px 2px 2px}
        .job-grid button{text-align:left;overflow-wrap:anywhere}
        .job-grid small{display:block;color:#45608c;margin-top:4px}
        .job-picker button:hover,.job-picker summary:hover{background:#edf5ff;border-color:#5682cd}
        .job-picker button[aria-pressed=true]{background:#315ba2;border-color:#315ba2;color:white}
        .job-grid button[aria-pressed=true] small{color:white}
        @media(max-width:640px){.job-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.job-dialog{padding:12px;font-size:14px}.job-picker .job-grid button{padding:8px}}
        .ro-jobs .ro-btn { min-height:40px }
        .ro-job-path { grid-column:1/-1;display:grid;gap:5px;font-size:12px;line-height:1.5 }
        .ro-job-path strong { color:#173873;font-size:14px }
        .ro-job-path progress { width:100%;height:7px;accent-color:#3e75c8 }
        #npc-text .solo-map-fields { display:grid;gap:6px;min-width:0;padding:8px;border:1px solid #aec6e7;border-radius:8px;background:#f1f6ff;color:#213c73 }
        #npc-text .solo-map-fields label { display:grid;grid-template-columns:5em minmax(0,1fr);align-items:center;gap:6px }
        #npc-text .solo-map-fields select { width:100%;min-width:0;min-height:32px;font-size:13px }
        #npc-text .solo-map-fields .solo-atlas { display:grid;grid-template-columns:76px 1fr;align-items:center;gap:10px }
        #npc-text .solo-atlas img { width:76px;height:76px;object-fit:contain;border-radius:7px;background:#273955 }
        #npc-text .solo-atlas .nightmare { filter:sepia(1) hue-rotate(225deg) saturate(2);background:#612857;outline:2px solid #9657cb }
        #npc-text .solo-map-fields small { white-space:normal;line-height:1.5;overflow-wrap:anywhere }
        #solo-battle-options { max-height:calc(100dvh - 100% - 66px); overflow-y:auto; overscroll-behavior:contain }
        #solo-battle-options .solo-switch { display:flex; align-items:center; justify-content:space-between; width:100%; min-width:0; min-height:29px; padding:2px 3px; font:inherit; border:1px solid #b9cbea; border-radius:6px; color:#164578; background:white; cursor:pointer; touch-action:manipulation }
        .solo-switch::after { content:""; width:29px; height:17px; flex:none; border-radius:10px; background:radial-gradient(circle at 9px 50%,white 6px,transparent 7px),#8092ab }
        .solo-switch[aria-checked="true"]::after { background:radial-gradient(circle at 20px 50%,white 6px,transparent 7px),#315bbb }
        #solo-battle-options label.solo-special-row{grid-template-columns:auto minmax(0,1fr);gap:6px;align-items:center;border-top:1px solid #becfed;margin-top:3px;padding:8px 3px 4px;cursor:pointer;font-size:11px;white-space:normal}
        #solo-battle-options .solo-special-row input{width:15px;height:15px;margin:0;accent-color:#305ec4}
        #solo-battle-options .solo-special-row:has(:checked){background:#fff1db;color:#79420e}
        #solo-battle-options .solo-sell-label { grid-template-columns:minmax(0,1fr); gap:3px; text-align:center; padding-top:2px; font-size:11px }
        #solo-battle-options.party-cards > :not(#solo-card-toggle) { display:none!important }
        #solo-battle-options:not(.party-cards) #solo-pace[aria-expanded="false"] ~ * { display:none }
        #solo-battle-options.tower-controls > :not(#solo-crow-controls,label:has(#solo-movement,#solo-speed)){ display:none!important }
        #solo-battle-options.tower-controls > label:has(#solo-movement,#solo-speed),#solo-battle-options.tower-controls > #solo-crow-controls:not([hidden]){ display:grid!important }
        #solo-pace::after { content:" ▴" }
        #solo-pace[aria-expanded="false"]::after { content:" ▾" }
        #solo-pace, #solo-battle-options .solo-view { width:100%; padding:4px 0; font:inherit; border-radius:5px; border:1px solid #95b1d5; background:#fff; color:#194f85; cursor:pointer; }
        #sale-rule-dialog{width:min(380px,90vw);box-sizing:border-box;color:#25395e;background:#f7faff;border:1px solid #7895cc;border-radius:16px;font:inherit}
        #sale-rule-dialog::backdrop{background:#0c193aaa}
        #sale-rule-dialog form{display:grid;gap:12px}
        #sale-rule-dialog .rule-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        #sale-rule-dialog label{display:flex;align-items:center;justify-content:space-between;gap:4px}
        #sale-rule-dialog select{font:inherit;background:#fff;color:#234b98;border:1px solid #a7bfe5;border-radius:6px;padding:5px}
        #sale-rule-dialog small{line-height:1.6;color:#8a3b16}
        #shop-token[hidden]{display:none}
        #solo-offline h4{margin:10px 0 4px}
        #solo-offline .retained{max-height:30dvh;overflow-y:auto;font-size:14px;text-align:left;overscroll-behavior:contain}
        #solo-offline .retained strong{display:block;background:#e2edff;color:#244582;padding:5px 8px;border-radius:5px}
        #solo-offline .retained b{margin-left:auto;white-space:nowrap;color:#244582}
        #solo-offline .retained div{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid #d3def2}
        #solo-offline .retained img{width:26px;height:26px;object-fit:contain}
        #solo-offline-start[hidden],#stg-exchange[hidden],#stg-offline[hidden]{display:none}
        #solo-offline{width:min(390px,88vw);box-sizing:border-box;padding:0;border:1px solid #7895cc;border-radius:16px;color:#25395e;background:#f7faff;box-shadow:0 12px 36px #10244255;font:inherit}
        #solo-offline::backdrop{background:#0c193aaa}
        #solo-offline h3{margin:0;padding:12px 18px;color:white;background:linear-gradient(#90ade4,#36579c)}
        #solo-offline section{padding:16px;display:grid;gap:12px;line-height:1.6}
        #solo-offline output{background:#e6efff;color:#234b98;border-radius:10px;padding:12px;font-weight:bold;white-space:pre-line}
        #solo-offline progress{width:100%;accent-color:#3868c7}
        #solo-offline small{white-space:pre-line}
        #solo-loot-result[hidden] {display:none}
        .solo-mvp-pity { display:grid;gap:4px;padding:8px 10px;margin:6px 0;border-radius:7px;background:#e8efff;color:#203b63;font:600 12px/1.4 system-ui,sans-serif;font-variant-numeric:tabular-nums }
        .solo-mvp-pity[hidden] {display:none}
        .solo-mvp-pity progress { width:100%;height:10px;accent-color:#4168c5 }
        .solo-mvp-pity strong {color:#875000}
        #solo-loot header,#solo-loot article { display:flex;align-items:center;gap:9px }
        #solo-loot header { justify-content:space-between;font-size:17px }
        #solo-loot-summary { margin:10px 0;padding:8px 10px;border-radius:7px;background:#e2edff;font-weight:600 }
        #solo-loot section { max-height:44dvh;overflow:auto;overscroll-behavior:contain;margin-bottom:10px }
        #solo-loot article { padding:7px 2px;border-bottom:1px solid #d6e3f6 }
        #solo-loot article span { flex:1;overflow-wrap:anywhere }
        #solo-loot img { width:32px;height:32px;object-fit:contain }
        #solo-loot small { display:block;color:#526680 }
        #solo-loot, #solo-pace-list { box-sizing:border-box; width:min(360px,92vw); max-height:78dvh; overflow:auto; padding:16px; border:1px solid #90add6; border-radius:12px; background:#f7faff; color:#203b63; font:14px/1.55 system-ui,sans-serif; pointer-events:auto; }
        #solo-pace-list section { white-space:pre-line; font-variant-numeric:tabular-nums; }
        #solo-pace-list button { float:right; }
        #solo-battle-options select {
            width:100%; min-width:0; height:27px; padding:0 2px;
            border:1px solid #a5b7d8; border-radius:5px; font:inherit;
            background:#fff; color:inherit; cursor:pointer;
        }
        #hud:has(#solo-battle-options:not([hidden])) #speed-btn { display:none; }
        @media (max-width:720px),(max-height:500px) {
            #hud:has(#solo-battle-options:not([hidden])) #timer-box {
                top:calc(var(--col-t) + var(--col-w) + 145px);
            }
        }
        #solo-card-dialog {box-sizing:border-box;margin:auto;width:min(1080px,96vw);height:min(940px,94dvh);max-width:none;max-height:none;padding:0;overflow:hidden;border:1px solid #6687b5;border-radius:14px;background:#f1f5fc;color:#203859;font:inherit;box-shadow:0 18px 70px #10214866}
        #solo-card-dialog::backdrop {background:#09183199}
        #solo-card-dialog[open] {display:flex;flex-direction:column}
        #solo-card-dialog header {display:flex;align-items:center;justify-content:space-between;background:linear-gradient(#4879ba,#244981);color:white;padding:8px 16px;font-size:19px}
        #solo-card-dialog header button {min-width:78px;min-height:40px}
        #solo-options-pane {padding:12px 16px;min-height:0;flex:1;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;gap:6px}
        .solo-settings-controls {display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px}
        #opt-body .survivor-look-setting {gap:8px}
        #opt-body .survivor-look-setting select {font:inherit;font-weight:600;color:#204882;min-width:0;width:9em;max-width:44%;padding:6px;border:1px solid #a9bfe8;border-radius:7px;background:#f7faff}
        #solo-card-dialog .opt-row {display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;margin:0;gap:6px;min-height:40px;font-size:14px}
        #solo-card-area {display:flex;align-items:center;flex-wrap:wrap;gap:4px 16px;padding:6px 10px;border:1px solid #b6cbe7;border-radius:10px;background:#e7f0fc;color:#173e70}
        .solo-support-area {display:flex;max-width:100%;width:fit-content;gap:2px;padding:3px;margin:8px 0;background:#ccddf1;border-radius:9px}
        #cp-trees .solo-support-area button,#solo-card-area button {min-width:77px;min-height:40px;padding:4px 12px;border:0;border-radius:7px;color:#284569;background:transparent;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
        #cp-trees .solo-support-area button[aria-pressed=true],#solo-card-area button[aria-pressed=true] {background:#235798;color:white;box-shadow:0 2px 4px #24457333}
        #cp-trees .solo-support-area [data-area=custom][aria-pressed=true],#solo-card-area [data-card-area=custom][aria-pressed=true] {background:#604097}
        #solo-card-area [role=group] {display:flex;gap:2px;padding:3px;background:#ccddf1;border-radius:9px}
        #solo-card-area small {font-size:13px;line-height:1.5;color:#385877}
        #solo-card-area label.opt-row {gap:10px}
        #solo-card-resets {display:flex;gap:6px;flex-wrap:wrap}
        #solo-card-dialog #solo-cast-reset {min-height:40px;margin:0}
        @media(max-width:760px){
          #solo-card-area {gap:4px 8px;justify-content:space-between;padding:5px 6px}
          #solo-card-area button {min-width:55px;padding:4px 8px;min-height:42px}
          #solo-card-area small {width:100%;font-size:12px}
          #solo-card-area label.opt-row {gap:5px;font-size:13px}
        }
        #solo-card-dialog #solo-card-kind {flex:none;gap:6px;margin:2px 0}
        #solo-card-dialog #solo-card-kind button {flex:1;min-height:44px;font-size:16px}
        #solo-card-dialog #solo-card-kind button[aria-pressed=true] {background:#28569e;border-color:#103b7c;color:white;text-shadow:none}
        #solo-card-dialog #solo-skill-help {font-size:14px;line-height:1.5;margin:0;overflow-wrap:anywhere}
        #solo-card-dialog #solo-skill-panel {flex:1;max-height:none;min-height:200px;background:#e5edf9;border:1px solid #adc1df;border-radius:9px;scrollbar-gutter:stable;overscroll-behavior:contain}
        #solo-card-dialog #solo-skill-reset {align-self:flex-start;margin:0;min-height:40px}
        #solo-card-dialog .solo-skill-grid {padding:10px 12px;gap:10px;font-size:16px;grid-template-columns:72px minmax(0,1fr) 96px 76px 96px}
        #solo-card-dialog .solo-skill-grid.solo-support {grid-template-columns:72px minmax(0,1fr) 92px}
        #solo-card-dialog .solo-skill-heading {font-size:14px;color:#38547f;text-align:center;padding:8px 12px}
        #solo-card-dialog .solo-skill-heading span:nth-child(2){text-align:left}
        #solo-card-dialog .solo-skill-name {font-weight:700;gap:8px}
        #solo-card-dialog li.solo-support>span:last-of-type {text-align:center;color:#315285;font-weight:bold}
        #solo-card-dialog li.solo-skill-grid {background:white;border-radius:8px;margin:0 5px 7px;box-shadow:0 1px 2px #23477316}
        #solo-card-dialog li.solo-skill-grid:has(.solo-carry input:checked){box-shadow:inset 4px 0 #108367}
        #solo-card-dialog li.solo-banished {background:#edf0f5}
        #solo-card-dialog li.solo-banished .solo-skill-name {text-decoration:none}
        #solo-card-dialog li.solo-banished .solo-skill-name img {filter:grayscale(1)}
        #solo-card-dialog .solo-skill-description {font-size:14px;line-height:1.55;font-weight:400;color:#354d6b}
        #solo-card-dialog .solo-skill-grid input[type=number],#solo-card-dialog .solo-skill-grid button,#solo-card-dialog #solo-chest-actions button,#solo-card-dialog .solo-aspects summary {box-sizing:border-box;min-height:44px;font-size:16px;text-align:center}
        #solo-card-dialog .solo-skill-grid button {width:100%;padding:3px;font-size:14px;min-width:0}
        #solo-card-dialog .solo-skill-grid .solo-star[aria-pressed=true]{background:#fff3c7;border-color:#c39031;color:#754900}
        #solo-card-dialog .solo-skill-grid button.solo-ban[aria-pressed=true]{background:#ffebe6;border-color:#ce7c68;color:#8d3120}
        #solo-card-dialog .solo-skill-grid button.solo-ban[aria-pressed=false]{background:#e3f4f1;color:#14604f;border-color:#82baac}
        #solo-card-dialog .solo-skill-name img {width:30px;height:30px}
        #solo-card-dialog .solo-grid-input {display:grid;gap:4px;min-width:0}
        #solo-card-dialog .solo-grid-input span {display:none}
        #solo-card-dialog .solo-cast-settings {gap:6px 20px;padding:8px 12px;font-size:14px}
        #solo-card-dialog .solo-cast-settings label {flex-wrap:wrap}
        #solo-card-dialog .solo-cast-settings input[type=number] {width:5rem}
        #solo-card-dialog .solo-aspects {grid-column:1/-1}
        #solo-card-dialog .solo-aspects summary{text-align:left;padding:10px}
        #solo-card-dialog .solo-skill-grid .solo-carry,.solo-skill-grid.solo-support .solo-carry {box-sizing:border-box;margin-left:auto;justify-content:center;min-height:44px;min-width:116px;font-size:15px;background:#f4f6fa;color:#465671;border:1px solid #9eb0cb;border-radius:8px;padding:6px 10px}
        #solo-card-dialog .solo-skill-grid .solo-carry:has(input:checked),.solo-skill-grid.solo-support .solo-carry:has(input:checked){background:#086b56;color:#fff;border-color:#065643}
        #solo-card-dialog .solo-carry input,.solo-skill-grid.solo-support .solo-carry input {width:19px;height:19px;accent-color:#086b56}
        #solo-card-dialog :focus-visible {outline:3px solid #d38b18;outline-offset:1px}
        @media(max-width:760px),(max-height:580px){
          #solo-card-dialog {width:100vw;height:100dvh;border-radius:0}
          #solo-card-dialog header {padding:5px 10px}
          #solo-options-pane {padding:6px;gap:4px;display:block}
          #solo-card-dialog .solo-settings-controls {gap:2px 10px}
          #solo-card-dialog #solo-card-kind {position:sticky;top:-6px;z-index:3;background:#f1f5fc;padding:5px 0}
          #solo-card-dialog #solo-skill-panel {overflow:visible;border:0;min-height:0;background:transparent}
          #solo-card-dialog .solo-skill-heading {display:none}
          #solo-card-dialog li.solo-skill-grid {margin:8px 0;border:1px solid #c8d6e9}
          #solo-card-dialog #solo-skill-panel .solo-skill-grid:not(.solo-support) {grid-template-columns:1fr 1fr 1.1fr 1.25fr;align-items:end;padding:12px 10px;gap:8px}
          #solo-card-dialog li:not(.solo-support)>.solo-skill-name {grid-column:1/-1;grid-row:1}
          #solo-card-dialog .solo-grid-input span{display:block;text-align:center;font-size:13px;color:#405c84}
          #solo-card-dialog .solo-skill-grid.solo-support {grid-template-columns:1fr auto;align-items:center;gap:8px;padding:12px 10px}
          #solo-card-dialog li.solo-support>.solo-skill-name {grid-column:1/-1;grid-row:1}
          #solo-card-dialog li.solo-support>.solo-grid-input {display:flex;align-items:center;gap:10px}
          #solo-card-dialog li.solo-support>.solo-grid-input input {width:68px}
          #solo-card-dialog .solo-skill-grid input[type=number]{font-size:16px;padding:2px}
          #solo-card-dialog .solo-cast-settings {padding:8px;justify-content:space-between;gap:6px}
          #solo-card-dialog .solo-cast-settings label {font-size:13px}
          #solo-card-dialog .solo-cast-settings input[type=number]{width:4rem}
          #solo-card-dialog #solo-skill-reset {margin:8px 0 16px}
        }
        #solo-card-tools {display:flex;align-items:center;gap:6px;flex:none}
        #solo-card-tools input,#solo-card-tools select {box-sizing:border-box;min-width:0;border:1px solid #9eb3d0;border-radius:6px;background:white;color:#193969;height:38px;font-size:16px;padding:4px 8px}
        #solo-card-search {flex:1}
        #solo-card-count {font-size:14px;color:#38547f;white-space:nowrap}
        #solo-card-empty {text-align:center;padding:10px}
        #solo-play-options {flex:none;border:1px solid #b7cce5;border-radius:9px;color:#203d5f;background:#fff;padding:0 10px;font-size:14px;line-height:1.45}
        #solo-play-options[open]{padding-bottom:10px}
        #solo-play-options summary {cursor:pointer;padding:9px 2px;font-weight:700;color:#23548a}
        #solo-play-options .solo-play-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));gap:7px}
        #solo-play-options label {display:flex;align-items:flex-start;gap:8px;padding:10px;background:#eff5fd;border-radius:7px;font-weight:700;cursor:pointer}
        #solo-play-options [data-play] {appearance:auto;flex:none;width:18px;min-width:0;height:18px;margin:1px 0 0;accent-color:#235798}
        #solo-play-options small {display:block;font-size:13px;color:#455d7c;font-weight:400;margin-top:3px}
        #solo-play-options .solo-undo-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:9px 0 5px}
        #solo-play-options button {min-height:38px}
        #solo-play-options output {color:#295578;overflow-wrap:anywhere;flex:1 1 220px}
        #solo-card-dialog .solo-guidance summary {cursor:pointer;padding:6px 3px;color:#365787;font-size:14px}
        #solo-card-dialog #solo-skill-list li[hidden],#solo-card-dialog li:not(.solo-open)>:is(small,.solo-cast-settings,.solo-aspects){display:none!important}
        #solo-card-dialog li>small {grid-column:1/-1;white-space:normal;padding:4px 6px;overflow-wrap:anywhere}
        #solo-card-dialog li.solo-skill-grid {margin:0 3px 2px;padding:3px 8px;gap:5px;border-radius:5px}
        #solo-card-dialog li.solo-open {background:#f2f7ff;outline:1px solid #8daed9}
        #solo-card-dialog li .solo-skill-name {flex-wrap:nowrap;min-width:0;gap:4px}
        #solo-card-dialog li.solo-skill-grid :is(input[type=number],button,.solo-carry) {min-height:36px;height:auto;padding:4px;font-size:14px}
        #solo-card-dialog li.solo-skill-grid .solo-carry {min-width:96px;flex:none}
        #solo-card-dialog li.solo-skill-grid button.solo-expand {display:flex;align-items:center;gap:6px;text-align:left;flex:1;cursor:pointer;border:0;background:transparent;color:#193963;font-weight:700;font-size:15px;overflow-wrap:anywhere}
        #solo-card-dialog button.solo-expand:after {content:"▸";color:#5777a2;margin-left:auto}
        #solo-card-dialog .solo-open button.solo-expand:after {content:"▾"}
        #solo-card-dialog .solo-skill-name img {width:24px;height:24px;flex:none}
        @media(max-width:760px),(max-height:580px){
          #solo-card-dialog #solo-skill-panel li.solo-skill-grid {padding:3px 5px;gap:4px;margin:2px 0}
          #solo-card-dialog #solo-skill-panel li:not(.solo-open).solo-skill-grid {grid-template-columns:minmax(0,1fr)}
          #solo-card-dialog #solo-skill-panel li:not(.solo-open)>:not(.solo-skill-name){display:none}
          #solo-card-dialog li.solo-skill-grid .solo-carry {min-width:90px}
          #solo-card-dialog .solo-expand:before {content:attr(data-rank);font-size:12px;color:#52698d;font-weight:500}
          #solo-card-dialog li.solo-banished .solo-expand {color:#82544e}
          #solo-card-dialog li.solo-skill-grid .solo-expand {min-height:40px}
          #solo-card-dialog #solo-skill-panel li.solo-open .solo-grid-input input {font-size:16px}
        }
        .solo-skill-grid .solo-carry { display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap;font-size:12px;font-weight:700;color:#59677e;padding:4px 7px;background:#edf0f5;border:1px solid #ccd4e1;border-radius:6px }
        .solo-skill-grid .solo-carry:has(input:checked) { color:#075b43;background:#e2f7ef;border-color:#8bcdb6 }
        .solo-skill-grid .solo-carry input { width:16px;height:16px;margin:0;accent-color:#09815b }
        .solo-skill-grid.solo-support { grid-template-columns:3.2rem minmax(0,1fr) 4.5rem }
        .solo-support.solo-skill-heading span:empty {display:none}
        #cp-trees{overflow-anchor:none}
        #cp-trees .skill-refund{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:6px 12px;margin-bottom:8px;color:#38578c}
        #cp-trees .skill-refund button{white-space:nowrap}
        #cp-trees .ore-row[data-skill-key] {display:block;box-sizing:border-box;min-width:0;padding:10px 12px;height:auto;white-space:normal;text-align:left;overflow-wrap:anywhere}
        #cp-trees .sv-skill-head {display:flex;gap:6px;align-items:center}
        #cp-trees .sv-skill-head img {width:32px;height:32px;object-fit:contain;margin:0;flex:none}
        #cp-trees .sv-skill-head strong {flex:1;min-width:0;color:#1e3b65;font-size:16px;line-height:1.4}
        #cp-trees .sv-skill-head span {font-weight:600;color:#465f84;font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}
        #cp-trees .sv-skill-head button {width:34px;min-width:34px;min-height:34px;padding:2px;font-size:18px;flex:none}
        #cp-trees .survivor-tree-effect {display:block;margin:5px 0 0;color:#344d72;font-size:14px;font-weight:400;line-height:1.55;white-space:pre-wrap}
        #cp-trees .sv-skill-requirements:not(:empty) {display:flex;flex-wrap:wrap;gap:2px 14px;margin-top:6px;color:#526580;line-height:1.5}
        #cp-trees .sv-skill-requirements>small {font-size:12px;font-weight:400}
        @media(max-width:520px){
          #cp-trees .ore-row[data-skill-key] {padding:8px}
          #cp-trees .sv-skill-head {gap:4px}
          #cp-trees .sv-skill-head img {width:26px;height:26px}
          #cp-trees .sv-skill-head strong {font-size:15px}
          #cp-trees .sv-skill-head button {width:36px;min-height:36px}
        }
        .solo-cast-settings {grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px 14px;padding:5px 8px;background:#edf4ff;border-radius:6px;color:#23457c}
        .solo-cast-settings label {display:inline-flex;align-items:center;gap:5px;font-weight:600}
        .solo-skill-grid .solo-cast-settings input {width:4.4rem;font-weight:400}
        .solo-aspects { grid-column:2/-1;color:#254582; }
        .solo-aspects summary {cursor:pointer;padding:6px 0;font-weight:bold}
        .solo-aspects small {display:block;font-size:12px;line-height:1.5;color:#435475;white-space:normal}
        .solo-aspects label {display:inline-flex;align-items:center;gap:4px;margin:4px 10px 4px 0}
        #solo-skill-panel .solo-aspects label {display:flex;flex-wrap:wrap;max-width:360px}
        #solo-skill-panel .solo-aspects label span {margin-left:auto}
        #solo-skill-panel .solo-aspects input[type=number] {width:68px;min-height:30px}
        .solo-aspects select {font:inherit;min-height:30px;color:#1c427d;border:1px solid #94b1dc;background:white;border-radius:5px}
        @media(max-width:540px){#solo-skill-panel .solo-skill-grid:not(.solo-support){grid-template-columns:32px minmax(0,1fr) 44px 28px 28px;gap:2px}.solo-aspects{grid-column:1/-1}}
        #solo-loadout { justify-self:end; min-height:30px; }
        #options:not(.hidden) { z-index:11000; }
        #solo-card-kind { display:flex; gap:4px; margin:10px 0 6px; }
        #solo-card-kind button[aria-pressed="true"] { background:#d7e4ff; color:#193d86; border-color:#587dc6; }
        #solo-chest-actions:not([hidden]) {display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}
        #solo-chest-actions span {margin-left:auto;color:#254582;font-size:12px}
        #solo-skill-panel.solo-chest li button:last-child {color:#11664d;background:#e6f8ee;border-color:#91cdb0}
        #solo-skill-panel.solo-chest li.solo-banished button:last-child {color:#784337;background:#fff1ee;border-color:#d7aaa0}
        #solo-skill-help { margin:0 0 8px; }
        #solo-skill-panel { max-height:min(40dvh,20rem); overflow:auto; }
        .solo-skill-grid {
            display:grid; grid-template-columns:3.2rem minmax(4rem,1fr) 4.5rem 2.1rem 2.5rem;
            gap:4px; align-items:center; padding:4px; font-size:12px;
        }
        .solo-skill-heading { position:sticky; top:0; z-index:1; background:#e6eefc; font-weight:700; }
        #solo-skill-list { margin:0; padding:0; list-style:none; }
        #solo-skill-list li { border-bottom:1px solid #b5c7e485; }
        #solo-skill-list li.solo-banished { background:#e5e8ef; }
        #solo-skill-list li.solo-banished .solo-skill-name { text-decoration:line-through; }
        .solo-skill-name { display:flex; flex-wrap:wrap; align-items:center; gap:4px; min-width:0; overflow-wrap:anywhere; }
        .solo-skill-description { flex:0 0 100%; font-size:11px; line-height:1.4; white-space:pre-wrap; }
        .solo-skill-name img { width:20px; height:20px; object-fit:contain; flex:none; }
        .solo-skill-grid input { width:100%; min-width:0; height:29px; padding:2px 4px;
            color:inherit; border:1px solid #99afd6; border-radius:5px; background:#fff; font:inherit; }
        .solo-skill-grid button { min-height:29px; padding:2px; }
        .solo-skill-grid button[aria-pressed="true"] { background:#d7e4ff; color:#193d86; border-color:#587dc6; }
        .solo-skill-grid .solo-star[aria-pressed="true"] { color:#6a4100; background:#fff0bf; }
        #solo-skill-reset { margin-top:8px; }
        </style></head>""",
    )
    html = replace_once(html, '      </div>\n      <div id="skillbar"></div>', """        <div id="solo-battle-options" hidden aria-label="戰鬥設定">
          <button id="solo-pace" type="button" aria-expanded="true" title="收合或展開戰鬥設定">ASPD</button>
          <button class="solo-view" type="button" popovertarget="solo-pace-list">攻速詳情</button>
          <label>倍速 <select id="solo-speed"><option value="1">1×</option><option value="2">2×</option><option value="3">3×</option></select></label>
          <button id="solo-estimation" class="ro-btn small" type="button" hidden>怪物情報</button>
          <button id="solo-relocation" class="ro-btn small" type="button" hidden>弓身彈影</button>
          <button id="solo-ro_ht_removetrap" class="ro-btn small" type="button" hidden>陷阱移除</button>
          <button id="solo-pet-hide" class="ro-btn small" type="button" hidden>隱匿 Lv.1</button>\n          <button id="solo-backslide" class="ro-btn small" type="button" hidden>後退迴避</button>\n          <button id="solo-nc_f_sideslide" class="ro-btn small" type="button" hidden>大步前進</button>\n          <button id="solo-nc_b_sideslide" class="ro-btn small" type="button" hidden>大步後退</button>\n          <button id="solo-sa_castcancel" class="ro-btn small" type="button" hidden>取消施法</button>\n          <div id="solo-crow-controls" hidden></div><button id="solo-destruct" class="ro-btn small" type="button" hidden>自我摧毀</button>\n          <button id="solo-ro_ht_springtrap" class="ro-btn small" type="button" hidden>爆破陷阱</button>\n          <select id="solo-element-field" aria-label="切換元素領域" hidden></select>\n          <select id="solo-hindsight" aria-label="自動念咒魔法" hidden></select>\n          <select id="solo-attack-element-spirit" aria-label="召喚精靈" hidden></select>\n          <select id="solo-attack-element-shape" aria-label="形態轉換" hidden></select>\n          <select id="solo-attack-element-crest" aria-label="自身紋章" hidden></select>\n          <select id="solo-attack-element-enemyCrest" aria-label="對敵紋章" hidden></select>\n          <select id="solo-attack-element-fist" aria-label="魔力拳" hidden></select>\n          <select id="solo-attack-element-fragment" aria-label="榴彈碎片" hidden></select>\n          <select id="solo-attack-element-integration" aria-label="元素整合" hidden></select>\n          <select id="solo-attack-element-mado" aria-label="魔導機甲" hidden></select>\n          <select id="solo-attack-element-wind" aria-label="溫暖的風屬性" hidden></select>\n          <select id="solo-attack-element-endow" aria-label="武器賦予" hidden></select>\n          <select id="solo-attack-element-converter" aria-label="肯貝特屬性" hidden></select>\n          <select id="solo-attack-element-arrow" aria-label="箭矢屬性" hidden></select>
          <label>掛機 <select id="solo-movement"><option value="off">關閉</option><option value="still">站樁</option><option value="smart">智慧・生存優先</option><option value="hunt">智慧・主動獵怪</option><option value="circle">繞圈</option></select></label>
          <button class="solo-switch" id="solo-card-toggle" type="button" role="switch" aria-checked="false" aria-label="自動選卡（技能與寶箱）" title="自動選卡（技能與寶箱）">自動選卡</button>
          <button class="solo-switch" id="solo-retry-toggle" type="button" role="switch" aria-checked="false">自動再戰</button>
          <button class="solo-view" type="button" popovertarget="solo-loot">累積戰利品</button>
          <label class="solo-sell-label">一般裝備自動販售<select id="solo-battle-sell"></select></label><button type="button" class="solo-view" data-sale-rule>詞條保留設定</button>
          <label class="solo-special-row"><input type="checkbox" id="solo-battle-special">自動販售特殊裝備</label>
        </div>
      </div>
      <div id="skillbar" style="max-width:94vw;overflow-x:auto"></div>""")
    html = replace_once(html, '<div id="opt-body"></div>', """<div id="opt-body"></div>
          <dialog id="solo-card-dialog" aria-labelledby="solo-settings-title">
            <header><strong id="solo-settings-title">自動選卡</strong><button type="button" class="ro-btn" id="solo-settings-close" autofocus>完成</button></header>
          <div id="solo-options-pane">
            <div id="solo-card-area">
              <div role="group" aria-label="編輯技能、選卡與寶箱的區域">
                <button type="button" data-card-area="normal" aria-pressed="true">普通</button>
                <button type="button" data-card-area="custom" aria-pressed="false">自創</button>
              </div>
              <label class="opt-row opt-check"><b>自動選卡與寶箱</b><input type="checkbox" id="solo-auto-cards"><span class="opt-switch" aria-hidden="true"></span></label>
              <small id="solo-area-note" role="status"></small>
            </div>
            <div class="solo-settings-controls">
            <label class="opt-row opt-check"><b>自動再戰（背景持續）</b><input type="checkbox" id="solo-auto-retry"><span class="opt-switch" aria-hidden="true"></span></label>
            <label class="opt-row"><b>自動販售特殊裝備</b><input type="checkbox" id="solo-sell-special"></label>
            <label class="opt-row"><b>一般裝備自動販售</b><select id="solo-auto-sell"><option value="-1">關閉</option><option value="0">白色</option><option value="1">白色及綠色</option><option value="2">藍色以下</option><option value="3">金色以下</option><option value="4">依詞條保留</option><option value="5">一般裝備全賣</option></select></label><button type="button" class="ro-btn small" data-sale-rule>詞條保留設定</button>
            </div>
            <details id="solo-play-options">
              <summary>戰鬥偏好與設定復原</summary>
              <div class="solo-play-grid">
                <label><input type="checkbox" data-play="adaptiveRange" checked><span>智慧站位<small>依主攻技能射程調整追擊與安全距離，優先閃避預警。</small></span></label>
                <label><input type="checkbox" data-play="adaptiveFx" checked><span>動態畫質<small>掉幀時減少跳字和裝飾特效，保留首領預警。</small></span></label>
                <label><input type="checkbox" data-play="backgroundEconomy" checked><span>背景省電<small>未聚焦時限制畫面幀率，切到其他分頁時減少繪圖與喚醒次數。戰鬥倍速不變。</small></span></label>
                <label><input type="checkbox" data-play="impactSounds" checked><span>戰鬥提示音<small>技能命中、暴擊、MVP 登場與稀有掉落。音量跟隨音效設定。</small></span></label>
              </div>
              <div class="solo-undo-row"><button type="button" class="ro-btn small" disabled>復原上一步</button><output aria-live="polite"></output></div>
              <small>本分頁保留最近 8 次技能、選卡及寶箱修改。復原共用設定會影響同職業角色。</small>
            </details>
            <div id="solo-card-kind" role="group" aria-label="選卡設定類別">
              <button class="ro-btn small" type="button" data-solo-kind="skill" aria-pressed="true">技能</button>
              <button class="ro-btn small" type="button" data-solo-kind="chest" aria-pressed="false">寶箱</button>
              <button class="ro-btn small" type="button" data-solo-kind="support" aria-pressed="false">輔助技能</button>
            </div>
            <div id="solo-card-tools">
              <input type="search" id="solo-card-search" placeholder="搜尋名稱" aria-label="搜尋名稱">
              <select id="solo-card-filter" aria-label="篩選狀態"></select>
              <span id="solo-card-count" role="status"></span>
            </div>
            <details class="solo-guidance"><summary>點名稱展開設定　·　查看規則</summary><p id="solo-skill-help" role="status"></p></details>
            <div id="solo-chest-actions" hidden>
              <button class="ro-btn small" type="button" data-ban="all">全部放逐</button>
              <button class="ro-btn small" type="button" data-ban="none">全部解除</button>
              <span role="status"></span>
            </div>
            <div id="solo-skill-panel" hidden>
              <div class="solo-skill-grid solo-skill-heading" aria-hidden="true">
                <span>順位</span><span id="solo-card-name">技能</span><span>等級上限</span><span>星標</span><span>放逐</span>
              </div>
              <p id="solo-card-empty" hidden>查無符合項目，請調整搜尋或篩選。</p>
              <ol id="solo-skill-list" aria-label="職業選卡規則"></ol>
            </div>
            <div id="solo-card-resets">
              <button class="ro-btn small" id="solo-skill-reset" type="button" hidden>重設本職業設定</button>
              <button class="ro-btn small" id="solo-cast-reset" type="button" hidden>重設攻擊施放</button>
            </div>
          </div></dialog>""")
    html = replace_once(html, '<div id="go-stats"></div>', """<div id="go-stats"></div>
          <button id="solo-offline-start" type="button" class="ro-btn small" hidden>設為離線模板並開始</button>
          <button id="solo-loot-result" type="button" class="ro-btn small" popovertarget="solo-loot" hidden>累積戰利品</button>
          <label id="solo-retry-option" hidden><input id="solo-stop-retry" type="checkbox">自動再戰</label>
          <small id="solo-retry-status" role="status"></small>""")
    html = replace_once(html, '<div id="cp-prim"></div>', '''<strong id="cp-budget-warning" role="status"></strong><label class="cp-batch">每次調整
      <select id="cp-batch" class="ro-btn small"><option value="1">1 級</option><option value="5">5 級</option><option value="10">10 級</option><option value="130">最大</option></select></label><div id="cp-prim"></div>''')
    html = replace_once(html, '<span class="muted desktop-only">+: subir · Clic derecho en +: subir 10 · −: bajar</span><span class="muted touch-only">+: subir · −: bajar</span>', '<span class="muted">依可用點數調整，右欄顯示本次消耗。</span>')
    html = replace_once(html,"</body>",'''<div id="solo-loot" popover aria-label="累積戰利品">
      <header><strong>累積戰利品</strong><button type="button" class="ro-btn small" popovertarget="solo-loot" popovertargetaction="hide">關閉</button></header>
      <div id="solo-loot-summary"></div><div id="solo-loot-pity" class="solo-mvp-pity" hidden></div><section></section>
      <small>含本場已拾取物品。自動再戰接續累計，手動開局或重新載入會重算。</small>
    </div><div id="solo-pace-list" popover>
      <button type="button" class="ro-btn small" popovertarget="solo-pace-list" popovertargetaction="hide">關閉</button>
      <strong>攻速與技能時間</strong>
      <p>攻擊取普攻間隔、共通延遲與獨立延遲中的最長時間。獨立輔助另計，彼此至少間隔 0.3 秒。技能冷卻縮減只縮短共通延遲。普攻和寶箱的攻擊速度加成合計上限 50%。普攻強化卡顯示加成總值的變化，寶箱顯示該物品的加成。時間以遊戲秒數計算。</p>
      <section></section></div></body>''')
    html = replace_once(html, "</head>", """<style>
.dr-forms{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;border:1px solid #bad0e9;border-radius:10px;background:#eff6ff}
.dr-forms .ro-btn{min-width:4.8em;flex:1 0 auto;padding:4px 8px}
.dr-forms .ro-btn[aria-pressed=true]{background:#20528b;color:white;box-shadow:inset 0 -3px #f1b755}
.dr-forms small{flex-basis:100%;color:#44638a;line-height:1.45}
</style></head>""")
    button = ""
    html = replace_once(html,'<b>Prontera</b><small>Plaza de la fuente</small>','<b>天津</b><small>城門大街</small>')
    if cloud_url:
        html = html.replace('#presets, #mailbox,','#presets,')
        html = replace_once(html, '<div class="ro-title">Cartero</div>', '<div class="ro-title">郵差 · 角色郵箱</div>')
        html = replace_once(html, 'id="mb-claim" hidden>Recoger', 'id="mb-claim" hidden>領取附件')
        html = replace_once(html, 'id="mb-close">Cerrar', 'id="mb-close">關閉')
        html = html.replace('#lobby-online, #party-frame,','#lobby-online,').replace('#trade, #party-wait,','#trade,')
        button = '<button class="ro-btn" type="button" id="cloud-open">雲端存檔</button>'
        slot_info = '<div id="slot-info" class="info-panel"></div>'
        html = replace_once(html, slot_info, slot_info + '<button class="ro-btn" type="button" id="cloud-settings">雲端存檔</button>')
        html = replace_once(html, '角色、裝備和進度儲存在目前使用的瀏覽器。', '登入後自動比對本機與雲端進度。')
        html = replace_once(html, "</body>", (ROOT / "scripts/survivor-cloud.html").read_text(encoding="utf-8") + "</body>")
        # Place the player list inside the town HUD, below the place name and behind NPC dialogs.
        town_online = '<small id="lobby-online"></small>'
        html = replace_once(html, town_online, town_online + '<button type="button" class="ro-btn" id="sv-room-open">主城玩家</button>')
        html = replace_once(html, "</body>", (ROOT / "scripts/survivor-party.html").read_text(encoding="utf-8") + "</body>")
    html = re.sub(r'(<button [^>]*id="sp-play".*?</button>)', r'\1' + button, html, count=1)
    html = replace_once(html, '<div id="cp-gs" class="gs-total"></div>', '')
    html = replace_once(html, '<div id="stg-gs" class="stg-gs"></div>', '')
    html = replace_section(html, '<div id="petkeeper"', '<div id="presets"', '')
    pet_style = (ROOT / "scripts/survivor-pets.css").read_text(encoding="utf-8")
    html = replace_once(html, "</head>", "<style>" + pet_style + "</style></head>")
    town_style = (ROOT / "scripts/survivor-town-minimap.css").read_text(encoding="utf-8")
    town_style += "\n" + (ROOT / "scripts/survivor-custom-gauntlet.css").read_text(encoding="utf-8")
    town_style += "\n" + (ROOT / "scripts/survivor-skill-timing.css").read_text(encoding="utf-8")
    town_style += "\n" + (ROOT / "scripts/survivor-detail-panel.css").read_text(encoding="utf-8")
    town_style += "\n" + (ROOT / "scripts/survivor-ui-motion.css").read_text(encoding="utf-8")
    html = replace_once(html, "</head>", "<style>" + town_style + "</style></head>")
    entry.write_text(html, encoding="utf-8")

    assets = client / "assets" / "manifest.json"
    asset_catalog = json.loads(assets.read_text(encoding="utf-8"))
    asset_catalog["sprites"]["npc_capsule"] = "sprites/npc_capsule.json"
    shutil.copyfile(ROOT / "assets/npc_capsule.png", assets.parent / "sprites/npc_capsule.png")
    (assets.parent / "sprites/npc_capsule.json").write_text(json.dumps({
        "image":"npc_capsule.png", "frames":[[0,0,72,108,36,102]],
        "actions":{"idle":{"delay":100,"dirs":[[0]]*8,"sounds":{}}}
    }), encoding="utf-8")
    for entry in priority:
        if entry["id"].startswith("ch1_"):
            asset_catalog["sprites"][entry["id"]] = "sprites/"+entry["id"]+".json"
    advanced = json.loads((client / "assets/advanced/catalog.json").read_text(encoding="utf-8"))
    asset_catalog["characters"]["bodies"].update(advanced["bodies"])
    shutil.copytree(ROOT/"assets/druid",client/"assets/druid",dirs_exist_ok=True)
    for job, human, dyes in (("druid","druid",24),("karnos","karnos",27),("alitea","karnos",27)):
        variants = {sex: {"json": "druid/"+human+suffix+".json","palettes":1,"jobDyes":list(range(101,101+dyes))}
                    for sex, suffix in (("m",""),("f","_f"))}
        for form in ("","_werewolf","_wereraptor"):
            asset_catalog["characters"]["bodies"][job+form]=variants

    # Stable aliases keep every existing save ID and reuse the original head's palette.
    # Keep GRF dye indices separate from legacy rows 0..16 and tower unlocks.
    job_dyes = json.loads((ROOT / "scripts/survivor-job-dyes.json").read_text())
    for variants in asset_catalog["characters"]["bodies"].values():
        for variant in variants.values():
            path = variant["json"]
            if path not in job_dyes:
                continue
            rows = job_dyes[path]
            variant["jobDyes"] = sorted(map(int, rows))
            part = client / "assets" / path
            data = json.loads(part.read_text(encoding="utf-8"))
            data["jobDyes"] = rows
            part.write_text(json.dumps(data, separators=(",",":")), encoding="utf-8")
    heads = asset_catalog["characters"]["heads"]
    originals = {sex: dict(rows) for sex, rows in heads.items()}
    def hair_image(entry):
        meta = assets.parent / entry["json"]
        image = meta.with_name(json.loads(meta.read_text())["image"])
        return hashlib.sha256(image.read_bytes()).digest()
    for sex, other in (("m", "f"), ("f", "m")):
        seen = {hair_image(row) for row in originals[sex].values()}
        for index, row in originals[other].items():
            digest = hair_image(row)
            if digest not in seen:
                alias = str(1000 + int(index))
                assert alias not in heads[sex]
                heads[sex][alias] = row
                seen.add(digest)
    asset_catalog["icons"].update(advanced["icons"])
    for k,row in json.loads((ROOT/"scripts/survivor-druid.json").read_text("utf8")).items():
        for ext in (".png", ".webp", ".svg"):
            path = "druid/icons/"+k.lower()+ext
            if (client/"assets"/path).is_file():
                asset_catalog["icons"][k.lower()] = path
                break
        else:
            raise RuntimeError("Missing Druid icon "+k)
    asset_catalog["druidEffects"] = sorted(p.stem for p in (client/"assets/druid/effects").glob("*.json"))
    for font in ("classic","digits","han"):
        asset_catalog["sprites"]["ui_damage_"+font] = f"cosmetics/{font}.json"
    asset_catalog["sprites"]["ui_footprints"] = "cosmetics/feet.json"

    asset_catalog["advancedEffects"] = advanced["str"]
    asset_catalog["advancedJobs"] = advanced["jobs"]
    asset_catalog["sprites"]["npc_job_angel"] = "sprites/npc_job_angel.json"
    for category in ("weapons", "shields", "dual"):
        overlay = asset_catalog["equipment"].get(category, {})
        for body, basic in {"lord_knight":"knight", "sniper":"hunter", "paladin":"crusader",
                            "assassin_cross":"assassin", "stalker":"rogue", "star_emperor":"star_gladiator"}.items():
            if basic in overlay:
                overlay.setdefault(body,overlay[basic])
    # Keep visual inheritance independent of combat jobs and item restrictions.
    equipment_art = asset_catalog["equipment"]
    equipment_art["weaponParents"] = {
        "rune_knight":"lord_knight","dragon_knight":"lord_knight",
        "royal_guard":"paladin","imperial_guard":"paladin",
        "ranger":"sniper","windhawk":"sniper","guillotine_cross":"assassin_cross",
        "shadow_cross":"assassin_cross","shadow_chaser":"stalker","abyss_chaser":"stalker",
        "creator":"alchemist","genetic":"alchemist","biolo":"alchemist",
        "clown":"bard","minstrel":"bard","troubadour":"bard","professor":"sage","sorcerer":"sage","elemental_master":"sage",
        "whitesmith":"blacksmith","mechanic":"blacksmith","meister":"blacksmith","rebellion":"gunslinger","night_watch":"gunslinger",
        "high_priest":"priest","arch_bishop":"priest","cardinal":"priest",
        "champion":"monk","sura":"monk","inquisitor":"monk",
        "high_wizard":"wizard","warlock":"wizard","arch_mage":"wizard",
        "star_gladiator":"priest","star_emperor":"priest","sky_emperor":"priest"}
    basics = {"단검":"dagger","검":"sword","양손검":"2hsword","활":"bow","카타르":"katar",
              "창":"spear","양손창":"2hspear","도끼":"axe","양손도끼":"2haxe","클럽":"mace",
              "책":"book","롯드":"rod","너클":"1803","악기":"instrument","채찍":"whip",
              # No separate Gatling overlay in the supplied client. Use a two-handed firearm.
              "개틀링건":"13150","수리검":"huuma","권총":"pistol","라이플":"13150","샷건":"13156","그레네이드건":"13160"}
    defaults = equipment_art["weaponDefaults"] = {}
    for job, sexes in equipment_art["weapons"].items():
        for sex, rows in sexes.items():
            for kind, suffix in basics.items():
                path = next((p for p in rows.values() if p.endswith(f"_{sex}_{suffix}.json")), None)
                if path:
                    defaults.setdefault(job, {}).setdefault(sex, {})[kind] = path
    # Legacy client aliases these four katars to dagger art in five body tables.
    for sexes in equipment_art["weapons"].values():
        for sex, rows in sexes.items():
            for item_id in ("1250", "1253", "1261", "1265"):
                if rows.get(item_id, "").endswith("_dagger.json"):
                    rows[item_id] = defaults["assassin"][sex]["카타르"]
    # Bard and dancer can use either appearance. Only the weapon layer is shared.
    for sex, other, kind in (("m","f","채찍"),("f","m","악기")):
        defaults["bard"][sex].setdefault(kind, defaults["bard"][other][kind])
    added_cards = set()
    for entry in priority:
        native, card = entry["id"], str(entry["card"])
        asset_catalog["sprites"][native] = "sprites/" + entry.get("sprite", native) + ".json"
        if entry["card"] is None or card in added_cards:
            continue  # Variants may drop the same card.
        added_cards.add(card)
        asset_catalog["cards"][card] = {"name": entry.get("cardName",entry["name"] + "卡片"), "image": f"cards/{card}.png", "description": []}
    asset_catalog["cards"]["27262"] = {"name":"狄瓦伊卡片", "image":"cards/sealed-back.png", "description":[]}
    for cid, name in (captain_cards | apostles).items():
        asset_catalog["cards"][cid]={"name":name,"image":f"cards/{cid}.png","description":[]}
    for row in sealed_meta:
        sealed_id = str(row["record"]["Id"])
        art = f"cards/{sealed_id}.png"
        if not (assets.parent / art).is_file():
            art = "cards/sealed-back.png"
        asset_catalog["cards"][sealed_id] = {"name":row["name"], "image":art, "description":row.get("description",[])}
    asset_catalog["items"].update(extra_items)
    for aegis, (icon_source_id, *_restrictions) in OPEN_GEAR_VARIANTS.items():
        row = equipment[aegis]
        icon_source = asset_catalog["items"][str(icon_source_id)]
        asset_catalog["items"][str(row["Id"])] = {
            **{key: icon_source[key] for key in ("icon", "art") if key in icon_source},
            "slots": row.get("Slots", 0),
        }
    asset_catalog["items"]["13158"] = {
        "name": "Butcher", "slots": 0, "icon": asset_catalog["icons"]["gs_gatlingfever"],
        "description": ["格林機槍", "攻擊力 75", "武器等級 3", "需求基本等級 68"],
    }
    # TWRO display names by numeric ID; never alter the original combat catalog.
    twro_names = json.loads((ROOT / "scripts" / "survivor-twro-item-names.json").read_text(encoding="utf-8"))["names"]
    for category in ("items", "cards"):
        for item_id, item in asset_catalog.get(category, {}).items():
            if item_id in twro_names and isinstance(item, dict):
                item["name"] = twro_names[item_id]
    capsule_art = json.loads((client / "assets/capsule/catalog.json").read_text())
    asset_catalog["items"]["2153"] = dict(name="帝國黃金盾", slots=1, icon="capsule/2153.png", art="capsule/2153_art.png")
    for prize in prizes + lt_gear + shadow_gear:
        key = str(prize["id"])
        art = capsule_art[key]
        entry = asset_catalog["items"].setdefault(key, {})
        entry.update(name=prize["name"], slots=prize["sockets"], icon=f"capsule/{key}.png",
                     art=f"capsule/{key}_art.png")
        if "m" in art and "f" in art:
            asset_catalog["equipment"]["headgear"][key] = {sex:art[sex] for sex in ("m","f")}
    # Equipment descriptions report base values only; dynamic bonuses belong to the equipped-stat UI.
    # Do not advertise original script effects that the Survivor engine may not implement.
    starter_stats = STARTER_STATS
    regional_notes = json.loads((ROOT / "scripts/survivor-regional-gear.json").read_text())
    # Track prerequisites independently from the test fixtures for unavailable sets.
    capsule_catalog_ids = {row["Id"] for row in equipment.values()}
    capsule_partners = {
        22202: [("巨神蟒蛇皮", (20717, 20718))],
        15367: [("闇●神官瑪嘉雷特卡片", (4363,)), ("阿斯特莉亞斗篷", (20905,))],
        460114: [("封印烏龜將軍卡片", (4494,)), ("不祥烏龜將軍卡片", (27119,))],
        480154: [("紅魔鬼法杖-OS", (26151,))],
        480269: [("夜勝魔卡片", (4457,))],
        480270: [("夜勝魔卡片", (4457,))],
        480480: [("神秘影子冠冕", (18975,)), ("無限俄塞里斯卡片", (4647,))],
        490669: [("物理系符文防具", (450274, 450279, 450281, 450282, 450283, 450285)),
                 ("靈魂淨化符文外袍及烙印版", (450280, 450284))],
    }
    gear_rows = {row["Id"]: row for row in equipment.values() if row["Type"] in ("Weapon", "Armor")}
    for item_id, (atk, matk, slots) in starter_stats.items():
        gear_rows[item_id] = {**gear_rows.get(item_id, {}), "Id": item_id, "Type": "Weapon", "Attack": atk,
                             "MagicAttack": matk, "Slots": slots, "WeaponLevel": 1, "EquipLevelMin": 1}
    for item_id, row in gear_rows.items():
        entry = asset_catalog.get("items", {}).get(str(item_id))
        if not isinstance(entry, dict):
            continue
        entry["slots"] = row.get("Slots", 0)
        if row["Type"] == "Weapon":
            description = [f'基礎物理攻擊力：{row.get("Attack", 0)}',
                           f'基礎魔法攻擊力：{row.get("MagicAttack", 0)}',
                           f'武器等級：{row.get("WeaponLevel", 1)}']
        else:
            description = [f'基礎物理防禦力：{row.get("Defense", 0)}',
                           f'防具等級：{row.get("ArmorLevel", 1)}']
        description.append(f'穿戴需求：角色等級 {row.get("EquipLevelMin", 1)} 級')
        for location, label in (("Left_Accessory","飾品(左)"),("Right_Accessory","飾品(右)"),("Both_Accessory","通用飾品（左右皆可穿戴，僅可插通用卡片）")):
            if row.get("Locations", {}).get(location):
                description.insert(0,label)
        parts = "".join(part for key, part in [("Head_Top","上"),("Head_Mid","中"),("Head_Low","下")] if row.get("Locations",{}).get(key))
        if len(parts)>1:
            entry["headLabel"]="頭"+parts
            description.insert(0,"頭"+parts+"（同時占用，換穿任一部位會自動卸下）")
        if row.get("Classes",{}).get("Upper") and not row["Classes"].get("Normal"):
            description.insert(0,"限符合職業條件的進階職業。")
        if row.get("Jobs", {}).get("Spirit_Handler") and not row["Jobs"].get("Summoner"):
            description.insert(0,"限魂靈師。")
        elif row.get("Jobs", {}).get("Summoner"):
            description.insert(0,"限召喚師系。")
        elif item_id in (1148,2521,5119,5125,500007):
            description.insert(0,"限超級初學者系。")
        if item_id in starter_stats or item_id in (2101, 2301) or not row.get("Refineable") or item_id not in (490818,490866,490867) and not any(w["id"]==item_id and w.get("series") in ("ring","black","curse") for w in frontier) and "Head_Top" not in row.get("Locations", {}) and any(
                row.get("Locations", {}).get(key) for key in ("Head_Mid", "Head_Low", "Both_Accessory", "Right_Accessory", "Left_Accessory")):
            description.append("不可精煉。")
        if item_id==2153:
            description.append("皇家禁衛隊系。MDEF +5、重壓盾擊傷害 +20%，從 +6 起每精煉 +1 再增加 2%。")
        if item_id==2347:
            description.append("搭配封印甦醒水晶龍卡片，受到物理攻擊時有 1% 機率自詠水球術 Lv.3。")
        if str(item_id) in capsule_info:
            if "item" not in capsule_art[str(item_id)]:
                description.append("台服原圖待補，目前使用暫代圖示。")
            gear = next((t for t in frontier if t["id"] == item_id), None)
            note = capsule_info[str(item_id)][0]
            if item_id in (470127,470199) or gear and (gear.get("dimension") or gear.get("upper") == "alitea") or gear and gear.get("series") in ("bio", "depth", "rune", "ring", "sky", "garnet", "asprika"):
                # Both the in-game tooltip and Wiki render each entry on a separate line.
                for line in re.split(r"(?<=。)|(?<=；)|、(?=(?:每精煉|精煉)\s*\+)|(?<=，)(?=當裝備的「)", note):
                    if line.strip():
                        description.append(line.strip())
            else:
                description.append(note)
            missing = [name for name, ids in capsule_partners.get(item_id, ())
                       if capsule_catalog_ids.isdisjoint(ids) and name not in capsule_info[str(item_id)][0]]
            if missing:
                description.append("尚未收錄搭配物，對應套裝效果暫無法啟用。" + "、".join(missing))
            if gear and gear.get("upper") == "alitea":
                description.insert(0, "限 Alitea 裝備。")
            if gear and (gear.get("series") or gear.get("dimension") or gear.get("upper") == "alitea"):
                description.extend(f"{grade} 階 · {line}" for grade,line in zip("DCBA",gear["grades"]))
            if gear and gear.get("series")=="black":
                description.append("深層・黑炎王座 · 每隻 MVP 掉落此裝備的機率為 1%，不受掉寶加成影響。+0，無品質，預設不自動販售。全職業。"+("限右飾品。" if gear.get("partner") else ""))
            elif gear and gear.get("series")=="bio":
                description.append("使用 +10 以上對應侵蝕武器改造，共用邊界武器附魔。")
            elif gear and gear.get("series")=="glacier":
                description.append("異界迴廊 · "+("阿奎拉" if "subtype" in gear else "終極拉斯甘德")+"，固定 0.1% 隨機一件，不受掉寶加成影響。特殊裝備 +0。")
            elif gear and gear.get("series")=="gap":
                description.append("MVP 轉蛋 · 無品質與詞條，取得後自動上鎖。"+("暗殺秘刃 A、B 成對取得。" if int(item_id) in (510165,510166) else "暗黑匕首 A、B 成對取得。" if int(item_id) in (28789,510172) else ""))
            elif gear and gear.get("series")=="depth":
                description.append("深層深淵 · 基礎 0.5% 隨機一把次元武器。")
            else:
                description.append("特殊裝備，無稀有度與隨機詞條。自動販售預設關閉，上鎖時不會自動販售。")
        if str(item_id) in MINE_WEAPONS:
            description.extend(MINE_WEAPONS[str(item_id)]["desc"].splitlines())
        if str(item_id) in regional_notes:
            description.append(regional_notes[str(item_id)])
        if str(item_id) in MINE_SPECIAL_IDS:
            description.append("特殊裝備，無稀有度與隨機詞條。")
        elif str(item_id) not in capsule_info:
            description.append("實際能力依裝備品質、詞條及已實裝效果計算。")
        entry["description"] = description
    # Translate audited unconditional card bonuses only. Never interpret a conditional
    # statement as an unconditional bonus or advertise removed SP effects.
    card_flat = {"bStr": "力量", "bAgi": "敏捷", "bVit": "體力", "bInt": "智力",
                 "bDex": "靈巧", "bLuk": "幸運", "bMaxHP": "最大 HP", "bBaseAtk": "ATK",
                 "bMatk": "MATK", "bDef": "DEF", "bMdef": "MDEF", "bHit": "命中",
                 "bFlee": "迴避", "bFlee2": "完全迴避", "bCritical": "暴擊"}
    card_rates = {"bAspdRate": "攻擊速度（ASPD 速率）", "bMaxHPrate": "最大 HP", "bHPrecovRate": "自然 HP 回復量",
                  "bLongAtkRate": "遠距離物理傷害", "bCritAtkRate": "暴擊傷害",
                  "bSpeedRate": "移動速度", "bAtkRate": "物理攻擊力",
                  "bVariableCastrate": "變動詠唱時間"}
    elements = {"Neutral": "無", "Water": "水", "Earth": "地", "Fire": "火",
                "Wind": "風", "Poison": "毒", "Holy": "聖", "Dark": "暗",
                "Ghost": "念", "Undead": "不死"}
    races = {"Formless": "無形", "Undead": "不死", "Brute": "動物",
             "Plant": "植物", "Insect": "昆蟲", "Fish": "魚貝", "Demon": "惡魔",
             "DemiHuman": "人形", "Angel": "天使", "Dragon": "龍"}
    # Only describe unconditional gear scripts accepted by the runtime parsers.
    gear_flat = {k: v for k, v in card_flat.items()}
    gear_rates = {"bLongAtkRate": "遠距離物理傷害", "bCritAtkRate": "暴擊傷害",
                  "bDefRate": "硬 DEF", "bDef2Rate": "軟 DEF",
                  "bMdefRate": "硬 MDEF", "bMdef2Rate": "軟 MDEF",
                  "bShortAtkRate": "近距離物理傷害", "bAtkRate": "物理攻擊力",
                  "bMatkRate": "魔法攻擊力"}
    gear_grants = {"MG_COLDBOLT": "冰箭術", "MG_FIREBOLT": "火箭術",
                   "SM_BASH": "狂擊", "AL_HEAL": "治癒術"}
    for row in gear_rows.values():
        entry = asset_catalog.get("items", {}).get(str(row.get("Id")))
        script = row.get("Script", "")
        if not isinstance(entry, dict) or not script:
            continue
        commands = [part.strip() for part in script.split(";") if part.strip()]
        if re.search(r"[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b", script):
            if row["Id"] not in (1189, 1371, 1648):
                entry["description"].append("原版另有條件式效果，依目前實裝功能計算。")
            continue
        if any(not re.fullmatch(r'(?:bonus[2-5]?\s+b\w+(?:\s*,[^;{}]+)?|skill\s+"[A-Z0-9_]+"\s*,\s*\d+|\.@r\s*=\s*getrefine\(\))', cmd) for cmd in commands):
            continue
        extra = []
        for cmd in commands:
            m = re.fullmatch(r"bonus\s+(b\w+)\s*,\s*(-?\d+)", cmd)
            if m:
                key, raw = m.groups()
                n = int(raw)
                if key in gear_flat:
                    extra.append(f"{gear_flat[key]} {n:+d}")
                elif key in gear_rates:
                    extra.append(f"{gear_rates[key]} {n:+d}%")
                elif key in ("bLongAtkDef", "bShortAtkDef"):
                    extra.append(f"受到{'遠' if key == 'bLongAtkDef' else '近'}距離物理傷害 {-n:+d}%")
                continue
            m = re.fullmatch(r"bonus\s+b(Atk|Def)Ele\s*,\s*Ele_(\w+)", cmd)
            if m and m[2] in elements:
                extra.append(f"{'武器攻擊' if m[1] == 'Atk' else '防禦'}屬性：{elements[m[2]]}" + (" Lv.1" if m[1] == "Def" else ""))
                continue
            m = re.fullmatch(r"bonus2\s+(bAddRace|bSubRace|bAddEle|bSubEle|bAddSize|bSubSize|bMagicAddRace|bMagicAddEle|bMagicAddSize)\s*,\s*(RC|Ele|Size)_(\w+)\s*,\s*(-?\d+)", cmd)
            if m:
                key, domain, target, raw = m.groups()
                labels = {"RC": races, "Ele": elements, "Size": {"Small": "小型", "Medium": "中型", "Large": "大型"}}[domain]
                if target in labels:
                    label = labels[target] + {"RC": "種族", "Ele": "屬性", "Size": ""}[domain]
                    n = int(raw)
                    extra.append(f"受到{label}傷害 {-n:+d}%" if key.startswith("bSub") else f"對{label}的{'魔法' if key.startswith('bMagic') else '物理'}傷害 {n:+d}%")
                continue
            m = re.fullmatch(r' skill\s+"([A-Z0-9_]+)"\s*,\s*(\d+)'.strip(), cmd)
            if m and m[1] in gear_grants:
                extra.append(f"原版授予{gear_grants[m[1]]} Lv.{m[2]}；依技能支援及裝備條件生效。")
        entry["description"].extend(extra)
    for row in equipment.values():
        if row["Type"] != "Card":
            continue
        entry = asset_catalog.get("cards", {}).get(str(row["Id"]))
        if not isinstance(entry, dict):
            continue
        script = row.get("Script", "")
        description = []
        unresolved = False
        for command in (part.strip() for part in script.split(";")):
            if not command:
                continue
            if re.search(r"\b(?:if|else|for|while|switch)\b|[{}]", command):
                unresolved = True
                break
            if re.fullmatch(r"bonus\s+b(?:MaxSP|MaxSPrate|SPrecovRate|UseSPrate)\s*,\s*-?\d+", command):
                continue
            match = re.fullmatch(r"bonus\s+(b\w+)\s*,\s*(-?\d+)", command)
            if match:
                key, value = match.group(1), int(match.group(2))
                if key in card_flat:
                    description.append(f"{card_flat[key]} {value:+d}")
                    continue
                if key in card_rates:
                    description.append(f"{card_rates[key]} {value:+d}%")
                    continue
                if key == "bLongAtkDef":
                    description.append(f"受到遠距離物理傷害 {-value:+d}%")
                    continue
                if key == "bAllStats":
                    description.append(f"六維能力各 {value:+d}")
                    continue
            match = re.fullmatch(r"bonus\s+bDefEle\s*,\s*Ele_(\w+)", command)
            if match and match.group(1) in elements:
                description.append(f"防禦屬性變為{elements[match.group(1)]}屬性 Lv.1")
                continue
            match = re.fullmatch(r"bonus2\s+(bAddEle|bSubEle|bAddRace|bSubRace|bMagicAddRace|bMagicAddEle)\s*,\s*(Ele|RC)_(\w+)\s*,\s*(-?\d+)", command)
            if match:
                key, domain, target, value = match.groups()
                labels = elements if domain == "Ele" else races
                if target in labels:
                    label = labels[target] + ("屬性" if domain == "Ele" else "種族")
                    if key.startswith("bMagic"):
                        description.append(f"對{label}魔法傷害 {int(value):+d}%")
                        continue
                    description.append(f"對{label}物理傷害 {int(value):+d}%" if key.startswith("bAdd") else f"受到{label}傷害 {-int(value):+d}%")
                    continue
            match = re.fullmatch(r"bonus2\s+(bAddEff|bResEff)\s*,\s*Eff_(\w+)\s*,\s*(-?\d+)", command)
            if match:
                key, target, value = match.groups()
                statuses = {"Stun": "暈眩", "Blind": "黑暗", "Sleep": "睡眠", "Poison": "中毒",
                            "Silence": "沉默", "Freeze": "冰凍", "Curse": "詛咒", "Stone": "石化"}
                if target in statuses:
                    label = statuses[target]
                    rate = int(value) / 100
                    description.append(f"攻擊命中時，基礎 {rate:g}% 機率使敵人陷入{label}。" if key == "bAddEff" else f"{label}抗性 {rate:+g}%")
                    continue
            match = re.fullmatch(r"bonus2\s+bAddRace2\s*,\s*RC2_(Goblin|Orc)\s*,\s*(-?\d+)", command)
            if match:
                label = {"Goblin": "哥布靈", "Orc": "獸人"}[match.group(1)]
                description.append(f"對{label}系列怪物的物理傷害 {int(match.group(2)):+d}%")
                continue
            critical_race = re.fullmatch(r"bonus2\s+bCriticalAddRace\s*,\s*RC_(\w+)\s*,\s*(-?\d+)", command)
            if critical_race and critical_race[1] in races:
                description.append(f"攻擊{races[critical_race[1]]}種族時，暴擊 {int(critical_race[2]):+d}")
                continue
            # Solo expeditions have no player targets, armor break or cast interruption.
            if re.fullmatch(r"bonus2\s+b(?:Add|Sub)Race\s*,\s*RC_Player_\w+\s*,\s*-?\d+", command):
                continue
            if command in {"bonus bUnbreakableArmor", "bonus bNoCastCancel"}:
                continue
            exp = re.fullmatch(r"bonus2\s+bExpAddRace\s*,\s*RC_(\w+)\s*,\s*(-?\d+)", command)
            if exp and exp[1] in races:
                description.append(f"擊倒{races[exp[1]]}種族怪物時，基本與職業經驗值 {int(exp[2]):+d}%")
                continue
            skill = re.fullmatch(r'bonus2\s+bSkillAtk\s*,\s*"(AC_DOUBLE|AC_SHOWER)"\s*,\s*(-?\d+)', command)
            if skill:
                label = {"AC_DOUBLE": "二連矢", "AC_SHOWER": "箭雨"}[skill[1]]
                description.append(f"{label}傷害 {int(skill[2]):+d}%")
                continue
            if re.fullmatch(r"bonus2\s+bAddRace2\s*,\s*RC2_Kobold\s*,\s*30", command):
                description.append("對犬妖系列怪物的物理傷害 +30%。")
                continue
            if command == "bonus bNoSizeFix":
                description.append("無視武器體型修正")
                continue
            unresolved = True
        if unresolved:
            description.append("其他效果依目前已實裝的戰鬥規則生效。")
        if not description:
            description.append("目前無可顯示的適用效果（不使用 SP 系統）。")
        entry["description"] = description
    # Audited refinement and conditional bonuses supported by the runtime.
    gear_special = {
        1285: ["拳刃修練 Lv.10 時，命中 +10、黑暗瞬間傷害 +20%。"],
        1377: ["受到中型魔物傷害減少 10%，每精煉 1 級再減少 1%、攻速修正 +1%。"],
        1918: ["樂器攻擊傷害 +10%。"],
        **{id: ["基本等級 70 級起每 10 級 ATK +5，另增加精煉值的平方，最高 +225。"] for id in (1443,1498,1839,1939,1995,13127,13454,16040,18130,28007,28106)},
        1131: ["普通攻擊命中時有 10% 機率自動詠唱冰箭術 Lv.3。",
               "攻擊命中時，基礎 5% 機率使敵人冰凍，基礎 1% 機率使自己冰凍。"],
        1133: ["普通攻擊命中時有 10% 機率自動詠唱火箭術 Lv.3。"],
        1256: ["攻擊命中時，基礎 5% 機率使敵人冰凍。"],
        1258: ["攻擊命中時，基礎 5% 機率使敵人沉默。"],
        1477: ["近距離物理攻擊擊殺敵人時，回復 50 HP。", "攻擊命中時，基礎 10% 機率使自己混亂。"],
        1558: ["對妖道的物理傷害 +150%。"],
        1648: ["智力 +2，靈巧 +1。", "習得龍知識 Lv.5 時，額外獲得智力 +3。"],
        13046: ["背刺傷害 +15%。", "背刺造成傷害時，有 10% 機率使敵人出血。"],
        1189: ["力量達 95 時，ATK +20。"],
        1363: ["移動速度 +25%。"],
        15012: ["固定詠唱時間 -3%，治癒術回復量 +5%。"],
        **{id: ["基本等級 70 級起每 10 級 MATK +5，另增加精煉值的平方，最高 +225。"] for id in (1680,2025)},
        28705: ["基本等級從 70 級起，每提升 10 級，ATK +5。",
                "精煉 +15 以內，ATK 增加精煉值的平方，MATK 增加該值的一半（無條件捨去）。",
                "精煉 +16 以上，精煉額外加成固定為 ATK +225、MATK +225。"],
        1387: ["力量達 95 時，命中 +10。"],
        1371: ["攻速修正 -40%。", "力量達 95 時，ATK +340，命中時基礎 30% 機率使目標暈眩。"],
        1484: ["每精煉 2 級，DEF +1。"],
        1690: ["每精煉 3 級，MATK +10。"],
        1694: ["每精煉 3 級，靈巧 +2。"],
    }
    for item_id in (13327,21015,28604):
        gear_special[item_id] = gear_special[28705]
    for item_id, lines in gear_special.items():
        entry = asset_catalog.get("items", {}).get(str(item_id))
        if isinstance(entry, dict):
            entry["description"].extend(lines)
    # Survivor card descriptions follow implemented custom rules, not Coffee's original text.
    # Keep original Coffee images and do not create entries for missing assets.
    card_descriptions = {
        "4126": ("米洛斯卡片", ["對大型魔物物理傷害 +15%", "ATK +5"]),
        "4144": ("俄塞里斯卡片", ["當局受到致死傷害時自動復活一次，HP 恢復至 100%。", "多張不增加復活次數；與既有復活額度共用。", "插槽：飾品"]),
        "4128": ("黃金蟲卡片", ["免疫魔法傷害。", "本遊戲不使用 SP 消耗。", "插槽：盾牌"]),
        "4123": ("虎王卡片", ["最大 HP -25%。", "霸體效果暫不實裝。", "插槽：鞋子"]),
        "4054": ("天使波利卡片", ["防禦屬性變為聖屬性 Lv.1。", "插槽：鎧甲"]),
        "4047": ("幽靈波利卡片", ["防禦屬性變為念屬性 Lv.1。", "自然 HP 回復量 -25%。", "搭配混沌幽靈波利卡片時，ATK +10%。", "插槽：鎧甲"]),
        "4174": ("惡魔波利卡片", ["受到無屬性傷害 -50%。", "受到其他九種屬性傷害 +50%。", "插槽：披肩"]),
    }
    # Divine Pride twRO item pages 4135, 4236, 4248; descriptions reflect implemented Survivor effects.
    card_descriptions.update({
        "4135": ("獸人酋長卡片", ["受到近距離普通物理攻擊時，反射該次傷害的 30%。", "插槽：鎧甲"]),
        "4236": ("古埃及王卡片", ["六維能力各 +1。", "受到物理傷害時，有 3% 機率自動施放霸邪之陣 Lv.10；智力達 99 時提高至 10%。", "插槽：鞋子"]),
        "4248": ("狂暴木乃伊卡片", ["受到物理傷害時，有 3% 機率觸發天使之光 Lv.5。", "原版木乃伊卡片套裝效果未實裝。", "插槽：盾牌"]),
    })
    # Divine Pride twRO item descriptions, adapted to audited Survivor runtime behavior.
    card_descriptions.update({
        "4159": ("九尾狐卡片", ["敏捷 +2。","披肩精煉 +9 以上時，迴避額外 +20。"]),
        "4205": ("邪惡箱卡片", ["擊倒怪物時，0.1% 機率額外取得神秘箱子的售價（直接換算為 Zeny）。","插槽：飾品"]),
        "4240": ("捲甲蟲卡片", ["盾牌精煉 +5 以下時，DEF +2、MDEF +3。","插槽：盾牌"]),
        "4283": ("將軍魔碑卡片", ["普通攻擊命中時，0.2% 機率取得氣球體；服事系職業為 2%。","最多保留 5 顆氣球體。","插槽：飾品"]),
        "4296": ("藍鼠卡片", ["擊倒怪物時，3% 機率額外取得 1～500 Zeny。","插槽：頭具"]),
        "4303": ("巨大白幽靈卡片", ["迴避 +10。","力量達 80：ATK +20。","體力達 80：最大 HP +3%。","幸運達 80：暴擊 +3。","插槽：披肩"]),
        "4522": ("深海電鰻卡片", ["近距離物理攻擊命中時，5% 機率使非免疫目標冷凍（結晶化）。","基礎持續 3 秒，受目標體力縮短。","插槽：武器"]),
    })
    # Runtime-specific descriptions; preserve the TWRO catalog name by ID.
    for card_id, description in {
        "4040": ["原版效果為使用瞬間移動 Lv.1；本遊戲已移除此技能。"],
        "4212": ["普攻命中後，若目標仍存活，有 2% 機率自動施放狂擊 Lv.1。",
                 "狂擊額外擊退 5 格。", "受到殭屍（Munak）的物理傷害 +100%。"],
        "4524": ["力量 +2。", "劍士系裝備時，頭具每精煉 3 級，額外獲得力量 +1。"],
        "4196": ["擊倒怪物時，20% 機率額外取得傑勒比結晶售價，0.1% 機率額外取得大傑勒比結晶售價，直接換算為 Zeny。"],
        "4290": ["MDEF +3。","受到魔法傷害時，有 5% 機率反射該次傷害。"],
    }.items():
        card = asset_catalog.get("cards", {}).get(card_id)
        if card is not None:
            card["description"] = description
    # Equipment grants are merged by the runtime skill configuration.
    grant_details = {
        "AL_CURE": "可施法時自動解除自身黑暗與混亂，不補 HP、不解毒。",
        "TF_DETOXIFY": "可施法時自動解除自身中毒。",
        "MC_DISCOUNT": "向 NPC 購買時享 15% 折扣，與已學技能取較高等級。",
        "TF_DOUBLE": "短劍普攻有 7% 機率連擊。拳刃副手傷害為主手的 3%。",
        "TF_POISON": "可加入進場攻擊技能。",
        "SM_MAGNUM": "可加入進場攻擊技能。",
        "MG_SIGHT": "自動施放，揭露附近隱匿的敵人。",
    }
    grant_names = {"TF_DETOXIFY": "解毒", "MC_DISCOUNT": "低價購買",
                   "TF_HIDING": "隱匿", "TF_POISON": "施毒", "SM_MAGNUM": "怒爆",
                   "AL_CURE": "治療術", "MG_SIGHT": "火狩", "TF_DOUBLE": "二刀連擊",
                   "RG_RAID": "潛擊"}
    for row in equipment.values():
        if row["Type"] != "Card":
            continue
        card_id = str(row["Id"])
        entry = asset_catalog.get("cards", {}).get(card_id)
        if not isinstance(entry, dict) or card_id in card_descriptions:
            continue
        grants = re.findall(r'\bskill\s+"([A-Z0-9_]+)"\s*,\s*(\d+)\s*;', row.get("Script", ""))
        lines = [f"裝備時獲得{grant_names[key]} Lv.{rank}。{grant_details[key]}"
                 for key, rank in grants if key in grant_details]
        if lines:
            entry["description"] = [line for line in entry.get("description", [])
                                    if line != "其他效果依目前已實裝的戰鬥規則生效。"] + lines
    card_descriptions.update({
        "4170": ("鏡妖卡片", ["受到近距離普攻傷害時，6% 機率使攻擊者停止行動 3 秒。"]),
        "4224": ("灰森靈卡片", ["擊殺動物種族時，1% 機率掉落暴風箱子，折為 Zeny。"]),
        "4265": ("豹皮怪卡片", ["擊殺天使種族時，1% 機率掉落陽光箱子，折為 Zeny。"]),
        "4262": ("惡雲仙人卡片", ["擊殺植物種族時，1% 機率掉落憂鬱箱子，折為 Zeny。"]),
        "4232": ("人蔘精卡片", ["擊殺植物種族時，額外掉落紅色藥草 3%、黃色藥草 2%、白色藥草 1%，折為 Zeny。本作不使用藥草回血。"]),
        "4282": ("天狗卡片", ["擊殺魔物時，額外抽取一件恢復道具，折為 Zeny。"]),
        "4373": ("小青卡片", ["幸運 -5，每精煉 1 級幸運 +1、暴擊 +1，暴擊最多 +10。"]),
        "4375": ("獸人嬰兒卡片", ["無屬性抗性 +10%、迴避 +10。精煉 +9 起提升為 +15%、+15。"]),
        "4208": ("米雅畢卡片", ["冰凍術傷害 +5%。本作不使用 SP。"]),
        "4237": ("鴞裊首領卡片", ["物理普攻命中時，0.3% 機率自動施放神威祈福 Lv.3。"]),
        "4238": ("鴞裊男爵卡片", ["物理普攻命中時，3% 機率自動施放天使之怒 Lv.1。"]),
        "4268": ("邪惡使者卡片", ["物理普攻命中時，5% 機率自動施放音速投擲 Lv.1。"]),
        "4341": ("金屬波利卡片", ["物理普攻命中時，5% 機率施放卸除武器 Lv.1，使敵人傷害降低 6%，持續 6 秒。"]),
        "4656": ("夢魘木乃伊卡片", ["受到普攻傷害時，3% 機率讓附近 5 格魔物停止行動 2 秒。"]),
        "4658": ("夢魘木乃伊犬卡片", ["MATK +5%，精煉 +7 起為 +8%，+9 起為 +10%。"]),
        "4007": ("大嘴鳥蛋卡片", ["對無形種族物理傷害 +20%"]),
        "4085": ("邪骸獸人卡片", ["對聖屬性物理傷害 +20%"]),
        "4147": ("巴風特卡片", ["命中 -10", "原版普攻濺射 1 格。本作使用內建擴散，不重複觸發。"]),
        "4172": ("紙妖卡片", ["暴擊傷害 +20%", "本作不使用 SP。"]),
        "4195": ("群葉貓卡片", ["受到水屬性傷害 -10%", "原版擊倒魚貝種族的水靈礦掉落未實裝。"]),
        "4210": ("邪骸浪人卡片", ["盜賊系迴避 +20", "原版自動施放脅持未實裝。"]),
        "4217": ("猴桃木卡片", ["普攻命中且目標存活時，有 2% 機率對自己施放治癒術 Lv.1。已學滿治癒術時改為 Lv.10。"]),
        "4225": ("石砲火樹卡片", ["ATK +10", "命中 +10"]),
        "4227": ("彈簧兔卡片", ["原版肉類回復量 +50% 及動物種族肉類掉落未實裝。"]),
        "4239": ("鐵蠍卡片", ["受到無形種族傷害 +20%", "擊倒無形種族怪物時，基本與職業經驗值 +10%"]),
        "4259": ("機木人卡片", ["DEF +1", "自然 HP 回復量 +30%"]),
        "4287": ("釣魚河童卡片", ["披肩精煉 +5 以下時，MDEF +8"]),
        "4330": ("墨蛇君卡片", ["智力 +3", "黑暗抗性 +100%", "詛咒抗性 +100%"]),
        "4372": ("白素貞卡片", ["治癒術回復量 +30%", "本作不使用 SP。"]),
        "4010": ("樹精卡片", ["原版最大 SP +80。本作不使用 SP。"]),
        "4100": ("鬼女卡片", ["原版最大 SP +15%、SP 回復量 +3%。本作不使用 SP。"]),
        "4061": ("卡那多斯卡片", ["DEF +1", "原版防止鎧甲損壞。本作沒有戰鬥破甲損壞機制。"]),
        "4077": ("劍魚卡片", ["變動詠唱時間 +25%", "原版可防止受傷中斷詠唱。本作一般受擊不會中斷詠唱。"]),
    })
    for card_id, note in json.loads((ROOT / "scripts/survivor-map-card-notes.json").read_text()).items():
        asset_catalog["cards"][card_id]["description"] = [note]
    for row in equipment.values():
        if row.get("bioDescription"):
            cid = str(row["Id"])
            image = f"cards/{cid}.png"
            if not (client/"assets"/image).exists():
                image = "cards/sealed-back.png"
            asset_catalog["cards"][cid] = dict(name=row["Name"], image=image, description=[row["bioDescription"]])
    for cid, info in vt_cards.items():
        asset_catalog["cards"][cid] = {**info, "image":"cards/sealed-back.png" if cid=="300933" else f"cards/{cid}.png", "vtShop":True}
    for card_id, (name, description) in card_descriptions.items():
        card = asset_catalog.get("cards", {}).get(card_id)
        if card is not None:
            card.update(name=name, description=description)
    for card_id, row in json.loads((ROOT / "scripts/survivor-card-review.json").read_text()).items():
        asset_catalog["cards"][card_id]["description"] = [row["text"]] + (["未開放：" + row["missing"]] if row.get("missing") and row["text"] != "目前無可用效果" else [])
    for row in json.loads((ROOT / "scripts/survivor-renewal-drop-items.json").read_text())["items"].values():
        card = asset_catalog["cards"].get(str(row["Id"]))
        if row["Type"] != "Card" or not card:
            continue
        for key, side in (("Right_Accessory","右"), ("Left_Accessory","左")):
            if row.get("Locations", {}).get(key) and "限"+side+"飾品" not in "".join(card["description"]):
                card["description"].append("限"+side+"飾品。")
    # Generic bonus parsing cannot describe host thresholds and triggered effects.
    for row in sealed_meta:
        if row.get("description"):
            asset_catalog["cards"][str(row["record"]["Id"])]["description"] = row["description"]
    # The 285 skills share existing artwork until dedicated icons are available.
    icons = asset_catalog["icons"]
    for key, row in json.loads((ROOT / "scripts/survivor-upper.json").read_text(encoding="utf8")).items():
        if row.get("kro") and key.lower() not in icons:
            fallback = key.removesuffix("_ATK") if key.startswith("WH_") and key.endswith("_ATK") else next(iter(row["requires"]))
            icons[key.lower()] = icons[fallback.lower()]
    # Cosmetic NPCs are absent from the combat pet database.
    for sprite in ("mer_pope_normal", "mer_pope_casual"):
        for suffix in (".json", ".png"):
            if not (assets.parent / "sprites" / (sprite + suffix)).is_file():
                raise ValueError("Missing pet appearance: " + sprite + suffix)
        asset_catalog["sprites"][sprite] = f"sprites/{sprite}.json"
    for row in json.loads((ROOT / "scripts/survivor-pets.json").read_text(encoding="utf-8")).values():
        sprite = row["sprite"]
        path = "sprites/" + sprite + ".json"
        if not (assets.parent / path).is_file():
            raise ValueError("Missing pet sprite: " + sprite)
        asset_catalog["sprites"][sprite] = path
    for sheet in sorted((assets.parent / "sprites").glob("pet_hd_*.json")):
        if not sheet.with_suffix(".png").is_file() or sheet.stem[7:] not in asset_catalog["sprites"]:
            raise ValueError("Incomplete follower sprite: " + sheet.stem)
        asset_catalog["sprites"][sheet.stem] = "sprites/" + sheet.name
    assets.write_text(json.dumps(asset_catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Keep existing bookmarks, but use the same data and validator as the character panel.
    skills = json.loads((ROOT / "scripts/survivor-job-skills.json").read_text(encoding="utf-8"))["renewal"]
    names = {}
    for job, group in job_tree.items():
        group["name"] = JOB_LABELS[job]
        for row in group["skills"]:
            names[row["key"]] = skills[row["id"]]["name"]
            key = row["key"].lower()
            icon = asset_catalog["icons"].get(key)
            if icon and (client / "assets" / icon).is_file():
                row["icon"] = "assets/" + icon
    data = json.dumps({"tree": {"jobs": job_tree}, "names": names}, ensure_ascii=False, separators=(",", ":"))
    planner = (ROOT / "scripts/survivor-planner.html").read_text(encoding="utf-8")
    (client / "talents.html").write_text(replace_once(planner, "__CATALOG__", data.replace("<", r"\u003c")), encoding="utf-8")

    manifest = client / "app-manifest.json"
    metadata = json.loads(manifest.read_text(encoding="utf-8"))
    metadata.update(name="Survivor", short_name="Survivor", lang="zh-Hant", description="在瀏覽器遊玩的單人倖存者遊戲。")
    manifest.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (client / ".nojekyll").touch()


def brand_public_client(client: Path):
    # Apply one namespace to the complete static import graph, including the
    # generated engine, translations, selectors and lazy-loaded modules.
    def rename(text):
        # Rewrite both translation keys and their values across the import graph.
        text = re.sub(r"Puntos Kafra|Kafra Points|Pontos Kafra|卡普拉點數|カプラポイント", "Zeny", text)
        text = text.replace("{n} PK", "{n} Zeny").replace("{n} KP", "{n} Zeny").replace("{kafra}", "{zeny}")
        text = text.replace("廣場上的卡普拉販售", "廣場上的礦石商人販售").replace("可賺取Zeny", "可賺取 Zeny")
        return (text.replace("Coffee 1.0", "Survivor").replace("Coffee", "Survivor")
                .replace("coffee-", "survivor-").replace("coffee", "svCore"))

    # The multiplayer account and trading terms do not describe Pages.
    # Keep the multilingual ownership and rights notices verbatim.
    legal = client / "legal.html"
    text = legal.read_text(encoding="utf-8")
    for lang, anchor, message in [
        ("zh-TW", "ownership-zh", "遊戲進度儲存在此瀏覽器。清除網站資料或更換裝置前，請確認雲端同步已完成。未同步的進度可能遺失。"),
        ("en", "ownership", "Progress is saved in this browser. Check cloud sync before clearing site data or changing devices. Unsynced progress may be lost."),
        ("es", "propiedad", "El progreso se guarda en este navegador. Comprueba la sincronización antes de borrar datos o cambiar de dispositivo."),
    ]:
        start = text.index(f'<article data-lang="{lang}">') + len(f'<article data-lang="{lang}">')
        end = text.index(f'<h2 id="{anchor}">', start)
        text = text[:start] + f'\n        <p class="lead">{message}</p>\n        ' + text[end:]
    text = re.sub(r'<meta name="description"[^>]+>', '<meta name="description" content="Survivor 存檔與權利聲明" />', text)
    legal.write_text(text, encoding="utf-8")

    build = client / "build"
    for path in [*client.glob("*.html"), client / "training.css", *build.iterdir()]:
        if path.suffix not in {".html", ".css", ".mjs", ".js"}:
            continue
        source = path.read_text(encoding="utf-8")
        branded = rename(source)
        if re.search("coffee|咖啡", branded, re.I):
            raise ValueError(f"Legacy branding in {path}")
        if branded != source:
            path.write_text(branded, encoding="utf-8")
        if rename(path.name) != path.name:
            target = path.with_name(rename(path.name))
            if target.exists():
                raise ValueError(f"Conflicting public module: {target}")
            path.rename(target)


def pack_startup(client: Path):
    """Keep all startup data together with the exact manifest that references it."""
    root = client / "assets"
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    # Pack menu icons too. Only combat textures require eager decoding.
    combat_icons = ("gem_blue", "gem_yellow", "gem_red", "meat", "card", "jewel_g", "crit_burst")
    paths = {"manifest.json", *manifest["icons"].values(), *manifest["str"].values(),
             *manifest["fxTextures"].values(), *manifest["sprites"].values()}
    paths.update(item["icon"] for item in manifest["items"].values())
    for key, path in manifest["sprites"].items():
        if key.startswith(("npc_", "chest_", "ui_")):
            sprite = json.loads((root / path).read_text(encoding="utf-8"))
            for action in sprite["actions"].values():
                if not isinstance(action.get("sounds"), dict):
                    raise ValueError(f"Missing sprite sound mapping: {path}")
            paths.add((Path(path).parent / sprite["image"]).as_posix())

    packs = []
    def flush(entries):
        payload = b"[" + b",".join(entries) + b"]"
        import gzip
        payload = gzip.compress(payload, compresslevel=9, mtime=0)
        name = "start-" + hashlib.sha256(payload).hexdigest()[:20] + ".pack"
        (root / name).write_bytes(payload)
        packs.append(name)

    entries, size = [], 0
    for path in sorted(paths):
        if "\\" in path:
            raise ValueError(f"Non-URL startup key: {path}")
        raw = (root / path).read_bytes()
        if path.endswith(".json"):
            value = json.loads(raw)
        elif path.endswith((".png",".webp",".svg")):
            image_type = {".png":"png",".webp":"webp",".svg":"svg+xml"}[Path(path).suffix]
            value = "data:image/"+image_type+";base64," + base64.b64encode(raw).decode("ascii")
        else:
            raise ValueError(f"Unknown startup format {path}")
        entry = json.dumps([path, value], ensure_ascii=False, separators=(",", ":")).encode()
        if entries and size + len(entry) > 3 * 1024 * 1024:
            flush(entries)
            entries, size = [], 0
        entries.append(entry)
        size += len(entry) + 1
    if entries:
        flush(entries)
    shared = client / "build" / "soul_linker-JI7_ZzFw.js"
    loader = (ROOT / "scripts/survivor-startup.inc").read_text(encoding="utf-8")
    loader = loader.replace("__SURVIVOR_PACKS__", json.dumps(packs)).replace("__COMBAT_ICONS__", json.dumps(combat_icons))
    source = replace_section(shared.read_text(encoding="utf-8"), "async load(e){const a=typeof px", "loadMap(e){let a=", "\n"+loader)
    # Reuse authenticated startup bytes for inventory thumbnails as well.
    source = replace_once(source, "function KY(t){",
        "function KY(t){const url=survivorItemUrl(t);return Ma.itemThumbs?.get(url)??url}function survivorItemUrl(t){")
    # Bound real requests so a stalled download releases its texture queue slot.
    source = replace_once(source, "const response = await fetch(url);",
                          "const response = await fetch(url,typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(30000)}:{});")
    source = replace_once(source, "const a=await Vo.get().fetch(t);",
                          "const a=await Vo.get().fetch(t,typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(30000)}:{});")
    source = replace_once(source, "o.src=t,o.complete?r(o):(o.onload=()=>{r(o)},o.onerror=i)",
                          'o.src=t;if(o.complete&&o.naturalWidth)return r(o);const timer=setTimeout(()=>{o.src="";i(Error("Image timeout"))},30000);o.onload=()=>{clearTimeout(timer);r(o)};o.onerror=e=>{clearTimeout(timer);i(e)}')
    # All deferred frames share this immutable 1x1 placeholder. A resize
    # subscription per frame makes each swap scan the entire game's listeners.
    # Keep normal TextureSource behavior for the actual sheets and other events.
    source = replace_once(source, 'Uv=new Ds({width:1,height:1,label:"sheet-pending"})',
        'Uv=new class extends Ds{on(event,fn,context){if(event==="resize"&&context instanceof Ra)return this;return super.on(event,fn,context)}}({width:1,height:1,label:"sheet-pending"})')
    audio = (ROOT / "scripts/survivor-map-audio.inc").read_text(encoding="utf-8")
    source = replace_once(source, 'const a=[...Ma.sounds.keys()],o=()=>{const s=a.shift();return s===void 0?Promise.resolve():this.loadBuffer(s).then(o)};o(),o()', 'this.warmScene()')
    source = replace_once(source, 'loadBuffer(e){const a=this.loading.get(e);', audio+'loadBuffer(e){const a=this.loading.get(e);')
    source = replace_once(source, "fetch(o).then(r=>r.arrayBuffer()).then(r=>s.decodeAudioData(r))",
        'fetch(o).then(r=>o.endsWith(".wav.pack")?new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer():r.arrayBuffer()).then(r=>s.decodeAudioData(r))')
    plaza = root / "maps/prontera_plaza"
    payload = bytearray()
    index = {}
    for file in sorted(plaza.rglob("*")):
        if file.suffix not in {".json", ".png", ".jpg", ".bin"} or file.name == "minimap.png":
            continue
        offset = len(payload)
        payload.extend(file.read_bytes())
        index[file.relative_to(plaza).as_posix()] = [offset, len(payload)]
    pack = "plaza-" + hashlib.sha256(payload).hexdigest()[:20] + ".bin"
    (root / pack).write_bytes(payload)
    method = (ROOT / "scripts/survivor-town-pack.inc").read_text(encoding="utf-8")
    method = method.replace("__PLAZA_FILE__", pack).replace("__PLAZA_SIZE__", str(len(payload))).replace("__PLAZA_INDEX__", json.dumps(index))
    # Keep the town pack intact. Legacy map binary payloads use the same
    # gzip decoding API as the newer terrain loader, with distinct cache URLs.
    import gzip
    saved = 0
    for path in (root / "maps").glob("*/*.bin"):
        if path.parent == plaza:
            continue
        raw = path.read_bytes()
        packed = gzip.compress(raw, compresslevel=9, mtime=0)
        if gzip.decompress(packed) != raw:
            raise ValueError(f"Map binary mismatch: {path}")
        path.with_suffix(".bin.pack").write_bytes(packed)
        path.unlink()
        saved += len(raw) - len(packed)
    print("MAP_BYTES_SAVED", saved, flush=True)
    source = replace_once(source, 'l.filter(m=>!!m).map(m=>n+m)}async warmMap',
        'l.filter(m=>!!m).map(m=>e==="prontera_plaza"?n+m:this.mapFileURL(n+m))}'
        'mapFileURL(url){return url.endsWith(".bin")?url+".pack":url}'
        'async readMapFile(url){const target=this.mapFileURL(url),res=await fetch(target);'
        'if(!res.ok)throw Error("Missing map file "+target);'
        'return target===url?res:new Response(res.body.pipeThrough(new DecompressionStream("gzip")))}'
        'async warmMap')
    source = replace_once(source,'a.catch(()=>this.mapLoads.delete(e))','a.catch(()=>{if(this.mapLoads.get(e)===a)this.mapLoads.delete(e)})')
    start = source.index("async fetchMap(e){var o;")
    end = source.index("sheet(e){const a=this.sheets.get(e)", start)
    body = source[start:end].replace("fetch(", "read(").replace("si(", "texture(")
    body = replace_once(body, "var o;", 'var o;const {read,texture}=e==="prontera_plaza"?await this.survivorPlaza():{read:url=>this.readMapFile(url),texture:si};')
    source = source[:start] + method + body + source[end:]
    decoder = (ROOT / "scripts/survivor-mesh.mjs").read_text(encoding="utf-8")
    terrain = decoder.replace("export function unpackTerrain", "function unpackTerrain") + (ROOT / "scripts/survivor-terrain.inc").read_text()
    source = replace_once(source, 'async fetchMap(e){var o;', 'async fetchMap(e){if(e.startsWith("terrain/")){' + terrain + '}var o;')
    shared.write_text(source, encoding="utf-8")
    main = client / "build/main-B5fPZH1M.js"
    entry = main.read_text(encoding="utf-8")
    # Finish asset loading before opening the run (which can consume incense).
    start = entry.index('W||prepareExpeditionAssets(re,Hf,')
    end = entry.index('ve("loading"),Gt.hide(),Ht=a',start)
    assert entry[start-1]==","
    preload = entry[start:end]
    entry = entry[:start-1] + ";" + entry[end:]
    preload = replace_once(preload,',[M]=await Promise.all([Ta(Cn(a),a.look,Qs(a)),re.loadMap(survivorExpedition?.sourceId?"terrain/"+survivorExpedition.sourceId:m.map),re.loadSheets(',
        ',stageMap=survivorExpedition?.sourceId?"terrain/"+survivorExpedition.sourceId:m.map,sceneSheets=survivorMapSheets(s,survivorExpedition),stageAssets=await survivorStageAssets(a.id,Th(s),stageMap,[()=>Ta(Cn(a),a.look,Qs(a)),()=>re.loadMap(stageMap),()=>survivorLoadBattleSheets(re,sceneSheets,')
    preload = replace_once(preload,',survivorPreloadCombatEffects(survivorCombatLoadout)]);',
        ',()=>survivorPreloadCombatEffects(survivorCombatLoadout)]);if(!stageAssets)return;const [M]=stageAssets;')
    entry = replace_once(entry,'const g=n?Xf:null;Xf=null;',preload+'const g=n?Xf:null;Xf=null;')
    # Give the actual expedition's sprites priority over the regional fallback set.
    entry = replace_once(entry, '[...x,...k,...survivorMapSheets(s,survivorExpedition),', '[...sceneSheets,...x,...k,')
    entry = replace_once(entry, 'if(new URLSearchParams(location.search),W.world3d.loading){const T=W;gt("loading"),T.world3d.whenReady().then(()=>W===T&&ve("loading"))}',
        'H.holdSceneAudio?.();if(survivorNormalRun(W)&&!i&&!n&&!h){await survivorOpenMap(W)}else if(W.world3d.loading){const T=W;gt("loading"),T.world3d.whenReady().then(()=>{if(W===T){H.holdSceneAudio?.();ve("loading")}})}')
    entry = replace_once(entry, 'if(document.hidden&&survivorNormalRun(W))return;', 'if(W.world3d?.survivorOpening||document.hidden&&survivorNormalRun(W))return;')
    # Reuse the stage list when only the selected destination changes.
    entry = replace_once(entry, 'x=Tt(info.face);return`<button class="stg-card', 'x=survivorMapFace(info.face);return`<button class="stg-card')
    entry = replace_once(entry, '<span class="stg-face">${x?`<img src="${x}" alt="">`:"?"}</span>', '<span class="stg-face">${x}</span>')
    entry = replace_once(entry, 'survivorRememberExpedition(a.id,{stage:We[o].id}),u()', 'survivorRememberExpedition(a.id,{stage:We[o].id}),va("stg-list").querySelector(".sel")?.classList.remove("sel"),p.classList.add("sel"),ve("skill-tip"),c()')
    entry = (ROOT / "scripts/survivor-stage.inc").read_text(encoding="utf-8") + "\n" + entry
    guard = (ROOT / "scripts/survivor-town.inc").read_text(encoding="utf-8")
    entry = replace_once(entry, "async function os(a){", guard + "async function survivorEnterTown(a,attempt){")
    entry = replace_once(entry, '!ce&&await PR(a))return;', '!ce&&await PR(a)||attempt!==survivorTownAttempt)return;')
    entry = replace_once(entry, 'const s=Zn(e),[n,o]=await Promise.all([re.loadMap(Hf),Ta(Cn(e),e.look,Qs(e)),re.loadSheets(s?[Wo(oo(s))]:[])]);',
        'const cityName=attempt.custom?customCity.name:"天津";t.textContent="正在載入"+cityName+"…";'
        'const s=Zn(e),pending=new Set(["地圖","角色","寵物"]),track=(key,p)=>p.then(value=>{pending.delete(key);if(attempt===survivorTownAttempt&&pending.size)t.textContent="正在載入"+cityName+"："+[...pending].join("、");return value},err=>{attempt.phase=key;throw err});'
        'const [n,o]=await Promise.all([track("地圖",attempt.custom?re.loadMap(customCity.map):re.loadMap(Hf)),track("角色",Ta(Cn(e),e.look,Qs(e))),track("寵物",re.loadSheets(s?[Wo(oo(s))]:[]))]);'
        'if(attempt!==survivorTownAttempt)return;attempt.phase="主城場景";t.textContent="正在準備"+cityName+"場景…";')
    entry = replace_once(entry, 'const i=ce=new mU(n,Oc(e),o,e.name,Es);', 'const i=attempt.city=ce=new mU(n,Oc(e),o,e.name,Es);')
    entry = replace_once(entry, 'const r=ce.world3d.whenReady();if(r.then(()=>ce===i&&ve("loading")),e.dev||r.then(()=>ce===i&&localJoinCity(i,e)),',
        'await i.world3d.whenReady();if(attempt!==survivorTownAttempt||ce!==i)return;if(attempt.custom)return customInstallCity(i,a,attempt.owner);await (e.dev||localJoinCity(i,e));if(attempt!==survivorTownAttempt||ce!==i)return;if(')
    entry = replace_once(entry, 'document.getElementById("lobby-switch").onclick=()=>{Ws(),jc()}}async function tc(a)',
        'document.getElementById("lobby-switch").onclick=()=>{Ws(),jc()};ve("loading")}async function tc(a)')
    main.write_text(entry, encoding="utf-8")
    print("Startup assets", len(paths), "packs", len(packs))


def version_browser_modules(client: Path):
    # Pages may cache each module separately. Give the entire import graph
    # one new URL prefix, retaining build/ for cached HTML and native tests.
    build = client / "build"
    digest = hashlib.sha256(b"split-static-tables-v1")
    for path in sorted(build.rglob("*")):
        if path.is_file():
            digest.update(path.relative_to(build).as_posix().encode() + b"\0")
            digest.update(hashlib.sha256(path.read_bytes()).digest())
    directory = "build-" + digest.hexdigest()[:16]
    entry = client / "index.html"
    html = entry.read_text(encoding="utf-8")
    if 'src="./build/main-B5fPZH1M.js"' not in html:
        raise ValueError("Unexpected Survivor module entry")
    shutil.copytree(build, client / directory)
    # Keep the browser entry and its data dependency below small disk-cache
    # limits. Leave build/ intact for the combat harness and legacy HTML.
    main = client / directory / "main-B5fPZH1M.js"
    code = main.read_text(encoding="utf-8")
    tables = []
    names = ("survivorMvpRows", "survivorMonsterCatalog", "survivorOriginalEquipment",
             "survivorMobRules", "survivorOriginalCards", "survivorRegionCandidates",
             "survivorOriginalDropItems", "survivorNpcPrices", "survivorHpGrowth")
    for name in names:
        row = re.search(r"^const " + name + r" *=(.+);$", code, re.MULTILINE)
        if not row:
            raise ValueError("Missing static table: " + name)
        json.loads(row.group(1))
        tables.append("export " + row.group())
        code = code[:row.start()] + code[row.end():]
    (main.parent / "startup-data.mjs").write_text("\n".join(tables), encoding="utf-8")
    main.write_text('import {' + ','.join(names) + '} from "./startup-data.mjs";\n' + code, encoding="utf-8")
    html = html.replace("</head>", '<link rel="modulepreload" crossorigin href="./build/startup-data.mjs"></head>', 1)
    # Fetch the packs while JS is downloading instead of after module evaluation.
    packs = sorted((client / "assets").glob("start-*.pack"))
    preload = "".join(f'<link rel="preload" as="fetch" crossorigin fetchpriority="low" href="./assets/{pack.name}">' for pack in packs)
    html = html.replace("</head>", preload + "</head>", 1)
    html = html.replace("<span>Cargando…</span>", "<span>正在載入遊戲程式…</span>")
    entry.write_text(html.replace("./build/", f"./{directory}/"), encoding="utf-8")
    planner = client / "talents.html"
    planner.write_text(planner.read_text(encoding="utf-8").replace("./build/", f"./{directory}/"), encoding="utf-8")


def install_solo_pets(source):
    scripts = ROOT / "scripts"
    book = (scripts / "survivor-pets.json").read_text(encoding="utf-8")
    runtime = (scripts / "survivor-pets.mjs").read_text(encoding="utf-8")
    runtime = replace_once(runtime, 'import petBook from "./survivor-pets.json" with {type:"json"};', 'const petBook=' + book + ';')
    runtime = runtime.replace("export function ", "function ").replace("export const ", "const ")
    # Install before the native roster's first read. Keep old IDs and save records.
    source = replace_once(source, "function Ln(){", runtime + "\nfunction Ln(){")
    source = replace_section(source, "function Ln(){", "function ww(a)", """
function Ln(){
  let old;
  try{old=JSON.parse(ds.getItem(xa(bw))||"null")?.pets}catch{}
  return {pets:petRoster(old,Pt())};
}
""")
    source = replace_section(source, "function mg(a,e=Ln())", "function Aa(a)", """
function mg(a,e=Ln()){return Object.hasOwn(petBook,a)||$n[a]?e.pets[a]:undefined}
function vu(a){return Object.hasOwn(petBook,a)?[petText(a,910)]:[]}
function z_(id,seconds){
  const state=Ln(),pet=state.pets[id];
  if(!pet||!Number.isFinite(seconds)||seconds<=0)return;
  pet.intimacy=Math.min(fb,pet.intimacy+Math.floor(seconds/O_));
  ww(state);
}
""")
    source = replace_once(source, "function Aa(a){", "function Aa(a){if(Object.hasOwn(petBook,a))return petBook[a].name;")
    source = replace_section(source, "function Zn(a){", "const z5=new Set", "function Zn(a){return a.pet&&mg(a.pet)?a.pet:null}")
    source = replace_section(source, "function oo(a,e=Ln())", "function Wo(a)", "function oo(a){const skin=a&&survivorPetLook();return skin?'skin:'+skin:a}")
    source = replace_once(source, "function Wo(a){", "function Wo(a){if(a.startsWith('skin:'))return survivorPetSource(a.slice(5));if(Object.hasOwn(petBook,a))return petBook[a].sprite;")
    source = replace_once(source, "this.sprite.scale.set(((l=$n[n])==null?void 0:l.scale)??.9)", "e.startsWith('skin:')?survivorFitPetSkin(this.sprite,e):this.sprite.scale.set(((l=$n[n])==null?void 0:l.scale)??.9)")
    source = replace_once(source, "function fg(a){", "function fg(a){if(a.startsWith('skin:'))return re.sheetInfo(a.slice(5))?a:null;if(Object.hasOwn(petBook,a))return a;")
    source = replace_once(source,"new JH(this,this.pet,oo(n.pet))","new JH(this,this.pet,n.pet)")
    source = replace_section(source, "function U5(a,e){", "const sI=xw/2", "function U5(){return 0}")
    source = replace_once(source, "const m=Zn(a);if(m)for(const v of F5(m))o.push(x=>v.apply(x,1));", "const m=Zn(a);")
    source = replace_section(source, "const h=$n[e.def.id]", 'const f=!!e.def.boss', "")
    source = replace_section(source, 'De=rt("pets",', ';let he="head_top"', 'De=rt("pets",()=>petPanel(t,n,()=>{De();zh()}))')
    source = replace_section(source, 'ce.addNpc("petkeeper",', 'ce.addNpc("stylist",', '')
    source = replace_section(source, 'function f9(a){let e="acc"', 'const ss=a=>document.getElementById(a)', '')
    source = replace_once(source, 've("petkeeper"),', '')
    return source + "\n" + (scripts / "survivor-pet-panel.js").read_text(encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--ragx-items", type=Path, help="Override bundled assets to verify a fresh RAGX conversion")
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists():
        parser.error("The deployment output directory must not already exist.")
    subprocess.run([sys.executable, str(ROOT / "scripts" / "prepare-client.py")], check=True)
    # Package only playable terrain and map thumbnails for this release.
    regions = json.loads((ROOT / "scripts/survivor-region-release.json").read_text())["regions"]
    published = {code for codes in regions.values() for code in codes}
    def skip_parked_maps(directory, names):
        if Path(directory) == ROOT / "client/assets/maps/prontera_plaza":
            return [n for n in names if n != "water"]
        if Path(directory) == ROOT / "client/assets/terrain":
            return [name for name in names if name not in published]
        if Path(directory) == ROOT / "client/assets/atlas":
            return [name for name in names if name.endswith(".png") and Path(name).stem not in published]
        return []
    shutil.copytree(ROOT / "client", output, ignore=skip_parked_maps)
    # Retain the lobby asset key for cached clients, reuse type-0 water frames.
    plaza = output / "assets/maps/prontera_plaza"
    shutil.copytree(ROOT / "assets/amatsu", plaza, dirs_exist_ok=True)
    # Alternate map IDs share a client terrain resource. Keep distinct spawn
    # records. Each pair has identical Divine Pride /img/map/raw PNG bytes.
    biosphere = {k:a["terrain"] for k,a in json.loads((ROOT / "scripts/survivor-areas.json").read_text()).items() if "bioCard" in a}
    copied_terrain = {}
    for variant, terrain in {**biosphere,"shadow_only":"ch1zero1","dic_dun03":"dic_dun02", **{f"gld_dun0{n}_2":f"gld_dun0{n}" for n in range(1,5)}}.items():
        if variant in published and not (output/"assets/terrain"/variant).exists():
            copied_terrain[variant] = terrain
            shutil.copytree(output/"assets/terrain"/terrain,output/"assets/terrain"/variant)
            shutil.copyfile(output/"assets/atlas"/(terrain+".png"),output/"assets/atlas"/(variant+".png"))
    prepare_client(output, args.ragx_items)
    brand_public_client(output)
    village = output / "assets/maps/custom_payon"
    shutil.copytree(ROOT / "assets/custom_payon", village)
    shutil.copytree(plaza / "water", village / "water")
    catalog = output / "assets/manifest.json"
    manifest = json.loads(catalog.read_bytes())
    manifest["maps"]["custom_payon"] = "maps/custom_payon/map.json"
    catalog.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    bundle = next((output / "build").glob("main-*.js"))
    source = bundle.read_text(encoding="utf-8")
    # Remove equipment score UI and checks without changing the legacy save format.
    source = replace_section(source,'const pe=hl(t);Se("cp-gs").innerHTML=', 'const de=t.inventory.some(Ce=>Ce.isNew', '')
    source = replace_section(source,'va("stg-gs").innerHTML=', 'svCoreTrainingEntry(a),', '')
    source = replace_section(source,',y=(I,P=0)=>`<span class="gs">', ',p=I=>{const P=kn(I)', '')
    source = replace_section(source,'const i=t.gs??n.reduce(', 'Ms("ins-head").innerHTML=', '')
    source = replace_section(source,'`<br>🔧 ${d("Personaje de pruebas:',':"";Ve("cc-jobinfo")','`<br>測試角色，附贈傳說裝備並可自由配點。`')
    for fragment in (
        '<span class="slot-gs">${m(P)}</span>', '<span class="slot-gs">${Xo(q,s.job)}</span>',
        '<small>GS ${Wl(Ce,t.job)}</small>', '${y(X)}', '${y(pe,pe-P)}',
        '${y(ha)}', '${y(Wl(oe,t.job))}', '${pe?`<span class="gs">GS <b>${U5(ae.id,t.job)}</b></span>`:""}',
        '<span class="pf-gs">GS ${e.gs}</span>', '<span class="gs-total"><span>${d("Gearscore")}</span><b>${i}</b></span>',
        '(this.job?`<div class="muted">GS <b>${Xo(T,this.job)}</b></div>`:"")+',
        '<span class="gs">GS <b>${c(T)}</b></span>', '{id:"gs",name:"Puntuación"},',
    ):
        source = replace_once(source, fragment, '')
    source = source.replace('${y(m(P))}', '')
    source = replace_once(source,'let zd="gs"', 'let zd="quality"')
    source = replace_once(source, 'const TG=[{id:"quality"', 'const TG=[{id:"group",name:"自動分類"},{id:"quality"')
    source = replace_once(source, 'let zd="quality"', 'let zd="group"')
    source = replace_once(source, 'if(zd==="new")$t.reverse();else', 'if(zd==="group")$t.sort((x,y)=>svBagOrder(Ae,x,y));else if(zd==="new")$t.reverse();else')
    source = replace_once(source,'m=I=>Xo(I,t.job)', 'm=I=>(I.quality??0)*100+(I.refine??0)')
    source = replace_once(source,'.map(Ce=>({...Ce,s:Wl(Ce.id,t.job)})).sort((Ce,wt)=>wt.s-Ce.s)', '.sort((a,b)=>a.id-b.id)')
    source = replace_once(source,'.sort((Pe,Je)=>Wl(Je.id,t.job)-Wl(Pe.id,t.job))', '.sort((a,b)=>a.id-b.id)')
    source = replace_section(source,'return t&&n.gs<t.gsMin&&o.push(', 't!=null&&t.jobLvMin&&', 'return ')
    source = replace_section(source,'const i=xn(s.id)>=Oi?Eu(s.gsMin,Cu(e.diff))', 'n.jobOk||o.push(', 'return ')
    source = replace_once(source,'Checks: {list} (Gearscore {need})','挑戰條件 {list}')
    source = replace_once(source, 'badge:Ue[a.quality].name,name:ea(t)', 'badge:Ue[a.quality]?.name??"無品質",name:ea(t)')
    for key in ("s", "f"):
        source = replace_once(source, f"Ue[{key}.quality].name", f'(Ue[{key}.quality]?.name??"無品質")')
    source = replace_section(source, 'const dI={assassin:', 'function W5(a,e,t)', '')
    source = replace_once(source, "uI(n,a.job)", "uI(n,survivorHandJob(a))")
    for var in ("t", "e", "character"):
        source = replace_once(source, "W5("+var+".job,", "W5(survivorHandJob("+var+"),")
    # Use db/re hand slots, including for imported saves, UI and automatic equipment.
    source = replace_once(source, "bf as Vo,", "")
    source = replace_once(source, 'function survivorJobCanEquip(a,e){var t;', 'function survivorJobCanEquip(a,e){if(e.slot==="weapon")return survivorWeaponJobFits(a,e);var t;')
    source = replace_once(source, 'const i=T1(a),r=e.weapons.includes(i??"")', 'const i=T1(a),r=survivorSkillGearFits(e,i,Dc(a),survivorMainHandId(a))')
    source = replace_once(source, 'e.weapons.map(Hm)', 'e.weapons.map(w=>w?Hm(w):"空手")')
    source = replace_once(source, 'we[s].needsShield&&!this.loadout.shield||we[s].weapons&&!we[s].weapons.includes(((t=this.loadout.weapon)==null?void 0:t.wtype)??"")', '!survivorSkillGearFits(we[s],this.loadout.weapon?.wtype,this.loadout.shield,this.loadout.weapon?.itemId)')
    source += "\n" + (ROOT / "scripts/survivor-weapon-equipment.js").read_text(encoding="utf8")
    # Detailed gear panels use the collection art. Keep inventory slots on small icons.
    source += """
function survivorGearDetailImage(id){
  return throneDrops.includes(+id) ? KL(id) || Ee(id) : Ee(id);
}
"""
    for marker in ('class="big" src="${Ee(', 'class="tip-icon" src="${Ee(', """class="big" src="'+Ee("""):
        if marker not in source:
            raise ValueError("Missing equipment detail image: " + marker)
        source = source.replace(marker, marker.replace("Ee(", "survivorGearDetailImage("))
    source = replace_once(source, '<div class="sock-cards">', '<input type="search" id="cp-sock-search" aria-label="搜尋卡片" placeholder="搜尋卡片名稱、編號或效果"><p hidden id="cp-sock-empty">沒有符合搜尋的卡片</p><div class="sock-cards">')
    source = replace_once(source, 'Z.scrollTop=ae,pe&&(Z.querySelector(".sock-cards")', 'survivorBindSocketSearch(Z,I),Z.scrollTop=ae,pe&&(Z.querySelector(".sock-cards")')
    source = install_solo_pets(source)
    source += "\n" + (ROOT / "scripts/survivor-new-payon.js").read_text(encoding="utf-8")
    source += "\n" + (ROOT / "scripts/survivor-town-minimap.js").read_text(encoding="utf-8")
    source = replace_once(source, 'this.placeNpcLabels(),', 'this.updateMinimap?.(),this.placeNpcLabels(),')
    source = replace_once(source, 'survivorRegisterInfiniteTower(ce,', 'customTownRegister(a),survivorRegisterInfiniteTower(ce,')
    source = replace_once(source, 'function Df(a,e){xv=null,', 'function Df(a,e){customOpenOptions();xv=null,')
    bundle.write_text(source, encoding="utf-8")
    subprocess.run(["node", str(ROOT / "scripts/prepare-skill-fx.mjs"), str(output / "assets")], check=True)
    # GitHub runners do not guarantee Pillow. Isolate the wheel from the
    # project environment and leave local builds independent of the network.
    import tempfile
    with tempfile.TemporaryDirectory() as dependencies:
        env = os.environ.copy()
        if os.environ.get("GITHUB_ACTIONS") == "true":
            subprocess.run([sys.executable, "-m", "pip", "install", "--only-binary=:all:",
                            "--no-deps", "--target", dependencies, "Pillow==12.2.0"], check=True)
            env["PYTHONPATH"] = dependencies
        subprocess.run([sys.executable, "-X", "utf8", str(ROOT / "scripts/pack-lossless.py"), str(output)], env=env, check=True)
    subprocess.run(["node", str(ROOT / "scripts/verify-survivor-terrain.mjs"), str(output),
                    json.dumps(copied_terrain)], check=True)
    subprocess.run(["node", str(ROOT / "scripts/build-survivor-wiki.mjs"), str(output)], check=True)
    pack_startup(output)
    version_browser_modules(output)
    if os.environ.get("GITHUB_ACTIONS") == "true":
        with subprocess.Popen(["tar", "--dereference", "--hard-dereference", "--directory",
                               str(output), "-cf", "-", "--exclude=.git", "--exclude=.github", "."],
                              stdout=subprocess.PIPE) as archive:
            size = subprocess.check_output(["wc", "-c"], stdin=archive.stdout)
            if archive.wait():
                raise RuntimeError("Cannot measure Pages archive")
            print("PAGES_TAR_BYTES", int(size), flush=True)
    files = [p.stat().st_size for p in output.rglob("*") if p.is_file()]
    print("PAGES_BYTES", sum(files), "files", len(files), "tar estimate",
          sum(512 + ((n + 511) // 512) * 512 for n in files), flush=True)


if __name__ == "__main__":
    main()
