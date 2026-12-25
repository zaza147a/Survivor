import {zenyAvailable,spendZeny} from "./survivor-solo-controls.mjs";
// TW names: OpenKore tables/twRO/items.txt blob 3a7bd88c8cd3f3f443abf43570940a976952adeb.
// Include Renewal Sealed Drake (#4496). No Japanese variants or duplicate bound cards.
export const sealedCost=200;
// twRO iteminfo_new.lua 440c8d5. Keep cards without a usable positive effect in the album.
const sealedLocked={
  4483:"本作未使用 SP，無法吸收 SP。",
  4484:"本作未消耗魔力礦石或 SP。",
  4489:"本作無技能 SP 消耗。",
  4496:"尚未查到可核對的台服效果。",
  4498:"沒有香蕉掉落、香蕉治療及 SP 機制，避免只套用 HP 懲罰。",
  4502:"怪物沒有可破壞的武器與防具。",
  4504:"本作沒有受擊行走延遲，無法實作無限霸體的主要效果。",
  300197:"本作未使用 SP，無法用 HP 轉換 SP。",
  300198:"本作未使用 SP，無法回復 SP。",
  300199:"怪物沒有可破壞的鎧甲與武器。"
};
export const sealedPool=Object.freeze([
  [4480, "封印齊爾-D-01卡片"],
  [4481, "封印水晶龍卡片"],
  [4482, "封印闇●劍士賽尼亞卡片"],
  [4483, "封印德古拉伯爵卡片"],
  [4484, "封印蜂后卡片"],
  [4485, "封印幽暗夢魘卡片"],
  [4486, "封印貝雷傑卡片"],
  [4487, "封印伊夫利特卡片"],
  [4488, "封印黑暗之王卡片"],
  [4489, "封印法老王卡片"],
  [4490, "封印月夜貓卡片"],
  [4491, "封印闇●神射手 迪文卡片"],
  [4492, "封印獸人英雄卡片"],
  [4493, "封印塔奧群卡卡片"],
  [4494, "封印烏龜將軍卡片"],
  [4495, "封印古埃及王卡片"],
  [4496, "封印海盜之王卡片"],
  [4497, "封印冰暴騎士卡片"],
  [4498, "封印嗒妮小姐卡片"],
  [4499, "封印元靈武士卡片"],
  [4500, "封印獸人酋長卡片"],
  [4501, "封印闇●神官 瑪嘉雷特卡片"],
  [4502, "封印闇●神工匠 哈沃得卡片"],
  [4503, "封印貝思波卡片"],
  [4504, "封印虎王卡片"],
  [4535, "封印巴基力 蘭特克力斯卡片"],
  [4536, "封印阿特羅斯卡片"],
  [4537, "封印皮里恩卡片"],
  [4538, "封印白素貞卡片"],
  [4539, "封印墮落大神官 悉潘卡片"],
  [4540, "封印死靈騎士卡片"],
  [4541, "封印闇●超魔導師 凱特莉娜卡片"],
  [4542, "封印迪塔勒泰晤勒斯卡片"],
  [4543, "封印卡崙卡片"],
  [4544, "封印墨蛇君卡片"],
  [27209, "封印女王甲蟲卡片"],
  [27210, "封印魔劍士 達納托斯的記憶卡片"],
  [27211, "封印巴風特卡片"],
  [27212, "封印蟻后卡片"],
  [27213, "封印闇●搞笑藝人 雅歐帕奇爾卡片"],
  [27214, "封印闇●智者 西里亞卡片"],
  [27215, "封印闇●武術宗師 陳理歐卡片"],
  [27216, "封印闇●創造者 普拉梅姆卡片"],
  [27217, "封印闇●神行太保 科迪卡片"],
  [27218, "封印闇●聖殿十字軍 蘭達卡片"],
  [27219, "封印闇●冷豔舞姬 特蘭提尼卡片"],
  [27220, "封印將軍大賢卡片"],
  [27221, "封印喬伊亞卡片"],
  [27222, "封印淘汰者傅立葉卡片"],
  [27224, "封印守護者卡德斯卡片"],
  [27225, "封印時間支配者卡片"],
  [300194, "封印劇毒凱美拉卡片"],
  [300195, "封印波伊塔塔卡片"],
  [300196, "封印憤怒月夜貓卡片"],
  [300197, "封印憤怒德古拉伯爵卡片"],
  [300198, "封印青冠龍卡片"],
  [300199, "封印蜘蛛戰車卡片"],
  [300200, "封印甦醒水晶龍卡片"],
  [300201, "封印汙染蜘蛛女王卡片"],
  [300202, "封印汙染黑暗之王卡片"],
  [300203, "封印堅硬穆希貝斯寇卡片"],
  [300204, "封印古代伍坦防禦者卡片"],
  [300205, "封印不祥烏龜將軍卡片"],
  [300206, "封印R-48-85-BESTIA卡片"],
  [300207, "封印光芒泰迪熊卡片"],
  [300208, "封印古代塔奧群卡卡片"],
  [300209, "封印滅絕古埃及王卡片"]
].map(([id,name])=>Object.freeze({id,name,active:!sealedLocked[id],reason:sealedLocked[id]})));

