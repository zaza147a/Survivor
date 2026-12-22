// node scripts/audit-survivor-tw.mjs registry.json SkillDescript.lub report.csv
// Use SURVIVOR_AUDIT_REGISTRY when running test-survivor-built-client.mjs.
// Taiwan client extraction z2911902/ROItemSearchApp 05020f5f17a670f39600732123c9b7b29f3ac558.
// Renewal db/re and src/map at 1c3305835acb7387463b9e1395c2b58082bc8a1b.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const [registry,source,output]=process.argv.slice(2);
const skills=JSON.parse(readFileSync(registry));
const rules=JSON.parse(readFileSync(new URL("./survivor-skill-equipment.json",import.meta.url)));
const raw=readFileSync(source);
assert.equal(createHash("sha1").update("blob "+raw.length+"\0").update(raw).digest("hex"),"0fb1d6487e4da29bb3aca3286c644f6df3a7ce32");
const tw=new Map([...raw.toString().matchAll(/\[SKID\.(\w+)\]\s*=\s*\{([^}]*)/g)].map(m=>
 [m[1],[...m[2].matchAll(/"([^"\n]+)"/g)].map(t=>t[1].replace(/\^[0-9a-fA-F]{6}|\s+/g,""))]));
const notes={
 GC_CLOAKINGEXCEED:"關閉",SHC_SAVAGE_IMPACT:"固定 3 擊",SHC_DANCING_KNIFE:"短劍限定，常駐每 0.3 秒判定",
 SHC_IMPACT_CRATER:"拳刃，零層可施放，10 秒反擊",SHC_SHADOW_STAB:"短劍，無視物防",
 SHC_ETERNAL_SLASH:"免前招，連用最多 5 擊",SHC_CROSS_SLASH:"10 秒反擊",GC_VENOMIMPRESS:"目標毒耐性每級減 10 個百分點",
 SHC_ENCHANTING_SHADOW:"物理命中機率疊傷，15 秒，10 層上限",SHC_POTENT_VENOM:"致命塗毒期間每級穿透 2% RES",
 IG_JUDGEMENT_CROSS:"依指定保留每級 1950%，植物與昆蟲 2100%",RA_WUGBITE:"滿級另加 100%",
 WZ_HEAVENDRIVE:"按段計算",RA_WUGDASH:"缺騎狼功能，僅學習",NC_PILEBUNKER:"缺對應武器，僅學習",
 AL_BLESSING:"另加每級 2 HIT",AL_INCAGI:"每級 1% 攻速",SS_SHIMIRU:"移至目標對面",WM_REVERBERATION:"樂器或鞭子"
};
const labels={Dagger:"短劍",Katar:"拳刃",Musical:"樂器",Whip:"鞭子",Bow:"弓",Fist:"空手",Knuckle:"拳套",
 "1hSword":"單手劍","2hSword":"雙手劍","1hAxe":"單手斧","2hAxe":"雙手斧","1hSpear":"單手矛","2hSpear":"雙手矛",
 Revolver:"左輪手槍",Rifle:"來福槍",Shotgun:"霰彈槍",Gatling:"格林機關槍",Grenade:"榴彈發射器",Huuma:"風魔飛鏢",Book:"書",Mace:"鈍器",Staff:"單手杖","2hStaff":"雙手杖"};
const rows=[["技能","技能代碼","主站分類","資料對應","武器與盾限制","台服明列基礎百分比（依等級）","比對結果","施放條件提示","技能連動提示","備註"]];
let direct=0,parent=0,levels=0,matches=0,explicit=0;
const review=[];
for(const s of Object.values(skills)){
 const k=s.key,rule=rules[k]??{};
 let lines=tw.get(k),src="台服";
 if(lines)direct++;
 else if(k.endsWith("TRAP_ATK")&&tw.has(k.slice(0,-4))){lines=tw.get(k.slice(0,-4));src="陷阱本體";parent++}
 else{src="台服資料缺項，沿用專案擴充";lines=[]}
 const body=lines.slice(1).filter(l=>!l.startsWith("習得條件")&&!l.startsWith("[")).join("");
 const tags=Object.entries({"武器":/專屬|專用|裝備/,"狀態":/架式|狀態|搭乘|騎乘/,"資源":/消耗|氣球體/,"移動":/靠近|接近|衝鋒|瞬移|前進|移動至|縮短與敵人/}).filter(([,re])=>re.test(body)).map(([tag])=>tag);
 const links=Object.entries({"增傷":/傷害增加|傷害更|更大|更高/,"觸發":/發動|觸發|追加攻擊/,"狀態變更":/賦予|解除|累積|烙印/,"習得加成":/習得|修練|精熟/}).filter(([,re])=>re.test(body)).map(([tag])=>tag);
 const values=lines.map(l=>l.match(/^\[(?:Lv|Level)\.?(\d+)\].*?(?:M?ATK|攻擊力|傷害|損害)(\d+)%/i)).filter(Boolean);
 const bad=[];
 if(src==="台服"&&s.ratio!=null&&values.length){
  explicit++;
  for(const [,lv,v] of values){
   const rate=Array.isArray(s.ratio)?s.ratio[lv-1]:s.ratio;
   levels++;
   if(rate!==Number(v))bad.push(lv);else matches++;
  }
 }
 if(bad.length&&!notes[k])review.push([k,bad]);
 const result=src!=="台服"?"無獨立台服數列":s.ratio==null?"非固定倍率欄位":!values.length?"複合或無逐級百分比":bad.length?"另核等級 "+bad.join("/"):"明列基礎倍率一致";
 rows.push([s.name,k,s.kind,src,[...(rule.types??s.weaponTypes??[]).map(t=>labels[t]??t),...(rule.shield?["盾牌"]:[])].join(" / "),
 values.map(m=>m[2]).join(" / "),result,tags.join("、"),links.join("、"),notes[k]??""]);
}
const quote=v=>'"'+String(v??"").replaceAll('"','""')+'"';
writeFileSync(output,"\uFEFF"+rows.map(row=>row.map(quote).join(",")).join("\r\n")+"\r\n");
console.log({skills:rows.length-1,direct,parent,extensions:rows.length-1-direct-parent,explicit,levels,matches,review});
assert.deepEqual(review,[]);
