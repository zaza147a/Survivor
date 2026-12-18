// Unique non-J sealed MVP card variants in pinned Renewal item_db_etc.yml.
// 22875 is the bound duplicate of 4486. Do not weight Beelzebub twice.
export const sealedCost=200;
export const sealedPool=Object.freeze([
  [4480,"齊爾-D-01"],[4481,"冰晶龍"],[4482,"劍士伊格尼傑尼亞"],[4483,"德古拉男爵"],[4484,"蜂后"],
  [4485,"幽暗夢魘"],[4486,"貝雷傑"],[4487,"伊夫利特"],[4488,"黑暗之王"],[4489,"法老王"],
  [4490,"月夜貓"],[4491,"闇●神射手迪文"],[4492,"獸人英雄"],[4493,"塔奧群卡"],[4494,"烏龜將軍"],
  [4495,"古埃及王"],[4496,"海盜之王"],[4497,"冰暴騎士"],[4498,"塔妮小姐"],[4499,"怨靈武士"],
  [4500,"獸人酋長"],[4501,"闇●神官瑪嘉雷特"],[4502,"闇●神工匠哈沃得"],[4503,"貝斯波"],[4504,"虎王"],
  [4535,"蘭特克力斯"],[4536,"阿特羅斯"],[4537,"皮里恩"],[4538,"白素貞"],[4539,"墮落大神官"],
  [4540,"死靈騎士"],[4541,"闇●超魔導師凱特莉娜"],[4542,"迪塔勒泰晤勒斯"],[4543,"卡崙"],[4544,"墨蛇君"],
  [27209,"斯卡拉巴女王"],[27210,"魔劍士 達納托斯的記憶"],[27211,"巴風特"],[27212,"蟻后"],
  [27213,"闇●搞笑藝人"],[27214,"闇●智者"],[27215,"闇●武術宗師"],[27216,"闇●創造者"],[27217,"闇●神行太保"],[27218,"闇●聖殿十字軍"],[27219,"闇●冷豔舞姬"],
  [27220,"將軍大賢"],[27221,"喬伊亞"],[27222,"狂暴的皮里亞"],[27224,"亡者守護者卡德斯"],[27225,"時間支配者"],
  [300194,"劇毒奇美拉"],[300195,"波伊塔塔"],[300196,"憤怒月夜貓"],[300197,"狂暴德古拉男爵"],[300198,"戈皮尼克"],[300199,"機械蜘蛛"],
  [300200,"覺醒克圖拉納克斯"],[300201,"汙染蜘蛛女王"],[300202,"汙染黑暗之王"],[300203,"堅硬穆希貝斯寇"],[300207,"閃耀的玩具熊"],[300209,"惡夢古埃及王"]
].map(([id,name])=>Object.freeze({id,name:"封印"+name+"卡片",active:[4480,4494,27210].includes(id)})));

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
  for(const id of allowed)if(!Zt[id]||Zt[id].tier===3)allowed.delete(id);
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