// Move only unlocked quantities. Validate sums before replacing either bag.
export function survivorMigrateSealed(wallet){
  const old=wallet.capsuleState?.sealedCollection;
  if(!old||!Object.keys(old).length)return false;
  let cards,collection;
  for(const p of sealedPool){
    if(!p.active||!old[p.id])continue;
    cards??={...wallet.cards};
    collection??={...old};
    cards[p.id]=sealedCount(sealedCount(cards[p.id]??0)+sealedCount(old[p.id]));
    delete collection[p.id];
  }
  if(!cards)return false;
  wallet.cards=cards;
  wallet.capsuleState={...wallet.capsuleState,sealedCollection:collection};
  return true;
}
// Use the Renewal MVP flag, the same criterion as mvpCardId.
// A shared card stays protected even when a normal monster also drops it.
export function survivorCardFamilies(monsters,items){
  const ordinary=new Set(),bosses=new Set(),sealed=new Set(sealedPool.map(p=>p.id));
  for(const m of Object.values(monsters)){

    for(const drop of [...(m.Drops??[]),...(m.MvpDrops??[])]){
      const item=items[drop.Item];
      if(item?.category!=="card"||sealed.has(item.Id))continue;
      const boss=m.Modes?.Mvp===true&&(!Object.hasOwn(m,"RaidCard")||m.RaidCard===item.Id);
      (boss||item.Id===27262?bosses:ordinary).add(item.Id);
    }
  }
  for(const id of bosses)ordinary.delete(id);
  return {ordinary,bosses,sealed};
}
export function ordinaryCardIds(monsters,items){
  return survivorCardFamilies(monsters,items).ordinary;
}
function sealedCount(n){
  if(!Number.isSafeInteger(n)||n<0)throw Error("卡片或碎片數量異常");
  return n;
}
export function recycleOrdinary(wallet,entries,allowed){
  if(!entries.length)throw Error("請先選擇卡片");
  const state={...wallet.capsuleState},cards={...wallet.cards},seen=new Set();
  let total=sealedCount(state.shards??0);
  for(const [id,n,expected] of entries){
    if(!allowed.has(id)||seen.has(id)||sealedPool.some(r=>r.id===id)||!sealedCount(n)||cards[id]!==expected||sealedCount(cards[id])<n)
      throw Error("卡片數量或種類有變，請重新選取");
    seen.add(id);
    total=sealedCount(total+n);
    if(!(cards[id]-=n))delete cards[id];
  }
  return {...wallet,cards,capsuleState:{...state,shards:total}};
}
export function drawSealed(wallet,random=Math.random){
  const state={...wallet.capsuleState};
  if(sealedCount(state.shards??0)<sealedCost)throw Error("卡片碎片不足");
  const roll=random();
  if(!(roll>=0&&roll<1))throw Error("抽取失敗");
  const prize=sealedPool[Math.floor(roll*sealedPool.length)];
  const cards={...wallet.cards};
  state.sealedCollection={...state.sealedCollection};
  const bag=prize.active?cards:state.sealedCollection;
  bag[prize.id]=sealedCount(sealedCount(bag[prize.id]??0)+1);
  state.shards-=sealedCost;
  return {prize,wallet:{...wallet,cards,capsuleState:state}};
}

