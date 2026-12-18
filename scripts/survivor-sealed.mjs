// TW names: OpenKore tables/twRO/items.txt blob 3a7bd88c8cd3f3f443abf43570940a976952adeb.
// Include Renewal Sealed Drake (#4496). No Japanese variants or duplicate bound cards.
export const sealedCost=200;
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
].map(([id,name])=>Object.freeze({id,name,active:[4480, 4494, 27210, 300200].includes(id)})));

export function ordinaryCardIds(monsters,items){
  const ordinary=new Set(),reserved=new Set(sealedPool.map(row=>row.id));
  for(const m of Object.values(monsters)){
    for(const drop of [...(m.Drops??[]),...(m.MvpDrops??[])]){
      const item=items[drop.Item];
      if(item?.category!=="card")continue;
      const boss=m.Class==="Boss"||m.Modes?.Mvp||m.MvpExp>0||m.MvpDrops?.includes(drop);
      if(boss)reserved.add(item.Id);
      else if(m.Class==="Normal")ordinary.add(item.Id);
    }
  }
  return new Set([...ordinary].filter(id=>!reserved.has(id)));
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
function sealedTown(){
  if(document.getElementById("sealed-shop"))return;
  const panel=document.createElement("dialog");
  panel.id="sealed-shop";
  panel.style.cssText="width:min(520px,92vw);max-height:86dvh;overflow:auto;border:2px solid #93ade0;border-radius:18px;padding:18px;color:#263760;background:#f5f8ff;font:16px/1.6 system-ui";
  panel.innerHTML=`<style>
  #sealed-shop::backdrop{background:#10234c88}
  #sealed-shop button,#sealed-shop input{font:inherit;color:#243e79;background:white;border:1px solid #9ab1df;border-radius:9px;padding:6px;margin:3px 0}
  #sealed-shop button{cursor:pointer}#sealed-shop button:disabled{opacity:.48;cursor:default}
  #sealed-shop [data-draw],#sealed-shop [data-confirm]{background:#3558ae;color:white}
  #sealed-shop section{max-height:32dvh;overflow:auto}
  #sealed-shop label{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px;border-bottom:1px solid #d3def6}
  #sealed-shop input{width:5em}
  </style><button data-close style="float:right">關閉</button>
  <strong style="font-size:21px">卡片回收員</strong>
  <div data-count></div><button data-draw>消耗 ${sealedCost} 片抽 1 張</button>
  <div role="status" style="color:#8a4600;font-weight:bold"></div>
  <details><summary>封印王卡獎池與收藏 · ${sealedPool.length} 種等機率，可重複</summary>
  <small>已開放卡片存入背包，顯示未插入數量。其餘先存於此處收藏。</small><section data-list></section></details>
  <hr><strong>普通卡片 · 每張換 1 片</strong><br>
  <small>只列出未插入的普通卡。預設每種留 1 張，可自行修改數量。</small><br>
  <button data-all>每種留 1 張</button> <button data-none>清空選取</button>
  <section data-cards></section><div data-summary></div>
  <button data-recycle>預覽回收</button>
  <div data-review hidden><section data-quote></section><button data-confirm>確認回收</button> <button data-cancel>取消</button></div>`;
  const el=q=>panel.querySelector(q),status=el("[role=status]");
  const allowed=ordinaryCardIds(survivorMonsterCatalog,survivorOriginalDropItems);
  for(const id of allowed)if(!Zt[id]||survivorAlbumKind(id)!=='normal')allowed.delete(id);
  const name=id=>re.manifest?.cards?.[id]?.name??"卡片 #"+id;
  let rows=[],quote=null;
  function review(){
    quote=null;el("[data-review]").hidden=true;
    const total=rows.reduce((n,r)=>n+r.input.valueAsNumber,0);
    el("[data-summary]").textContent="已選 "+(Number.isSafeInteger(total)?total:"—")+" 張";
    el("[data-recycle]").disabled=!total||rows.some(r=>!r.input.checkValidity());
  }
  function render(){
    const w=Pt(),state=w.capsuleState??{};
    el("[data-count]").textContent="卡片碎片 × "+(state.shards??0);
    el("[data-draw]").disabled=!(state.shards>=sealedCost);
    el("[data-list]").replaceChildren(...sealedPool.map(p=>{
      const line=document.createElement("div");
      line.textContent=p.name+" #"+p.id+" × "+((p.active?w.cards:state.sealedCollection)?.[p.id]??0)+" · "+(p.active?re.manifest.cards[p.id].description[0]:"效果尚未開放");
      return line;
    }));
    const area=el("[data-cards]");area.replaceChildren();rows=[];
    for(const [id,n] of Object.entries(w.cards??{})){
      if(!allowed.has(+id)||!Number.isSafeInteger(n)||n<=0)continue;
      const input=document.createElement("input");
      input.type="number";input.min=0;input.max=n;input.value=n-1;input.required=true;input.oninput=review;
      const label=document.createElement("label");label.append(name(id)+" × "+n,input);
      area.append(label);rows.push({id:+id,n,input});
    }
    if(!rows.length)area.textContent="目前沒有可回收的普通卡片。";
    review();
  }
  function commit(next,message){
    capsuleSave(next);
    if(JSON.stringify(Pt().cards)!==JSON.stringify(next.cards))throw Error("卡片未能存檔，請檢查瀏覽器空間");
    render();status.textContent=message;
  }
  el("[data-close]").onclick=()=>panel.close();
  panel.onclose=()=>panel.remove();
  el("[data-all]").onclick=()=>{for(const r of rows)r.input.value=r.n-1;review()};
  el("[data-none]").onclick=()=>{for(const r of rows)r.input.value=0;review()};
  el("[data-cancel]").onclick=review;
  el("[data-recycle]").onclick=()=>{
    quote=rows.map(r=>[r.id,r.input.valueAsNumber,r.n]).filter(a=>a[1]>0);
    el("[data-quote]").textContent="回收後無法復原。"+quote.map(([id,n])=>name(id)+" × "+n).join("、");
    el("[data-confirm]").textContent="確認回收，取得 "+quote.reduce((n,row)=>n+row[1],0)+" 片";
    el("[data-review]").hidden=false;
  };
  el("[data-confirm]").onclick=()=>{
    if(!quote)return;
    try{commit(recycleOrdinary(Pt(),quote,allowed),"回收成功，碎片已存入共用背包。")}
    catch(e){review();status.textContent=e.message}
  };
  el("[data-draw]").onclick=()=>{
    try{
      const {prize,wallet}=drawSealed(Pt());
      commit(wallet,"取得 "+prize.name+" · "+(prize.active?"已放入背包":"效果尚未開放，已放入收藏"));
    }catch(e){status.textContent=e.message}
  };
  document.body.append(panel);render();panel.showModal();
}

// Build the family lookup once for the album and the recycler. Class Boss
// includes mini-bosses. Drop-source metadata takes priority over legacy tiers.
let survivorAlbumKinds;
function survivorAlbumKind(id){
  if(!survivorAlbumKinds){
    const ordinary=ordinaryCardIds(survivorMonsterCatalog,survivorOriginalDropItems);
    const bosses=new Set();
    for(const mob of Object.values(survivorMonsterCatalog)){
      if(mob.Class!=="Boss"&&!mob.Modes?.Mvp&&!(mob.MvpExp>0))continue;
      for(const drop of [...(mob.Drops??[]),...(mob.MvpDrops??[])]){
        const item=survivorOriginalDropItems[drop.Item];
        if(item?.category==="card")bosses.add(item.Id);
      }
    }
    survivorAlbumKinds={ordinary,bosses};
  }
  if(sealedPool.some(p=>p.id===id))return "sealed";
  if(survivorAlbumKinds.bosses.has(id)||Zt[id]?.tier===3)return "boss";
  return "normal";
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
  return `<button type="button" class="item-cell card-cell${selected?" sel":""}" data-card="${id}" aria-label="${name} × ${n}" title="${name} · 效果尚未開放" style="background:linear-gradient(#795baf,#3b2e68);color:white;border:2px solid #ddc3fc;display:grid;place-items:center"><span style="font-size:12px;font-weight:bold">封印</span><span class="qty">${n}</span></button>`;
}
function survivorAlbumLockedDetail(row){
  Se("cp-card-detail").innerHTML=`<div class="box-title">封印王卡</div><div class="eq-item"><div class="eq-info"><div class="eq-name"><b>${ot(row.locked.name)}</b></div><div>持有 ${row.n} 張</div><p class="muted">效果尚未開放，僅供收藏。無法插卡或回收。</p></div></div>`;
}
