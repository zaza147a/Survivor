// Render combat assets with the built client's own Pixi renderer in Chromium.
import {upperRoutes} from "./survivor-ro-job-progress.mjs";
import {createRequire} from "node:module";
import {readFileSync,existsSync,writeFileSync} from "node:fs";
import {sep,resolve} from "node:path";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader"]});
try{
 const p=await browser.newPage();
 p.on("pageerror",e=>console.error(e.stack));
 p.on("console",m=>{if(m.type()==="error")console.error(m.text().slice(0,200))});
 await p.route("**/*",async route=>{
   const url=new URL(route.request().url()),path=resolve(root,"."+url.pathname);
   if(url.hostname!=="localhost"||!path.startsWith(root+sep)||!existsSync(path))return route.abort();
   // Use the same bundled Three.js classes as the ice crystal renderer.
   if(path.endsWith("soul_linker-JI7_ZzFw.js"))return route.fulfill({
     contentType:"text/javascript",body:readFileSync(path,"utf8")+"\nwindow.frostTest={Renderer:XH,Camera:bE,Scene:rE};"
   });
   if(!path.endsWith("main-B5fPZH1M.js"))return route.fulfill({path});
   const src=readFileSync(path,"utf8"),a=src.lastIndexOf("LV().catch("),b=src.indexOf(";export{",a);
   assert.ok(a>0&&b>a);
   const adapters=readFileSync(new URL("native-simulation-api.js",import.meta.url),"utf8").replaceAll("coffeeUseJob","svCoreUseJob");
   // Breath STRs exist on diagonals only. Aim both player variants southeast.
   const upper=readFileSync(new URL("upper-battle-probe.js",import.meta.url),"utf8")
     .replace('e.hp=e.maxHp=1e9;', 'e.hp=e.maxHp=1e9;window.extraVisualCases(g,e,key);')
     // Keep ticking after the first successful hit to observe scheduled follow-ups.
     .replace('if(key==="GC_DARKCROW"&&done){','if(done&&["ABC_CHAIN_REACTION_SHOT","ABC_CHASING_SHOT"].includes(key))for(let i=0;i<7;i++)g.tick(1/30);if(key==="GC_DARKCROW"&&done){')
     .replaceAll("e.y=g.player.y;g.tick(1/30);",'e.y=g.player.y+(key==="RK_DRAGONBREATH"||key==="RK_DRAGONBREATH_WATER"||key==="RA_AIMEDBOLT"?26:0);g.tick(1/30);');
   const client=(src.slice(0,a)+"Promise.resolve()"+src.slice(b))
     // Force a successful deep sleep roll in this isolated fixture.
     .replace("if(ge()*100<15+5*r+g.stats.int/5","if(0<15+5*r+g.stats.int/5")
     .replace("upperTarot(g,e,r);","upperTarot(g,e,r,()=>.15);")
     .replace("duration=upperPerformance(g,e,key,r,duration);","duration=upperPerformance(g,e,key,r,duration,()=>0);")
     .replace("upperCoinCast(g,w,live,r);","upperCoinCast(g,w,live,r,()=>0);")
     .replace(/const places=makibishi[^;]+;/,line=>line.replaceAll("Math.floor(ge()*3)-1","0"))
     .replace('new UE(this.map,document.getElementById("stage"))','new NativeWorld(this.map)')
     .replace('new _T(this.map),this.mapEffects=new yN(this.map)','new NativeWorld(this.map),this.mapEffects=new NativeWorld(this.map)')
     .replace('this.player=new fc(t,s)','this.player=new NativeAvatar(t,s)');
   await route.fulfill({contentType:"text/javascript",body:client+"\n"+readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8")+adapters+"\n"+upper+"\nwindow.probe="+probe.toString()});
 });
 await p.goto("http://localhost/index.html",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.probe!==undefined);
 const report=await p.evaluate(check=>window.probe(check),process.env.SURVIVOR_ALPHA==="1");
 report.casts=[];
 for(const [route,jobs] of Object.entries(upperRoutes)){
   const batch=await p.evaluate(args=>window.upperProbe(...args),[route,...jobs]);
   assert.ok(batch.length,route+" has no test cases");
   report.casts.push(...batch);
 }
 report.emitted=await p.evaluate(()=>window.emitted);
 report.casting=await p.evaluate(()=>window.castChecks);
 console.log("CASTS",report.casts.length,"emitted",Object.keys(report.emitted).length,JSON.stringify(report.casts.filter(r=>r[1]==="FAIL").slice(0,2)));
 if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report));
 const failures=Object.entries(report.frames).filter(([,v])=>!v.visible);
 console.log("FX",Object.keys(report.frames).length,"missing",failures.length,JSON.stringify(failures.slice(0,20)));
 for(const [key,r] of Object.entries(report.native))if(key.startsWith("SJ_")){
   const id="str_"+key.toLowerCase()+"_0";
   assert.ok(r.fx.includes(id)&&report.frames[id]?.visible,key+" "+JSON.stringify(r));
 }
 for(const [key,id] of Object.entries(report.hitSegments)){
   assert.ok(report.emitted[key]?.[id],key+" missing hit "+id);
   assert.ok(report.frames[id]?.distinct>1,key+" invisible hit "+id);
 }
 for(const [key,ids] of Object.entries({GC_ROLLINGCUTTER:[1],SHC_ETERNAL_SLASH:[2],GN_CARTCANNON:[1,2,5,6],
   RA_AIMEDBOLT:[2,5],GC_CROSSRIPPERSLASHER:[3],SC_TRIANGLESHOT:[1],WH_GALESTORM:[2],
   LG_CANNONSPEAR:[1,8],LG_BANISHINGPOINT:[1,4],RK_WINDCUTTER:[3],RA_ARROWSTORM:[0,1],
   DK_STORMSLASH:[4],DK_SERVANTWEAPON:[2,13],DK_DRAGONIC_AURA:[2,5],DK_SERVANT_W_SIGN:[1,4],
   IG_GRAND_JUDGEMENT:[2],IG_HOLY_SHIELD:[2],WH_CALAMITYGALE:[1],AG_FROZEN_SLASH:[2,3,4,5,6,7,8,9],
   AG_DESTRUCTIVE_HURRICANE:[5],SKE_TWINKLING_GALAXY:[4],ABC_FROM_THE_ABYSS:[3,4],
   ABC_CHAIN_REACTION_SHOT:[2],ABC_CHASING_SHOT:[1,2],ABC_ABYSS_STRIKE:[2,6],ABC_ABYSS_SQUARE:[1],
   IG_RADIANT_SPEAR:[1,4],SHC_DANCING_KNIFE:[3,4,11,12],
   WL_COMET:[1,6],WL_HELLINFERNO:[1,3],LG_OVERBRAND:[2],RK_DRAGONBREATH:[2],RK_DRAGONBREATH_WATER:[2]})){
   for(const index of ids)assert.ok(report.emitted[key]?.["str_"+key.toLowerCase()+"_"+index],key+" variant "+index);
 }
 assert.ok(!report.emitted.WL_CHAINLIGHTNING.str_wl_chainlightning_0);
 assert.equal(report.hitSegments.RA_ARROWSTORM,"str_ra_arrowstorm_1");
 if(process.env.SURVIVOR_ALPHA==="1"){
   for(const [key,indices] of Object.entries({RK_WINDCUTTER:[2,3],LG_BANISHINGPOINT:[0,1,2,3],
     LG_CANNONSPEAR:[8],RA_ARROWSTORM:[1],WL_CHAINLIGHTNING:[0],WL_COMET:[1,5,6],WL_HELLINFERNO:[1,3,4]})){
     for(const i of indices){
       const id="str_"+key.toLowerCase()+"_"+i,a=report.alpha[id];
       assert.ok(a?.visible&&!a.black&&!a.fringe,id+" alpha "+JSON.stringify(a));
     }
   }
 }
 assert.ok(!report.emitted.RA_AIMEDBOLT.str_ra_aimedbolt_0);
 assert.ok(Object.keys(report.hitSegments).length>=53);
 for(const [key,index] of Object.entries({RK_WINDCUTTER:1,LG_BANISHINGPOINT:4,LG_EARTHDRIVE:1,
    GC_CROSSIMPACT:1,AB_JUDEX:1,CD_PNEUMATICUS_PROCELLA:1,ABC_ABYSS_FLAME:1}))
   assert.equal(report.hitSegments[key],"str_"+key.toLowerCase()+"_"+index,key);
 for(const key of ["WL_CHAINLIGHTNING","SR_GATEOFHELL"])assert.ok(!report.hitSegments[key],key);
 assert.equal(report.mobCasts.NPC_RAYOFGENESIS_HIT,"str_lg_rayofgenesis_1");
 const expected={
   MG_FIREWALL:"str_firewall1",MG_FIREBALL:"fx_fireball",TF_THROWSTONE:"tex_stone",
   MG_COLDBOLT:"tex_icearrow",MG_FIREBOLT:"tex_firebolt1",MG_SOULSTRIKE:"tex_pok3",
   NJ_SYURIKEN:"tex_shuriken",NJ_KUNAI:"tex_kunai",NJ_HUUMA:"tex_huuma",
   KN_SPEARBOOMERANG:"tex_goblin_spear",WZ_VERMILION:"str_wz_vermilion_0"
 };
 for(const [key,id] of Object.entries(expected))assert.ok(report.native[key].fx.includes(id),key+" missing "+id);
 for(const key of ["MG_FROSTDIVER","WZ_FROSTNOVA","WZ_STORMGUST"])
   assert.ok(report.native[key].views.includes("L7"),key+" missing ice crystals");
 for(const key of ["WZ_EARTHSPIKE","WZ_HEAVENDRIVE"])
   assert.ok(report.native[key].distinct>0,key+" missing earth impact");
 assert.ok(report.emitted.TR_NIPELHEIM_REQUIEM?.str_tr_nipelheim_requiem_0,"missing requiem");
 for(const id of ["str_wz_vermilion_0","fx_firepillar","fx_fireball","str_firewall1"])
   assert.ok(report.frames[id]?.monster&&report.frames[id].distinct>1,"missing monster animation "+id);
 assert.ok(report.frames.str_so_psychic_wave_0?.monster&&report.frames.str_so_psychic_wave_0.distinct>1,"monster Psychic Wave");
 for(const [key,shot] of Object.entries(report.projectiles)){
   assert.ok(shot.finished&&shot.visibleFrames>0&&(!["MG_FROSTDIVER","WZ_FROSTNOVA","WZ_STORMGUST","NPC_STORMGUST2"].includes(key)||shot.crystalScales>1),key+JSON.stringify(shot));
 }
 assert.ok(!report.native.MG_FIREWALL.error,report.native.MG_FIREWALL.error);
 assert.equal(Object.keys(report.fields).length,11,report.native.MG_FIREWALL.error);
 assert.equal(Object.keys(report.projectiles).length,14);
 assert.equal(report.projectiles.AC_DOUBLE.count,2);
 for(const id of ["str_cross","fx_blast","fx_grounddrift","str_freeze","str_dust"])assert.ok(report.frames[id]?.visible&&report.frames[id]?.monster,id);
 for(const key of ["AC_CHARGEARROW","DC_THROWARROW","AC_DOUBLE","AC_SHOWER","HT_PHANTASMIC"])
   assert.ok(report.native[key].fx.includes("fx_arrow"),key+" missing arrow");
 for(const key of ["CR_HOLYCROSS","CR_GRANDCROSS"])assert.ok(report.native[key].fx.includes("str_cross"),key);
 const shared={su_purring:"su_grooming",su_meowmeow:"su_chattering",su_shrimparty:"su_freshshrimp"};
 for(const key of ["SP_SOULFALCON","SP_SOULSHADOW","SP_SOULFAIRY","SP_CURSEEXPLOSION","SP_SOULREAPER",
   "SU_LUNATICCARROTBEAT","SU_CN_METEOR","SU_SV_ROOTTWIST","SU_TUNAPARTY","SU_PURRING","SU_MEOWMEOW","SU_SHRIMPARTY"]){
   const id="str_"+(shared[key.toLowerCase()]??key.toLowerCase())+"_0";
   assert.ok(report.emitted[key]?.[id]&&report.frames[id]?.distinct>1,key+" "+id);
 }
 if(process.env.SURVIVOR_ALPHA==="1"){
   assert.ok(new Set(Object.values(report.bottoms)).size>=68);
   for(const id of Object.values(report.bottoms))assert.ok(report.alpha[id]?.visible,id);
   for(const [id,a] of Object.entries(report.alpha))assert.ok(a.visible>0,id);
 }
 for(const [skill,cues] of Object.entries(report.emitted))for(const id of Object.keys(cues)){
   const layer=report.bottoms[id];
   // Both crack textures hold the same pose and opacity at frames 0 and 59.
   // The smoke above them moves. Verify the full hold and the animated overlay.
   if(layer==="str_abc_abyss_strike_6"){
     assert.ok(cues[layer]&&report.frames[layer]?.visible>=30&&report.frames[id]?.distinct>1);
     assert.equal(report.frames[layer].distinct,1);
     if(process.env.SURVIVOR_ALPHA==="1")assert.equal(report.alpha[layer].visible,60);
   }else if(layer)assert.ok(cues[layer]&&report.frames[layer]?.distinct>1,skill+" missing "+layer);
 }
 for(const key of ["NPC_COMET","NPC_DRAGONBREATH","NPC_IGNITIONBREAK","NPC_FATALMENACE"])
   assert.ok(report.mobCasts[key+"_BOTTOM"]&&report.mobCasts[key+"_BOTTOM"]===report.bottoms[report.mobCasts[key]],key);
 assert.equal(Object.keys(report.casting).length,51);
 for(const [key,[index,ground]] of Object.entries({
   IG_GRAND_JUDGEMENT:[5,9],IG_JUDGEMENT_CROSS:[5,9],IG_OVERSLASH:[5],IG_CROSS_RAIN:[2,6],
   WH_CRESCIVE_BOLT:[4],AG_DESTRUCTIVE_HURRICANE:[7,11],LG_OVERBRAND:[9,10]
 })){
   const prefix="str_"+key.toLowerCase()+"_";
   assert.equal(report.casting[key]?.cast,prefix+index,key);
   assert.equal(report.casting[key]?.bottom,ground===undefined?undefined:prefix+ground,key);
 }
 for(const [key,c] of Object.entries(report.casting)){
   assert.ok(c.timing&&c.pixels>0,key+" "+JSON.stringify(c));
   assert.ok(c.starts>0&&c.starts===c.played&&c.played===c.ended,key+" "+JSON.stringify(c));
 }
 assert.equal(failures.length,0);
 for(const [key,r] of Object.entries(report.native))
   assert.ok(r.ok&&r.distinct&&!r.error,key+" "+JSON.stringify(r));
 assert.deepEqual(report.casts.filter(r=>r[1]==="FAIL"),[]);
 for(const effects of Object.values(report.emitted))
   for(const key of Object.keys(effects))assert.ok(report.frames[key]?.visible,key);
}finally{await browser.close()}
async function probe(checkAlpha){
 await Es.init({width:192,height:192,backgroundAlpha:0,antialias:false,resolution:1,autoStart:false,preference:"webgl"});
 await re.load(()=>{});
 survivorRegisterSourceSkills();
 survivorMount();
 const ids=Object.keys(survivorRenewal);
 const assets=survivorCombatEffectAssets(new Set(ids));
 // Check the final packed images too. Additive blending on a light ground
 // can hide bad alpha that becomes visible when the layer is composited.
 async function readSheet(path,name){
   const image=new Image();
   image.src=new URL(name,new URL(path,location.href)).href;
   await image.decode();
   const ctx=new OffscreenCanvas(image.width,image.height).getContext("2d");
   ctx.drawImage(image,0,0);
   return ctx;
 }
 for(const [id,layer,tex,check] of [
   ["str_so_psychic_wave_0",2,2,"rim"],["str_so_psychic_wave_0",2,3,"rim"],
   ["str_abc_deft_stab_0",0,0,"rim"],["str_ab_judex_7",0,0,"rim"],
   ["str_shc_impact_crater_0",3,0,"rim"],["str_mt_summon_abr_infinity_0",2,0,"rim"],
   ["str_rl_hammer_of_god_0",6,0,"beam"],["str_ko_jyumonjikiri_0",2,0,"beam"],
   ["str_rl_heat_barrel_0",0,0,"beam"],["str_sj_solarburst_0",1,0,"beam"],
   ["str_sr_flashcombo_0",16,0,"beam"],["str_rl_richs_coin_0",0,0,"beam"]
 ]){
   const path="assets/"+re.manifest.advancedEffects[id];
   const ctx=await readSheet(path,(await (await fetch(path)).json()).layers[layer].tex[tex]);
   const {width:w,height:h}=ctx.canvas,rgba=ctx.getImageData(0,0,w,h).data;
   let clear=0,peak=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const a=rgba[4*(y*w+x)+3];
     if((!x||!y||x===w-1||y===h-1)&&!a)clear++;
     peak=Math.max(peak,a);
   }
   const fraction=clear/(2*w+2*h-4);
   if(fraction<(check==="beam" ? .005 : 1)||peak<(check==="beam" ? 240 : 40))
     throw Error(id+" "+check+" clear "+fraction+" peak "+peak);
 }
 for(const id of ["fx_magicbullet","fx_rapidshower","fx_spread","fx_tracking","fx_tripleaction","fx_particle1"]){
   const path="assets/"+re.manifest.sprites[id],sheet=await (await fetch(path)).json();
   const ctx=await readSheet(path,sheet.image);
   for(const n of id==="fx_spread"?[0,12,24,36]:[0]){
     const [x,y,w,h]=sheet.frames[n],rgba=ctx.getImageData(x,y,w,h).data;
     if(id==="fx_particle1"){
       if(!rgba[4*(Math.floor(h/2)*w+Math.floor(w/2))+3]||rgba[3]||rgba[4*Math.floor(w/2)+3])
         throw Error("particle center or rim");
     }else if(w!==2||h!==2||rgba.some(Boolean))throw Error(id+" placeholder "+n);
   }
 }
 const bySkill={},hitSegments={},castChecks=window.castChecks={};
 for(const id of ids){
   const s=survivorRenewal[id];
   const aimed=s.key==="RA_AIMEDBOLT"&&survivorVariantArt(s.key);
   const cast=aimed?.target_loop??survivorCastArt(s);
   if(cast){
     const isolated=survivorCombatEffectAssets(new Set([id])),bottom=aimed?.cast_bottom??survivorBottomArt(cast);
     if(!isolated.has(cast)||bottom&&!isolated.has(bottom))throw Error("cast preload "+id);
     castChecks[s.key]={cast,bottom,pixels:0,starts:0,played:0,ended:0};
   }
   const hit=s.upper&&survivorUpperHitArt(s);
   if(hit){
     if(!survivorCombatEffectAssets(new Set([id])).has(hit))throw Error(id+" missing isolated preload");
     hitSegments[s.key]=hit;
   }
   bySkill[id]=s.upper?survivorUpperArt(s):survivorRenewalImpactFx[id]??survivorSupportPreloadFx[id]??null;
 }
 const bottoms=Object.fromEntries([...assets].map(id=>[id,survivorBottomArt(id)]).filter(([,b])=>b&&assets.has(b)));
 const frames={},alpha={};
 // Include existing additive skills whose source images have opaque dark padding.
 const alphaIds=new Set([...Object.values(bottoms),"str_sr_flashcombo_0","str_rl_hammer_of_god_0",
   "str_sj_solarburst_0","str_ko_jyumonjikiri_0","str_rl_heat_barrel_0","str_rl_richs_coin_0",
   "str_sj_fallingstar_0","str_su_sv_stemspear_0"]);
 for(const id of Object.values(hitSegments))alphaIds.add(id);
 for(const id of ["str_ab_judex_7","str_abc_abyss_strike_6","str_ig_radiant_spear_4"])alphaIds.add(id);
 for(const c of Object.values(castChecks))alphaIds.add(c.cast);
 for(const [key,count] of Object.entries({GC_ROLLINGCUTTER:10,SHC_ETERNAL_SLASH:5,LG_CANNONSPEAR:9,
   DK_STORMSLASH:5,DK_SERVANTWEAPON:1,DK_DRAGONIC_AURA:1,DK_SERVANT_W_SIGN:1,
   IG_GRAND_JUDGEMENT:1,IG_HOLY_SHIELD:1,WH_CALAMITYGALE:1,AG_FROZEN_SLASH:8,
   AG_DESTRUCTIVE_HURRICANE:1,SKE_TWINKLING_GALAXY:1,ABC_FROM_THE_ABYSS:2,
   ABC_CHAIN_REACTION_SHOT:1,ABC_CHASING_SHOT:2,ABC_ABYSS_STRIKE:1,ABC_ABYSS_SQUARE:1,
   IG_RADIANT_SPEAR:2,SHC_DANCING_KNIFE:4,AB_JUDEX:1,
   LG_BANISHINGPOINT:4,RK_WINDCUTTER:2,WL_CHAINLIGHTNING:1,WL_COMET:2,WL_HELLINFERNO:2,
   LG_OVERBRAND:8,RK_DRAGONBREATH:4,RK_DRAGONBREATH_WATER:4,GN_CARTCANNON:2,
   RA_AIMEDBOLT:7,GC_CROSSRIPPERSLASHER:8,SC_TRIANGLESHOT:1,WH_GALESTORM:1})){
   const isolated=survivorCombatEffectAssets(new Set([survivorUpperData[key].id]));
   const variants=Object.values(survivorVariantArt(key));
   if(variants.length!==count)throw Error("variant count "+key);
   for(const id of variants){
     if(!isolated.has(id))throw Error("variant preload "+id);
     alphaIds.add(id);
   }
 }
 if(checkAlpha)for(const [id,index] of [["str_wl_crimsonrock_3",0],["str_abc_abyss_strike_5",0],["str_gn_cartcannon_6",1]]){
   const path="assets/"+re.manifest.advancedEffects[id];
   const smoke=(await (await fetch(path)).json()).layers[index].tex[0];
   const ctx=await readSheet(path,smoke),{width:w,height:h}=ctx.canvas;
   const rgba=ctx.getImageData(0,0,w,h).data;
   let core=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const a=rgba[4*(y*w+x)+3];
     if((!x||!y||x===w-1||y===h-1)&&a)throw Error(id+" border alpha "+a);
     core=Math.max(core,a);
   }
   if(core<200)throw Error("missing texture core "+id);
 }
 const renderer=Es.renderer,gl=renderer.gl,pixels=new Uint8Array(192*192*4);
 const stage=Es.stage;
 stage.position.set(96,96);stage.scale.set(.46);
 renderer.render(stage);
 gl.readPixels(0,0,192,192,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 if(pixels.some(Boolean))throw Error("nontransparent empty frame");
 // A black matte can be invisible over a transparent clear in additive blending.
 // Test the actual WebGL composite over two opaque clears as well.
 function drawClear(level){
   const c=level/255;
   renderer.render({container:stage,clear:true,clearColor:[c,c,c,level?1:0]});
   gl.readPixels(0,0,192,192,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   if(pixels[0]!==level||pixels[3]!== (level?255:0))throw Error("unexpected clear "+level+" "+pixels.slice(0,4));
 }
 function inspectLayer(anim,id){
   const stats=alpha[id]={frames:0,visible:0,black:0,fringe:0};
   const base=new Uint8Array(pixels.length);
   for(let f=0;f<=anim.end;f++){
     anim.t=(f+.001)*1000/anim.data.fps;anim.update(0);
     const b=anim.view.getLocalBounds();
     const scale=Math.min(1,176/Math.max(1,b.width,b.height));
     stage.scale.set(scale);
     stage.position.set(96-(b.x+b.width/2)*scale,96-(b.y+b.height/2)*scale);
     drawClear(0);base.set(pixels);stats.frames++;
     let drawn=0;
     for(let j=3;j<base.length;j+=4)if(base[j])drawn++;
     if(drawn)stats.visible++;
     for(const bg of [48,232]){
       drawClear(bg);
       let black=0,fringe=0;
       for(let j=0;j<base.length;j+=4){
         const a=base[j+3];
         if(!a)continue;
         const peak=Math.max(pixels[j],pixels[j+1],pixels[j+2]);
         if(peak<=24)black++;
         // Dark art is valid. Black covering the fitted viewport corners is not.
         const x=(j/4)%192,y=Math.floor(j/768);
         if(bg===232&&peak<=24&&(x<12||x>=180)&&(y<12||y>=180))throw Error(id+" dark corner frame "+f);
         if(a>=24&&a<250&&peak<bg-8&&Math.max(base[j],base[j+1],base[j+2])<=a*.10)fringe++;
       }
       stats.black=Math.max(stats.black,black);
       stats.fringe=Math.max(stats.fringe,fringe);
     }
   }
   stage.position.set(96,96);stage.scale.set(.46);anim.t=0;anim.update(0);
 }
 const monster=new Map();
 for(const key of Object.keys(survivorMobImpactFx))monster.set(survivorMobImpactId(key),[key]);
 for(const element of [...Object.keys(survivorSkillFx),"neutral"])monster.set(survivorMobImpactId("generic",element),["generic",element]);
 const keys=[...assets];
 for(let i=0;i<keys.length;i+=12){
   await Promise.all(keys.slice(i,i+12).map(async id=>{
     await survivorPrepareArt(id);
     if(re.strs.has(id)){re.str(id);await re.strs.get(id).loading}
     else await re.loadSheets([id]);
   }));
   for(const id of keys.slice(i,i+12)){
     let anim;
     try{
       const game={fxRoom:()=>true,addFx:fx=>anim=fx};
       const target={x:0,y:0};
       if(monster.has(id)){
         const [key,element]=monster.get(id);
         survivorMobCue(game,key,target,element);
       }else svCorePlayImpact(game,target,id);
       if(!anim)throw Error("no animation");
       stage.addChild(anim.view);
       if(checkAlpha&&alphaIds.has(id))inspectLayer(anim,id);
       const hashes=new Set();
       let visible=0;
       for(let n=0;n<90;n++){
         const done=anim.update(n?33:1);
         renderer.render(stage);
         gl.readPixels(0,0,192,192,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
         let hash=0,count=0;
         for(let j=0;j<pixels.length;j+=4){
           if(!(pixels[j]|pixels[j+1]|pixels[j+2]|pixels[j+3]))continue;
           count++;hash=(Math.imul(hash,31)+pixels[j]+pixels[j+1]*3+pixels[j+2]*7+pixels[j+3]*11+j)|0;
         }
         if(count){visible++;hashes.add(hash)}
         if(done||hashes.size>=3)break;
       }
       frames[id]={visible,distinct:hashes.size,monster:monster.has(id)};
     }catch(e){frames[id]={error:String(e)}}
     finally{anim?.view.destroy({children:true})}
   }
 }
 const map=await (await fetch("assets/"+re.manifest.maps.endless)).json();
 const collision="assets/maps/endless/"+map.collision.file;
 const mask=new Uint8Array(await (await (re.readMapFile?re.readMapFile(collision):fetch(collision))).arrayBuffer());
 re.maps.set(pt.prontera.map,{...map,walk:{...map.collision,mask},warps:[],fires:[],lights:[],name:"endless",ambient:null});
 const dirs=Array.from({length:8},()=>Array(128).fill(Mn.EMPTY));
 const sheet={loaded:true,textures:[Mn.EMPTY],frames:[],action:()=>({delay:100,dirs,sounds:{}})};
 const getSheet=re.sheet.bind(re);
 re.sheet=id=>id?.startsWith?.("fx_")?getSheet(id):sheet;
 re.sheetInfo=()=>sheet;re.loadSheets=async()=>{};Is.prototype.setStageMood=()=>{};
 const emitted=window.emitted={};
 const cast=survivorUpperCast,add=Is.prototype.addFx;
 let current;
 survivorUpperCast=function(g,w,s,aim){
   const previous=current;current=s.key;
   try{return cast(g,w,s,aim)}finally{current=previous}
 };
 // Count target cues per strike, including delayed ticks of that strike.
 const strike=upperStrike,impact=survivorUpperImpact;
 let pending,scheduledDelay;
 upperStrike=function(g,w,s,...args){
   const parent=pending;
   pending={id:hitSegments[s.key],seen:new WeakSet()};
   try{return strike(g,w,s,...args)}finally{pending=parent}
 };
 survivorUpperImpact=function(g,target,id,ground){
   if(pending&&id==="str_gn_cartcannon_2"){
     if(pending.exploded)throw Error("duplicate cannon explosion");
     pending.exploded=true;
   }
   if(pending?.id===id&&id){
     if(pending.seen.has(target))throw Error("duplicate target effect "+id);
     pending.seen.add(target);
   }
   if((id==="str_abc_chain_reaction_shot_2"||id==="str_abc_chasing_shot_1")&&
      scheduledDelay!==.09&&scheduledDelay!==.18)throw Error("secondary hit "+id+" "+scheduledDelay);
   if(id==="str_wl_comet_1"&&scheduledDelay!==.5)throw Error("comet explosion timing "+scheduledDelay);
   if(id==="str_wl_hellinferno_1"&&scheduledDelay!==.09)throw Error("inferno second hit "+scheduledDelay);
   const before=g.fx?.length;
   const result=impact(g,target,id,ground);
   if(ground&&g.fx?.length===before+2){
     const main=g.fx[before],ring=g.fx[before+1];
     if(names.get(ring.data)!==ground||ring.upright!==false||
       ring.view.parent.getChildIndex(ring.view)>=main.view.parent.getChildIndex(main.view))
       throw Error("wrong ground layer "+ground);
   }
   return result;
 };
 const schedule=Is.prototype.schedule,attack=survivorRenewalAttack;
 Is.prototype.schedule=function(delay,callback,...args){
   const key=current,scheduledStrike=pending;
   if(!key)return schedule.call(this,delay,callback,...args);
   return schedule.call(this,delay,(...values)=>{
     const previous=current,parent=pending,outerDelay=scheduledDelay;
     current=key;pending=scheduledStrike;scheduledDelay=delay;
     try{return callback(...values)}finally{current=previous;pending=parent;scheduledDelay=outerDelay}
   },...args);
 };
 survivorRenewalAttack=function(g,w,s,...args){
   const previous=current;current=s.key;
   try{return attack(g,w,s,...args)}finally{current=previous}
 };
 const select=survivorSelectAttackElement;
 survivorSelectAttackElement=function(g,mode,element){
   const previous=current;
   if(mode==="fist"||mode==="fragment")current=mode==="fist"?"SO_SPELLFIST":"NW_GRENADE_FRAGMENT";
   try{return select(g,mode,element)}finally{current=previous}
 };
 const names=new Map([...re.strs].map(([k,v])=>[v.data,k]));
 // Verify authored clock directions with a rotated camera and both breath types.
 const origin={x:0,y:0},camera={project:(x,y)=>({x:-y,y:x})};
 const sample={player:origin,world3d:camera,fx:[],fxLayer:stage,time:0,fxRoom:()=>true,
   addFx(a){this.fx.push(a);stage.addChild(a.view)}};
 function clearSample(){for(const a of sample.fx.splice(0))a.view.destroy({children:true})}
 for(const [i,[x,y]] of [[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]].entries()){
   const target={x:y,y:-x};
   for(const [key,index] of Object.entries({LG_CANNONSPEAR:i,LG_OVERBRAND:i+1,
     LG_BANISHINGPOINT:[0,1,1,1,2,2,3,0][i],RK_WINDCUTTER:[2,3,3,3,2,2,3,2][i],
     GC_CROSSRIPPERSLASHER:(i+1)%8+1,RA_AIMEDBOLT:i%2?null:i/2+1,
     RK_DRAGONBREATH:i%2?null:i/2+1,RK_DRAGONBREATH_WATER:i%2?null:i/2+1})){
     const id=survivorClockArt(sample,key,origin,target);
     if(id!==(index==null?undefined:"str_"+key.toLowerCase()+"_"+index)||id&&!frames[id]?.visible)
       throw Error("wrong direction "+key+" "+i);
   }
   survivorMobCue(sample,"NPC_DRAGONBREATH",target,"fire",origin);
   if(sample.fx.length!==(i%2?2:3)||!(i%2)&&names.get(sample.fx[2].data)!=="str_rk_dragonbreath_"+(i/2+1))
     throw Error("monster breath "+i);
   clearSample();
   survivorDirectedArrow(sample,{x:y*260,y:-x*260},"str_sc_triangleshot_1");
   const arrow=sample.fx[0];
   if(arrow.update(Math.hypot(x,y)*50)||Math.abs(arrow.anchor.x-y*130)>1e-5||
      Math.abs(arrow.anchor.y+x*130)>1e-5||Math.abs(arrow.view.rotation-Math.atan2(y,x))>1e-5||
      !arrow.update(200)||arrow.anchor.x!==y*260||arrow.anchor.y!==-x*260)throw Error("arrow flight "+i);
   clearSample();
 }
 for(const [key,stack,max,offset] of [["GC_ROLLINGCUTTER","spin",10,0],["SHC_ETERNAL_SLASH","slash",5,1]]){
   for(let n=1;n<=max;n++){
     upperPush(sample,stack,Math.min(n,stack==="spin"?10:4),3);
     survivorStackCue(sample,key,stack,n);
     const a=sample.fx.at(-1),id="str_"+key.toLowerCase()+"_"+(n+offset);
     if(names.get(a?.data)!==id||a.anchor!==origin||a.update(17)||!frames[id]?.visible||
        n>1&&!sample.fx.at(-2).update(17))throw Error("stack "+id);
   }
   sample.time+=3;
   if(!sample.fx.at(-1).update(17))throw Error("stack expired "+key);
   clearSample();
 }
 for(const side of [-1,1]){
   const id=survivorRadiantArt(sample,{x:0,y:-side});
   if(id!=="str_ig_radiant_spear_"+(side>0?1:0))throw Error("spear side");
 }
 let orbit=true;
 const began=sample.time;
 survivorKnifeOrbit(sample,()=>orbit);
 if(sample.fx.length!==4)throw Error("orbit layers");
 for(const elapsed of [0,.3,.7,1.7,301]){
   sample.time=began+elapsed;
   for(const [i,a] of sample.fx.entries()){
     const expired=a.update(16);
     if(a.anchor!==origin||expired!==(i%2===0&&elapsed>=.7)||a.view.visible!==(i%2===0?elapsed<.7:elapsed>=.7))
       throw Error("orbit phase "+elapsed+" "+i);
   }
 }
 orbit=false;
 if(!sample.fx.every(a=>a.update(0)))throw Error("stale orbit");
 clearSample();
 for(let rank=1;rank<=5;rank++){
   const id=survivorUpperArt(survivorRenewal.ro_dk_stormslash,sample,rank);
   if(id!=="str_dk_stormslash_"+(rank-1)||re.strs.get(id).data.layers.length!==4*rank)throw Error("slash count "+rank);
 }
 for(const key of ["IG_HOLY_SHIELD","WH_CALAMITYGALE"]){
   const s=survivorRenewal[survivorUpperData[key].id],id=survivorUpperArt(s),entry={until:Infinity};
   sample.survivorRenewalBuffs=new Map([[s.id,entry]]);
   let fire;
   sample.schedule=(seconds,cb)=>{
     const data=re.strs.get(id).data;
     if(seconds!==data.maxKey/data.fps)throw Error("wrong loop time "+key);
     fire=cb;
   };
   const loop=survivorVariantArt(key).loop;
   survivorBuffLoop(sample,s,id,loop);
   sample.survivorRenewalBuffs.clear();fire();
   if(sample.fx.length)throw Error("cancelled loop "+key);
   sample.survivorRenewalBuffs.set(s.id,entry);
   survivorBuffLoop(sample,s,id,loop);fire();
   const effect=sample.fx[0];
   if(effect?.anchor!==origin||effect.update(16))throw Error("buff start "+key);
   sample.time+=300;
   if(effect.update(16))throw Error("expired permanent "+key);
   sample.survivorRenewalBuffs.set(s.id,{until:Infinity});
   if(!effect.update(16))throw Error("stale buff "+key);
   clearSample();
 }
 window.extraVisualCases=(g,e,key)=>{
   const previous=current;current=key;
   try{
     if(key==="IG_HOLY_SHIELD"||key==="WH_CALAMITYGALE"){
       // Isolate this entry buff. Unrelated auto-casts could start just
       // before the fixture is disposed, leaving their cast windows open.
       const weapons=g.weapons.splice(0);
       try{for(let i=0;i<65;i++)g.tick(1/30)}
       finally{g.weapons.push(...weapons)}
     }
     if(key==="AG_DESTRUCTIVE_HURRICANE")(g.stats.ext.upper??={}).climax=1;
     if(key==="DK_SERVANTWEAPON"){
       g.rebuildGrid();
       upperFollowUp(g,e,{src:g.basicAttack},1);
       for(let i=0;i<7;i++)g.tick(1/30);
     }
     if(key==="ABC_FROM_THE_ABYSS"){
       const count=g.fx.length;
       if(upperSpendAbyssOrb(g,5,()=>1)||g.fx.length!==count)throw Error("failed orb roll");
       if(!upperSpendAbyssOrb(g,5,()=>0))throw Error("orb spend");
       g.abyssPool.next=g.time;
       upperSpendAbyssOrb(g,5,()=>1);
     }
   }finally{current=previous}
 };
 const startCast=survivorStartCastArt;
 const judex={id:survivorUpperData.AB_JUDEX.id,casting:{st:{progress:0},total:2,left:2}};
 if(!startCast(sample,judex)||sample.fx.length!==4)throw Error("Judex phases");
 for(const elapsed of [0,.5,.7,1,1.9]){
   judex.casting.st.progress=elapsed/2;
   judex.casting.left=2-elapsed;
   for(const [i,a] of sample.fx.entries()){
     if(a.update(0)||a.view.visible!==(i<2?elapsed<.7:elapsed>=.7))throw Error("Judex phase "+elapsed);
   }
 }
 judex.casting=null;
 if(!sample.fx.every(a=>a.update(0)))throw Error("Judex cancelled");
 clearSample();
 survivorStartCastArt=function(g,w){
   const c=castChecks[survivorRenewal[w.id]?.key];
   if(!c)return startCast(g,w);
   c.starts++;
   const count=g.fx.length,active=w.casting;
   if(!active||active.st.done||active.left<=0)throw Error("cast outside window "+w.id);
   if(!startCast(g,w))return false;
   const fx=g.fx[count],update=fx.update;
   if(names.get(fx.data)!==c.cast||fx.anchor!==(survivorRenewal[w.id].key==="RA_AIMEDBOLT"?active.st.aim.e:g.player))throw Error("wrong cast "+w.id);
   if(survivorRenewal[w.id].key==="WL_CHAINLIGHTNING"){
     const marker=g.fx[count+2];
     if(names.get(marker?.data)!=="str_wl_chainlightning_0"||marker.anchor!==active.st.aim.e)
       throw Error("missing chain lock");
   }
   if(c.cast==="str_wl_comet_2"&&names.get(g.fx[count+2]?.data)!=="str_wl_comet_5")throw Error("comet rune");
   if(c.cast==="str_wl_hellinferno_4"&&fx.upright!==false)throw Error("inferno ground");
   c.played++;
   fx.update=ms=>{
     const done=update(ms);
     if(done!==(active.st.done||w.casting!==active||active.left<=0||!!g.player.dead))throw Error("cast end "+w.id);
     if(done)c.ended++;
     return done;
   };
   return true;
 };
 // Exercise short, interrupted and fully reduced casts even when the test
 // loadout has instant cast, without mutating any combat timers.
 for(const [key,c] of Object.entries(castChecks)){
   const player={x:0,y:0},w={id:survivorUpperData[key].id},fx=[];
   const game={player,fxRoom:()=>true,addFx:a=>{fx.push(a);stage.addChild(a.view)}};
   if(startCast(game,w))throw Error("instant cast "+key);
   const chain=key==="WL_CHAINLIGHTNING";
   const lock=key==="RA_AIMEDBOLT"||chain?{x:0,y:0}:player;
   w.casting={st:{progress:0,aim:{e:lock}},left:.1,total:.1};
   if(startCast({...game,fxRoom:optional=>!optional},w))throw Error("low quality "+key);
   if(!startCast(game,w)||fx.length!==((chain||key==="WL_COMET")?3:c.bottom?2:1))throw Error("cast layers "+key);
   if(c.bottom&&(stage.children[0]!==fx[1].view||names.get(fx[1].data)!==c.bottom||fx[1].upright!==false))throw Error("cast order "+key);
   const poses=new Set();
   for(const progress of [0,.25,.5,.75,.99]){
     w.casting.st.progress=progress;w.casting.left=.1*(1-progress);
     if(fx.some((a,i)=>a.update(33)||a.anchor!==(i===(chain?2:0)?lock:player)))throw Error("early cast end "+key);
     poses.add(fx[0].t);
     const t=fx[0].t;fx[0].update(999);
     if(t!==fx[0].t)throw Error("cast advanced while paused "+key);
     renderer.render(stage);
     gl.readPixels(0,0,192,192,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(pixels.some((x,i)=>i%4===3&&x))c.pixels++;
   }
   if(poses.size<2)throw Error("static cast "+key);
   if(lock!==player){
     const marker=fx[chain?2:0];
     lock.dead=true;marker.update(0);
     if(marker.view.alpha!==0)throw Error("dead lock");
     const replacement=w.casting.st.aim.e={x:7,y:9};marker.update(0);
     if(marker.anchor!==replacement||marker.view.alpha!==1)throw Error("retarget");
   }
   for(const state of [{left:0},{st:{done:true}},{replaced:true}]){
     const original=w.casting;Object.assign(original,{left:.1,st:{done:false}},state);
     if(state.replaced)w.casting=null;
     if(!fx.every(a=>a.update(0)))throw Error("stale cast "+key);
     w.casting=original;
   }
   for(const a of fx)a.view.destroy({children:true});
   c.timing=true;
 }
 Is.prototype.addFx=function(anim){
   const fx=names.get(anim?.data);
   if(current&&fx&&fx!=="fx_crit")(emitted[current]??={})[fx]=true;
   return add.call(this,anim);
 };
 const fireballSheet=re.sheet("fx_fireball"),arrowSheet=re.sheet("fx_arrow");
 const textureIds=new Map([...re.fxTextures].map(([id,tex])=>[tex,id]));
 const native={},projectiles={},fields={};
 const cases={star_gladiator:["ro_sj_flashkick","ro_sj_fullmoonkick","ro_sj_newmoonkick","ro_sj_solarburst","ro_sj_prominencekick","ro_sj_fallingstar"],
   mage:["safety_wall","fire_wall","ro_mg_fireball","frost_diver","coldbolt","firebolt","soul_strike"],thief:["throw_stone"],ninja:["shuriken","kunai","huuma"],taekwon:["sprint"],knight:["auto_counter","spear_boomerang"],wizard:["earth_spike","heavens_drive","storm_gust","frost_nova","ro_wz_icewall","ro_wz_quagmire","lord_of_vermilion"],
   archer:["double_strafe","arrow_repel","arrow_shower"],dancer:["ro_dc_throwarrow"],
   crusader:["holy_cross","grand_cross"],
   hunter:["phantasmic_arrow","ro_ht_landmine","ro_ht_blastmine","claymore_trap","blitz_beat","ro_sn_falconassault"],
   priest:["sanctuary"],monk:["call_spirits","ro_mo_bodyrelocation"],assassin:["venom_dust","ro_as_splasher"],
   alchemist:["summon_flora","call_homunculus"],soul_linker:["kaizel","kaahi","kaupe"]};
 for(const [job,skills] of Object.entries(cases))for(const id of skills){
   const s=survivorRenewal[id],rank=s.rank,key=s.key,info=native[key]={fx:[],views:[]};
   let g;
   try{
     const c={...OI(job,true),job,level:99,jobLevel:50,roSkills:{[id]:rank}};
     if(job==="star_gladiator"){c.emperor=true;c.level=200;c.jobLevel=70}
     survivorEquipPreviewWeapons(c,[id]);
     const load=yg(c),app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
     g=new Is(app,Oc(c),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
     g.charExp=new Iw(c);g.spawnHold=true;g.god=true;g.walk.walkable=g.walk.lineClear=()=>true;
     g.hp=Math.max(1,g.stats.maxHp*.25);
     const e=g.spawnEnemy("lunatic",g.mobHp,false,{x:g.player.x+(job==="star_gladiator"?20:96),y:g.player.y});
     e.hp=e.maxHp=1e7;g.rebuildGrid();
     const w=id==="ro_mo_bodyrelocation"?{}:g.weapons.find(w=>w.id===id)??we[id].create();
     w.survivorBaseRank=rank;w.survivorCastRank=rank;w.timer=0;
     g.weapons=[w];
     g.stats.ext.renewalFalconry=true;
     const views=new Set(),seen=new Set();
     const sample=()=>{
       for(const v of views){
         if(!v||v.destroyed||!v.visible)continue;
         const parent=v.parent,index=parent?.getChildIndex(v);
         const b=v.getLocalBounds();
         stage.position.set(96-(v.x+(b.x+b.width/2)*v.scale.x)*.46,96-(v.y+(b.y+b.height/2)*v.scale.y)*.46);
         stage.addChild(v);
         try{
           renderer.render(stage);
           gl.readPixels(0,0,192,192,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
           let hash=0;
           for(let j=3;j<pixels.length;j+=4)if(pixels[j])hash=(hash*31+j+pixels[j])|0;
           if(hash)seen.add(hash);
         }finally{stage.removeChild(v);if(parent)parent.addChildAt(v,index)}
       }
     };
     const log=anim=>{
       if(anim.view)views.add(anim.view);
       const sprite=anim.view?.children?.[0];
       const name=names.get(anim?.data)??textureIds.get(sprite?.texture)??(sprite&&fireballSheet&&Object.values(sprite).includes(fireballSheet)?"fx_fireball":sprite&&arrowSheet&&Object.values(sprite).includes(arrowSheet)?"fx_arrow":null);
       if(name&&!info.fx.includes(name))info.fx.push(name);
       if(anim?.view&&!info.views.includes(anim.constructor.name))info.views.push(anim.constructor.name);
     };
     let recording=true;
     const insert=g.fxLayer.addChildAt.bind(g.fxLayer);
     g.fxLayer.addChildAt=(v,n)=>{if(recording)views.add(v);return insert(v,n)};
     const later=g.schedule.bind(g);
     g.schedule=(delay,fn,...args)=>recording?later(delay,(...values)=>{
       const old=recording;recording=true;
       try{return fn(...values)}finally{recording=old}
     },...args):later(delay,fn,...args);
     g.addFx=anim=>{if(recording)log(anim);return add.call(g,anim)};
     if(id==="ro_mo_bodyrelocation"){g.weapons=[];g.loadout.survivorRelocation=true;g.player.facingX=1;g.player.facingY=0;info.ok=survivorManualRelocation(g)}
     else if(job==="star_gladiator"){
       const aim={kind:"enemy",e,all:[e]};
       if(key==="SJ_FALLINGSTAR"){
         if(!g.stats.ext.sjFalling)w.fire(g,aim);
         const flash=we.ro_sj_flashkick.create();
         flash.survivorBaseRank=flash.survivorCastRank=5;
         flash.fire(g,aim);
         if(!(e.sjStarUntil>g.time))throw Error("unmarked target");
         survivorFallingStar(g,e,{src:g.basicAttack},100,()=>0);
         info.ok=info.fx.includes("str_sj_fallingstar_0");
       }else info.ok=w.fire(g,aim);
     }
     else if(id==="auto_counter"){w.onPlayerHit(g,e);info.ok=true}
     else if(["ro_ht_landmine","ro_ht_blastmine","claymore_trap"].includes(id)){
       const point={x:g.player.x+64,y:g.player.y};
       info.ok=survivorPlaceHunterTrap(g,w,s,point,rank);
       Object.assign(e,point);g.rebuildGrid();
     }else info.ok=w.fire(g,w.aim?.(g)??{kind:"enemy",e});
     recording=false;w.timer=id==="call_spirits"?0:1e8;
     for(let i=0;i<240;i++){
       if(w.orbs)for(const orb of w.orbs)views.add(orb);
       if(w.holder)views.add(w.holder);
       if(i<10||i%10===0)sample();
       g.tick(1/30);info.distinct=seen.size;
     }
     if(id==="fire_wall"){
       for(const [id,cast,count] of [
         ["fire_wall",survivorRenewalFirewall,3],["ro_nj_kaensin",survivorCrimsonFireFormation,24],
         ["ro_wz_quagmire",survivorQuagmireCast,1],["venom_dust",survivorPoisonFireField,1],
         ["demonstration",survivorPoisonFireField,1]
       ]){
         const skill=survivorRenewal[id],rank=skill.rank,effects=[];
         const weapon={id,rank,survivorBaseRank:rank,reach:()=>400,mod:()=>({dmg:0})};
         const battle={time:0,player:{x:0,y:0},stats:{atk:100,matk:100},schedule(){},
           enemiesInRadius:()=>[],fxRoom:()=>true,addFx:fx=>effects.push(fx)};
         const target={x:96,y:0,def:{id:"lunatic"}};
         if(!cast(battle,weapon,skill,id==="ro_nj_kaensin"?rank:target,rank)||effects.length!==count)
           throw Error(id+" field count "+effects.length);
         const seconds=survivorRenewalValue(skill.duration,rank)/1000;
         fields[id]=[];
         for(const time of [.01,seconds/2,seconds-.03]){
           battle.time=time;
           for(const fx of effects){
             views.clear();views.add(fx.view);seen.clear();
             // Wall-clock ticks must not fade the field while simulation is paused.
             if(fx.update(seconds*1000)||fx.view.alpha<.99)throw Error(id+" early fade at "+time);
             sample();
             if(!seen.size)throw Error(id+" invisible at "+time);
           }
           fields[id].push(time);
         }
         battle.time=seconds;
         for(const fx of effects){
           if(!fx.update(0))throw Error(id+" field leaked");
           fx.view.destroy({children:true});
         }
       }
       // Sample markers after the one-shot STR would have ended and before cleanup.
       for(const [label,key,art,seconds] of [
         ["disarm","HT_FREEZINGTRAP","str_dust",30],["remove","WZ_FIREPILLAR","str_firehit",30],
         ["expire","MG_FIREWALL","str_firewall1",1.8],["mvpWall","MG_FIREWALL","str_firewall1",.78],
         ["death","WZ_FIREPILLAR","str_firehit",30],["bottle","AM_DEMONSTRATION","str_firewall1",5]
       ]){
         views.clear();
         const caster={x:256,y:256},point={x:352,y:256},effects=[];
         const battle={world3d:{scene:new window.frostTest.Scene()},player:{x:0,y:0},time:0,
           schedule(){},fxRoom:()=>true,addFx:fx=>{effects.push(fx);views.add(fx.view)}};
         const row={key,level:10,duration:30000};
         if(label==="mvpWall")survivorMvpExtra(battle,caster,{...row,extra:{element:"Fire",area:1}},point,null,()=>{},null,()=>true,500,()=>{});
         else if(label==="bottle")survivorMobFieldFx(battle,caster,point,art,seconds);
         else survivorMobResolve(battle,caster,row,null,point,()=>.5);
         const fx=effects[0];
         if(effects.length!==1||names.get(fx.data)!==art)throw Error(label+" marker "+effects.length);
         fields[label]=[];
         for(const time of [.01,seconds/2,seconds-.03]){
           battle.time=time;seen.clear();
           if(fx.update(16))throw Error(label+" ended early");
           sample();
           if(!seen.size)throw Error(label+" invisible at "+time);
           fields[label].push(time);
         }
         if(label==="disarm")battle.survivorHunterTraps[0].survivorDisarmed=true;
         else if(label==="remove")battle.mobFirePillars.pop();
         else if(label==="death")caster.dead=true;
         else battle.time=seconds+.001;
         if(!fx.update(16))throw Error(label+" marker leaked");
         fx.view.destroy({children:true});
       }
       for(const skill of ["TF_THROWSTONE","KN_SPEARBOOMERANG","MG_FIREBOLT","MG_COLDBOLT","MG_FROSTDIVER","WZ_FROSTNOVA","WZ_STORMGUST","NPC_STORMGUST2","MG_FIREBALL","MG_SOULSTRIKE","AC_DOUBLE","DC_THROWARROW","AC_CHARGEARROW","AC_SHOWER"]){
         const launched=[];
         views.clear();seen.clear();
         g.addFx=fx=>{launched.push(fx);views.add(fx.view)};
         const previous=g.world3d.scene;
         let ice,camera;
         const groundIce=["WZ_FROSTNOVA","WZ_STORMGUST","NPC_STORMGUST2"].includes(skill);
         if(skill==="MG_FROSTDIVER"||groundIce){
           const {Renderer,Camera,Scene}=window.frostTest;
           ice=new Renderer({alpha:true});ice.setSize(192,192);
           camera=new Camera(-100,100,100,-100,1,600);
           camera.position.set(g.player.x+48,100,g.player.y+200);
           camera.lookAt(g.player.x+48,24,g.player.y);
           g.world3d.scene=new Scene();
         }
         const arrow=["AC_DOUBLE","AC_CHARGEARROW","DC_THROWARROW"].includes(skill);
         // Both points lie outside the old arena bounds.
         const fixedFlight=arrow||skill==="MG_FIREBALL"||skill==="KN_SPEARBOOMERANG";
         const from=fixedFlight?{x:9200,y:8800}:e,to=fixedFlight?{x:8900,y:8900}:g.player;
         if(groundIce){
           // A missed area cast must still draw its ice, without a hit effect.
           const scene={world3d:g.world3d,player:{x:0,y:0},time:0,fxRoom:()=>true,addFx:g.addFx};
           survivorMobResolve(scene,from,{key:skill,area:5,target:skill==="WZ_FROSTNOVA"?"self":"target",duration:450},null,to,()=>0);
         }else survivorMobProjectile(g,from,skill,to);
         if(skill==="MG_SOULSTRIKE"?launched.length<1:launched.length!==(skill==="AC_DOUBLE"?2:1))
           throw Error(skill+" projectile count "+launched.length);
         const scales=new Set(),starts=[];
         let finished=false;
         for(const fx of launched){
         seen.clear();finished=false;
         const positions=new Set();
         for(const view of views)view.visible=view===fx.view;
         for(let i=0;i<65&&!finished;i++){
           finished=fx.update(30);
           if(fixedFlight&&!finished&&fx.view.children[0]?.visible){
             if(!positions.size)starts.push(i*30);
             positions.add(fx.anchor.x+","+fx.anchor.y);
           }
           if(fx.crystals){
             if(!finished&&fx.group.parent!==g.world3d.scene)throw Error(skill+" detached");
             scales.add(fx.crystals[0].m.scale.x);
             if(i%4===0||finished){
               ice.render(g.world3d.scene,camera);
               const ctx=ice.getContext();
               ctx.readPixels(0,0,192,192,ctx.RGBA,ctx.UNSIGNED_BYTE,pixels);
               const coverage=pixels.reduce((n,v,j)=>n+Number(j%4===3&&v>0),0);
               if(finished&&coverage)throw Error("ice crystals left on screen");
               if(coverage)seen.add(coverage);
             }
           }else sample();
         }
         if(!finished||!seen.size)throw Error(skill+" did not render or finish");
         if(fixedFlight&&(positions.size<2||Math.hypot(fx.anchor.x-to.x,fx.anchor.y-to.y)>.01))
           throw Error(skill+" missing movement or incorrect endpoint");
         projectiles[skill]={count:launched.length,visibleFrames:seen.size,crystalScales:scales.size,finished,starts};
         }
         if(skill==="AC_DOUBLE"&&!(starts[1]>starts[0]))throw Error("arrows launched together");
         for(const fx of launched)fx.view.destroy({children:true});
         if(ice){ice.dispose();g.world3d.scene=previous}
       }
     }
   }catch(e){info.error=String(e)}finally{g?.destroy()}
 }
 const mobCasts={};
 for(const [key,id] of Object.entries(survivorMobImpactFx)){
   if(!re.manifest.advancedEffects[id])continue;
   survivorMobCue({fxRoom:()=>true,addFx:anim=>{
     mobCasts[key]=names.get(anim.data);anim.view.destroy({children:true});
   }},key,{x:0,y:0});
   if(mobCasts[key]!==id)throw Error("missing monster effect "+key);
   const layer=bottoms[id];
   if(!layer)continue;
   for(const low of [false,true]){
     const fx=[],fxLayer=new be;
     survivorMobCue({fx,fxLayer,fxRoom:optional=>!(low&&optional),addFx:anim=>{
       fx.push(anim);fxLayer.addChild(anim.view);
     }},key,{x:0,y:0});
     if(fx.length!==(low?1:2)||names.get(fx[0].data)!==id||!low&&(
       names.get(fx[1].data)!==layer||fx[1].upright!==false||fxLayer.children[0]!==fx[1].view))
       throw Error("monster ground layer "+key);
     fxLayer.destroy({children:true});
   }
   mobCasts[key+"_BOTTOM"]=layer;
 }
 survivorMobCue({fxRoom:()=>true,addFx:anim=>{
   mobCasts.NPC_RAYOFGENESIS_HIT=names.get(anim.data);anim.view.destroy({children:true});
 }}, "NPC_RAYOFGENESIS",{x:0,y:0},"holy");
 return {frames,bySkill,hitSegments,native,mobCasts,projectiles,fields,bottoms,alpha};
}