export function sealedPierce(ctx,kind,key){
  return !!ctx?.sealedThanatos&&kind==="weapon"&&!["PA_SACRIFICE","CR_GRANDCROSS","NPC_GRANDDARKNESS","PA_SHIELDCHAIN","KO_HAPPOKUNAI","MO_INVESTIGATE","RL_MASS_SPIRAL"].includes(key);
}
export function recyclerPools(monsters,items,fieldMonsters,usable){
  const {bosses,sealed}=survivorCardFamilies(monsters,items);
  const mini=new Set(),field=new Set(),inputs=new Set();
  for(const m of Object.values(monsters)){
    const mvp=m.Modes?.Mvp===true;
    if(!mvp&&m.Class!=="Boss")continue;
    for(const drop of [...(m.Drops??[]),...(m.MvpDrops??[])]){
      const t=items[drop.Item];
      if(t?.category!=="card")continue;
      // Match mvpCardId. Raid bosses may also carry unrelated encounter cards.
      if(mvp){
        if(Object.hasOwn(m,"RaidCard")&&m.RaidCard!==t.Id)continue;
        if(!sealed.has(t.Id)&&usable(t.Id)){
          inputs.add(t.Id);
          if(fieldMonsters.has(m.Id))field.add(t.Id);
        }
        break;
      }
      if(sealed.has(t.Id)||!usable(t.Id))continue;
      if(!bosses.has(t.Id))mini.add(t.Id);
    }
  }
  // Fenrir also drops Dwigh. Only Fenrir's own card belongs to MVP exchange.
  const dwigh=items.Dy_Card;
  if(dwigh?.category==="card"&&usable(dwigh.Id)&&!inputs.has(dwigh.Id))mini.add(dwigh.Id);
  return {boss:[...mini],field:[...field],inputs};
}
export function recyclerDraw(w,pools,entries=null,rng=Math.random,target=null){
  const cards={...w.cards},state={...w.capsuleState},pool=entries===null?pools.boss:pools.field;
  if(!pool.length)throw Error("獎池沒有可抽取的卡片");
  if(entries===null){
    if(sealedCount(state.shards??0)<50)throw Error("卡片碎片不足");
    state.shards-=50;
  }else{
    let count=0;
    const seen=new Set();
    for(const [id,n,before] of entries){
      if(seen.has(id)||!pools.inputs.has(id)||!sealedCount(n)||before!==cards[id]||sealedCount(cards[id])<n)
        throw Error("卡片數量或種類有變，請重新選取");
      seen.add(id);count+=n;
      if(!(cards[id]-=n))delete cards[id];
    }
    if(count!==5)throw Error("請選擇剛好 5 張 MVP 卡");
  }
  const mvp=entries!==null;
  if(mvp&&!pool.includes(target))throw Error("請先選擇野外 MVP 大獎");
  const misses=mvp?sealedCount(state.mvpExchangeMisses??0):0;
  if(misses>4)throw Error("換抽保底紀錄異常");
  const pity=mvp&&misses===4;
  const roll=pity?0:rng();
  if(!(roll>=0&&roll<1))throw Error("抽取失敗");
  const jackpot=mvp&&(roll<.2||pool.length===1);
  const rest=mvp?pool.filter(id=>id!==target):pool;
  const index=Math.min(rest.length-1,Math.floor((mvp?(roll-.2)/.8:roll)*rest.length));
  const id=jackpot?target:rest[index];
  if(mvp){
    state.mvpExchangeMisses=jackpot?0:misses+1;
    state.mvpExchangeTarget=target;
  }
  cards[id]=sealedCount(sealedCount(cards[id]??0)+1);
  return {prize:{id,active:true,jackpot,pity},wallet:{...w,cards,capsuleState:state}};
}
export const vtCardIds=[300916,300931,300932,300930,300915,300933,300671];
export const vtCardPrice=200000000;
export function purchaseVtCard(w,id){
 if(!vtCardIds.includes(id))throw Error("沒有這張商品卡");
 const next={...w};
 if(!spendZeny(next,vtCardPrice))throw Error("Zeny 不足");
 const count=sealedCount(sealedCount(w.cards?.[id]??0)+1);
 return {...next,cards:{...w.cards,[id]:count}};
}
function sealedTown(){
 if(document.getElementById("sealed-shop"))return;
 const panel=document.createElement("dialog");
 panel.id="sealed-shop";
 panel.innerHTML=`<style>
 #sealed-shop{box-sizing:border-box;width:min(590px,96vw);max-height:90dvh;overflow:auto;overscroll-behavior:contain;border:1px solid #96add6;border-radius:18px;padding:clamp(12px,3vw,22px);color:#20375f;background:#f3f7ff;font:15px/1.5 system-ui;box-shadow:0 16px 46px #101f4555}
 #sealed-shop::backdrop{background:#10234c88}
 #sealed-shop [hidden]{display:none!important}
 #sealed-shop button,#sealed-shop input{font:inherit;color:#284473;background:white;border:1px solid #b2c6e7;border-radius:10px;padding:8px;min-height:40px;box-sizing:border-box}
 #sealed-shop button{cursor:pointer;font-weight:600}#sealed-shop button:disabled{opacity:.5;cursor:default}
 #sealed-shop header,#sealed-shop footer,#sealed-shop label,#sealed-shop .exchange{display:flex;align-items:center;justify-content:space-between;gap:8px}
 #sealed-shop header{font-size:20px;font-weight:750}#sealed-shop header button{font-size:14px}
 #sealed-shop nav{display:grid;grid-template-columns:repeat(4,1fr);background:#dfe9fd;gap:3px;border-radius:13px;padding:4px;margin:12px 0}
 #sealed-shop nav button{background:transparent;border:none;padding:8px 0;font-size:clamp(13px,3.6vw,15px)}
 #sealed-shop button[aria-pressed=true],#sealed-shop [data-draw],#sealed-shop [data-confirm]{background:#315fbe;color:white;border-color:#315fbe}
 #sealed-shop .exchange,#sealed-shop details,#sealed-shop [data-review]{background:white;border:1px solid #ccdaf1;border-radius:12px;padding:12px;margin:10px 0}
 #sealed-shop .exchange{flex-wrap:wrap}#sealed-shop [data-count]{font-size:18px;color:#254da1}
 #sealed-shop small{display:block;color:#546887;font-size:13px;margin:4px 0}
 #sealed-shop section{max-height:29dvh;overflow:auto;overscroll-behavior:contain}
 #sealed-shop summary{font-weight:700;cursor:pointer}#sealed-shop label{padding:6px 0;border-bottom:1px solid #dce6f5}
 #sealed-shop input{width:68px;flex:none}#sealed-shop footer{margin-top:10px}
 #sealed-shop .award{display:grid;grid-template-columns:46px minmax(0,1fr);gap:12px;align-items:center;padding:9px 0;border-bottom:1px solid #e2eaf8;overflow-wrap:anywhere}
 #sealed-shop .award img{width:100%;border-radius:6px;aspect-ratio:3/4;object-fit:contain}
 #sealed-shop [role=status]:not(:empty){padding:12px;background:#fff9eb;border:1px solid #efcf8e;border-radius:12px;color:#804b11}
 #sealed-shop [role=status] .award{grid-template-columns:min(24%,92px) minmax(0,1fr);border:none;padding:0}
 #sealed-shop [role=status] strong{font-size:17px}
 #sealed-shop [data-goal] footer{margin:0;flex-wrap:wrap}
 #sealed-shop [role=status]:has(.award) + [data-goal] [data-preview] .award{display:block;padding:0;font-size:14px}
 #sealed-shop [role=status]:has(.award) + [data-goal] [data-preview] .award :is(img,small,.award > div > div){display:none}
 #sealed-shop [data-goal]{margin-top:10px;padding:12px;background:linear-gradient(120deg,#e0ebff,#fff);border:1px solid #abc3f8;border-radius:12px}
 #sealed-shop [data-goal] .award{grid-template-columns:60px minmax(0,1fr);border:0}
 #sealed-shop progress{width:100%;accent-color:#335cc1;height:9px;display:block;margin:6px 0}
 #sealed-shop [type=search]{width:100%;margin:7px 0;font-size:16px}
 #sealed-shop button.award{width:100%;text-align:left;margin-top:5px;border:1px solid #b6c8e7;padding:8px}
 #sealed-shop button.award[aria-pressed=true]{background:#edf4ff;color:#163888;border:2px solid #366bd3}
 #sealed-shop [data-cards] img{height:44px;width:33px;border-radius:4px}
 #sealed-shop label span{flex:1;overflow-wrap:anywhere}
 #sealed-shop [role=status] b{display:block;font-size:13px;color:#975308}
 #sealed-shop [data-list]{max-height:33dvh}
 #sealed-shop .award strong{overflow-wrap:anywhere}
 #sealed-shop [data-quote]{margin-bottom:9px}
 #sealed-shop [data-vt] .award{grid-template-columns:clamp(65px,20%,94px) minmax(0,1fr);margin-top:9px;background:white;border:1px solid #c3d4f5;padding:10px;border-radius:12px}
 #sealed-shop [data-vt] button{background:#2456ac;color:white;padding:6px 12px}
 #sealed-shop [data-vt] footer{flex-wrap:wrap;margin-top:6px;font-size:14px}
 #sealed-shop [data-vt] strong{color:#183f85}
 @media(max-width:440px){#sealed-shop nav{grid-template-columns:1fr 1fr}}
 </style>
 <header>卡片回收員<button data-close>關閉</button></header>
 <nav aria-label="卡片服務"><button>封印王卡</button><button>BOSS 卡</button><button>MVP 換抽</button><button>販賣卡片</button></nav>
 <div class="exchange"><div><strong data-count></strong><small data-rule></small></div><button data-draw></button></div>
 <div role="status" aria-live="polite"></div>
 <div data-vt hidden></div>
 <div data-goal hidden><footer><strong>自選大獎 · 20%</strong><b data-pity></b></footer><progress max="5"></progress><div data-preview></div><small>連續 4 抽未中，第 5 抽必得。換卡保留進度，抽中大獎後重置。一般抽其餘卡均分 80%。</small></div>
 <details><summary></summary><small data-odds></small><div data-find></div><section data-list></section></details>
 <div data-select><strong data-title></strong><small data-help></small>
 <button data-all>每種留 1 張</button> <button data-none>清空選取</button>
 <div data-filter></div><section data-cards></section><footer><strong data-summary></strong><button data-recycle></button></footer>
 <div data-review hidden><section data-quote></section><button data-confirm></button> <button data-cancel>取消</button></div></div>`;
 const el=q=>panel.querySelector(q),status=el("[role=status]"),tabs=[...panel.querySelectorAll("nav button")];
 const available=id=>!!Zt[id]&&!!re.manifest.cards[id];
 const allowed=ordinaryCardIds(survivorMonsterCatalog,survivorOriginalDropItems);
 for(const id of allowed)if(!available(id)||survivorAlbumKind(id)!=="normal")allowed.delete(id);
 const field=new Set();
 for(const region of new Set(survivorRegionCandidates.map(row=>row.region)))
  for(const map of survivorReadyMaps(region))
   for(const row of sourceMapFinalCandidates(map))if(row.kind==="mvp")field.add(survivorMonsterMapping[row.id]);
 const pools=recyclerPools(survivorMonsterCatalog,survivorOriginalDropItems,field,available);
 const name=id=>re.manifest.cards[id]?.name??"卡片 #"+id;
 const pool=[sealedPool,...[pools.boss,pools.field].map(ids=>ids.map(id=>({id,active:true})))];
 let mode=0,rows=[],quote=null,target=Pt().capsuleState?.mvpExchangeTarget;
 if(!pools.field.includes(target))target=null;
 function searchBox(selector,placeholder,fn){
  const input=document.createElement("input");
  input.type="search";input.placeholder=placeholder;input.setAttribute("aria-label",placeholder);
  input.oninput=()=>fn(input.value.trim().toLowerCase());el(selector).replaceChildren(input);
 }
 function updateGoal(){
  const misses=Pt().capsuleState?.mvpExchangeMisses??0;
  el("[data-pity]").textContent=misses===4?"本抽必得":"距保底 "+(5-misses)+" 抽";
  el("progress").value=misses;
  el("[data-goal] strong").textContent=misses===4?"自選大獎 · 100%":"自選大獎 · 20%";
  el("[data-preview]").replaceChildren(target?tile({id:target,active:true},Pt()):"請從下方獎池選擇一張卡片");
 }
 function listPrizes(term=""){
  const w=Pt(),area=el("[data-list]");
  area.replaceChildren();
  for(const p of pool[mode]){
   if(!((p.name||name(p.id))+" "+p.id).toLowerCase().includes(term))continue;
   const line=tile(p,w,false,mode===2);
   if(mode===2){
    line.setAttribute("aria-pressed",String(target===p.id));
    line.onclick=()=>{
     try{
      const next=Pt();
      next.capsuleState={...next.capsuleState,mvpExchangeTarget:p.id};
      capsuleSave(next);target=p.id;
      for(const b of area.children)b.setAttribute("aria-pressed",String(b===line));
      el("details").open=false;updateGoal();review();
     }catch(e){status.textContent=e.message}
    };
   }
   area.append(line);
  }
  if(!area.childElementCount)area.textContent="找不到符合的卡片。";
  area.scrollTop=0;
 }
 function tile(p,w,won=false,pickable=false){
  const info=re.manifest.cards[p.id],line=document.createElement(pickable?"button":"div"),copy=document.createElement("div");
  const image=document.createElement("img"),title=document.createElement("strong"),desc=document.createElement("small");
  line.className="award";image.alt="";image.loading=won?"eager":"lazy";
  image.src="assets/"+(info?.image||"cards/sealed-back.png");
  const n=(p.active?w.cards:w.capsuleState?.sealedCollection)?.[p.id]??0;
  title.textContent=(won?"取得 ":"")+(p.name||name(p.id));
  desc.textContent=p.active?(info?.description??[]).slice(0,won?4:1).join(" · "):p.reason;
  const count=document.createElement("div");count.textContent=(p.active?"背包":"收藏")+" × "+n;
  if(won){
   const badge=document.createElement("b");
   badge.textContent=p.pity?"保底大獎":p.jackpot?"自選大獎":mode===2?"野外 MVP 卡":mode===1?"BOSS 卡":"封印王卡";
   copy.append(badge);
  }
  copy.append(title,desc,count);line.append(image,copy);return line;
 }
 function review(){
  quote=null;el("[data-review]").hidden=true;
  const total=rows.reduce((n,r)=>n+r.input.valueAsNumber,0);
  el("[data-summary]").textContent="已選 "+(Number.isSafeInteger(total)?total:"—")+(mode===2?" / 5":"")+" 張";
  el("[data-recycle]").disabled=!total||rows.some(r=>!r.input.checkValidity())||mode===2&&(total!==5||!target);
 }
 function sale(w){
  const store=el("[data-vt]"),price=vtCardPrice.toLocaleString("en-US")+" Zeny";
  store.replaceChildren();
  el("[data-count]").textContent="持有 "+(w.zeny??0).toLocaleString("en-US")+" Zeny · 代幣 "+(w.zenyTokens??0)+" 枚（不足時自動兌換）";
  el("[data-rule]").textContent="聯動卡片 · 頭具與鞋子 · 每張 "+price;
  for(const id of vtCardIds){
   const line=tile({id,active:true},w),copy=line.lastElementChild;
   const controls=document.createElement("footer"),buy=document.createElement("button");
   buy.dataset.buy=id;buy.textContent="購買 1 張";
   buy.disabled=zenyAvailable(w)<vtCardPrice;
   controls.append(buy.disabled?"餘額不足":price,buy);
   buy.onclick=()=>{
    if(mode!==3)return;
    const confirm=document.createElement("button"),cancel=document.createElement("button");
    confirm.dataset.purchase=id;confirm.textContent="確認購買";
    cancel.textContent="取消";cancel.onclick=()=>render();
    controls.replaceChildren("扣除 "+price+"，購買 1 張？",confirm,cancel);
    confirm.onclick=()=>{
     if(mode!==3||confirm.disabled||!confirm.isConnected)return;
     confirm.disabled=true;
     try{
      const next=purchaseVtCard(Pt(),id);
      capsuleSave(next);
      if(Pt().cards[id]!==next.cards[id])throw Error("卡片存檔失敗");
      status.textContent="已購買 "+name(id)+" × 1，已存入卡冊。";
     }catch(e){status.textContent=e.message}
     render();panel.scrollTop=0;
    };
   };
   copy.append(controls);store.append(line);
  }
 }
 function render(){
  const w=Pt(),shards=w.capsuleState?.shards??0,mvp=mode===2;
  tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===mode)));
  el("[data-vt]").hidden=mode!==3;
  el("details").hidden=mode===3;
  if(mode===3){
   for(const selector of ["[data-draw]","[data-select]","[data-goal]"])el(selector).hidden=true;
   sale(w);return;
  }
  el("[data-count]").textContent=mvp?"5 張 MVP 卡換抽 1 張":"卡片碎片 × "+shards;
  el("[data-rule]").textContent=["普通卡每張回收 1 片","僅抽 BOSS 階級，不含 MVP","野外、副本皆可投入，僅抽野外 MVP 卡"][mode];
  const draw=el("[data-draw]"),cost=mode===0?sealedCost:50;
  draw.hidden=mvp;draw.disabled=shards<cost||!pool[mode].length;draw.textContent=cost+" 碎片抽 1 張";
  el("summary").textContent=["封印王卡獎池與收藏","BOSS 卡獎池","野外 MVP 卡獎池"][mode]+" · "+pool[mode].length+" 種";
  el("[data-goal]").hidden=!mvp;
  el("[data-find]").replaceChildren();el("[data-filter]").replaceChildren();
  el("[data-odds]").textContent=mvp?"點選卡片設定大獎。數量為背包持有量。":"每種等機率，可重複取得。數量為背包或收藏持有量。";
  if(mvp){
   el("summary").textContent="選擇大獎 · 野外 MVP 卡 "+pools.field.length+" 種";
   updateGoal();
   searchBox("[data-find]","搜尋大獎卡名或編號",listPrizes);
   searchBox("[data-filter]","搜尋投入卡名或編號",term=>{
    let found=0;
    for(const row of rows){
     row.input.parentElement.hidden=!(name(row.id)+" "+row.id).toLowerCase().includes(term);
     if(!row.input.parentElement.hidden)found++;
    }
    el("[data-empty]").hidden=!!found;
   });
  }
  el("details").open=mvp&&!target;
  listPrizes();
  el("[data-select]").hidden=mode===1;
  el("[data-all]").hidden=mvp;
  el("[data-title]").textContent=mvp?"選擇投入的 MVP 卡":"普通卡片回收";
  el("[data-help]").textContent=mvp?"僅列出未插入的 MVP 卡，封印卡不可投入。":"僅列出未插入的普通卡，預設每種留 1 張。";
  el("[data-recycle]").textContent=mvp?"預覽換抽":"預覽回收";
  const area=el("[data-cards]");area.replaceChildren();rows=[];
  for(const [id,n] of Object.entries(w.cards??{})){
   if(mode===1||!(mvp?pools.inputs:allowed).has(+id)||!Number.isSafeInteger(n)||n<=0)continue;
   const input=document.createElement("input"),label=document.createElement("label");
   input.type="number";input.min=0;input.max=mvp?Math.min(5,n):n;input.value=mvp?0:n-1;input.required=true;input.oninput=review;
   const img=document.createElement("img"),text=document.createElement("span");
   img.alt="";img.src="assets/"+re.manifest.cards[id].image;img.loading="lazy";
   text.textContent=name(id)+" × "+n;
   label.append(img,text,input);area.append(label);rows.push({id:+id,n,input});
  }
  const empty=document.createElement("small");empty.dataset.empty="";
  empty.textContent=rows.length?"找不到符合的卡片。":"目前沒有可回收的卡片。";
  empty.hidden=!!rows.length;area.append(empty);
  review();
 }
 function commit({wallet,prize}){
  capsuleSave(wallet);
  if(JSON.stringify(Pt().cards)!==JSON.stringify(wallet.cards))throw Error("卡片未能存檔，請檢查瀏覽器空間");
  render();status.replaceChildren(prize?tile(prize,wallet,true):"回收成功，碎片已存入共用背包。");
  panel.scrollTop=0;
 }
 tabs.forEach((b,i)=>b.onclick=()=>{if(mode===i)return;mode=i;status.replaceChildren();el("details").open=false;render()});
 el("[data-close]").onclick=()=>panel.close();panel.onclose=()=>panel.remove();
 el("[data-all]").onclick=()=>{for(const r of rows)r.input.value=r.n-1;review()};
 el("[data-none]").onclick=()=>{for(const r of rows)r.input.value=0;review()};
 el("[data-cancel]").onclick=review;
 el("[data-recycle]").onclick=()=>{
  quote=rows.map(r=>[r.id,r.input.valueAsNumber,r.n]).filter(a=>a[1]>0);
  el("[data-quote]").textContent=(mode===2?"自選大獎「"+name(target)+"」。":"")+"回收後無法復原。"+quote.map(([id,n])=>name(id)+" × "+n).join("、");
  el("[data-confirm]").textContent=mode===2?"確認投入 5 張並抽取":"確認回收，取得 "+quote.reduce((n,row)=>n+row[1],0)+" 片";
  el("[data-review]").hidden=false;el("[data-confirm]").scrollIntoView({block:"nearest"});
 };
 el("[data-confirm]").onclick=()=>{
  if(!quote)return;
  try{commit(mode===2?recyclerDraw(Pt(),pools,quote,Math.random,target):{wallet:recycleOrdinary(Pt(),quote,allowed)})}
  catch(e){review();status.textContent=e.message}
 };
 el("[data-draw]").onclick=()=>{
  if(mode===2)return;
  try{commit(mode===1?recyclerDraw(Pt(),pools):drawSealed(Pt()))}
  catch(e){status.textContent=e.message}
 };
 document.body.append(panel);render();panel.showModal();
}
let survivorAlbumKinds;
function survivorAlbumKind(id){
  survivorAlbumKinds??=survivorCardFamilies(survivorMonsterCatalog,survivorOriginalDropItems);
  if(survivorAlbumKinds.sealed.has(id))return "sealed";
  return survivorAlbumKinds.bosses.has(id)?"boss":"normal";
}

function survivorAlbumRows(cards,collection,kind,select){
  const all=Object.entries(cards??{}).filter(([id,n])=>n>0&&Zt[id]).map(([id,n])=>({id:+id,n}));
  for(const p of sealedPool)if(!p.active&&collection?.[p.id]>0)all.push({id:p.id,n:collection[p.id],locked:p});
  const filters=Se("cp-card-filters");
  let bar=Se("cp-card-kinds");
  if(!bar){
    bar=document.createElement("div");bar.id="cp-card-kinds";bar.className="inv-filters";
    bar.setAttribute("aria-label","卡片分類");filters.before(bar);
  }
  const types=[["all","全部"],["boss","王卡"],["sealed","封印王卡"],["normal","普通卡片"]];
  bar.replaceChildren(...types.map(([key,label])=>{
    const b=document.createElement("button");
    b.type="button";b.dataset.kind=key;
    b.className="inv-chip"+(key===kind?" active":"");
    b.setAttribute("aria-pressed",String(key===kind));
    b.textContent=label+" "+all.filter(r=>key==="all"||survivorAlbumKind(r.id)===key).length;
    b.onclick=()=>select(key);
    return b;
  }));
  return all.filter(r=>kind==="all"||survivorAlbumKind(r.id)===kind);
}

function survivorAlbumLockedCell({locked:p,id,n},selected){
  const name=ot(p.name);
  return `<button type="button" class="item-cell card-cell${selected?" sel":""}" data-card="${id}" aria-label="${name} × ${n}" title="${name} · ${ot(p.reason)}" style="background:linear-gradient(#795baf,#3b2e68);color:white;border:2px solid #ddc3fc;display:grid;place-items:center"><span style="font-size:12px;font-weight:bold">封印</span><span class="qty">${n}</span></button>`;
}
function survivorAlbumLockedDetail(row){
  Se("cp-card-detail").innerHTML=`<div class="box-title">封印王卡</div><div class="eq-item"><div class="eq-info"><div class="eq-name"><b>${ot(row.locked.name)}</b></div><div>持有 ${row.n} 張</div><p class="muted">${ot(row.locked.reason)}僅供收藏。無法插卡或回收。</p></div></div>`;
}
