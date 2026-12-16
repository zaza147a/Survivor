// Injected inside WU, sharing the native inventory list, selection and close handlers.
let protect=true,goal=20,limit=100;
const offer=(item,rank,guard=protect)=>{
 const def=Ae[item.itemId],type=au(def);
 if(!type)return null;
 const row=survivorOriginalEquipment[item.itemId];
 return survivorSmithQuote(type==="weapon"?"Weapon":"Armor",
   type==="weapon"?(row?.WeaponLevel??def.base?.wlv??1):(row?.ArmorLevel??1),
   rank,guard,base=>oreRefineRate(t,base));
};
const f=()=>{
 const box=xo("smith-detail"),go=xo("smith-go"),item=r(s);
 go.disabled=true;go.textContent="精煉一次";
 if(!item){box.innerHTML=n||'<div class="empty-note">請選擇要精煉的裝備</div>';return}
 const current=item.refine??0,type=au(Ae[item.itemId]),stats=kn(item,current);
 const next=current<20?kn(item,current+1):null;
 goal=Math.min(20,Math.max(current+1,goal));
 const ladder=Array.from({length:20},(_,i)=>{
   const q=offer(item,i);
   return '<span class="'+(i<current?'done':i===current?'next':'')+(q.percent<100?' risk':'')+'">+'+q.target+'<b>'+q.percent+'%</b></span>';
 }).join("");
 box.innerHTML='<div class="eq-item"><img class="big" src="'+Ee(item.itemId)+'"><div class="eq-info"><b style="color:'+l(item)+'">'+Ns(ea(item))+'</b>'+u(item)+
   '<div class="base-stats">'+['atk','matk','def'].filter(k=>stats[k]||next?.[k]).map(k=>k.toUpperCase()+' '+stats[k]+(next?' → '+next[k]:'')).join(' · ')+'</div></div></div>'+
   '<div class="ref-ladder">'+ladder+'</div>'+n;
 if(current>=20){box.insertAdjacentHTML("beforeend",'<div class="ref-safe">已達精煉上限 +20</div>');return}
 const q=offer(item,current),ore=pb(type,q.target),stock=Pt().materials[ore]??0;
 const risk=q.percent===100?"本次必定成功":q.guarded?"失敗保留裝備、卡片與精煉等級":
   "失敗時有 "+Math.round(q.breaking*100)+"% 機率損毀，卡片與寶石一同消失"+(q.downgrade?"，未損毀則降低 "+q.downgrade+" 級":"");
 box.insertAdjacentHTML("beforeend",'<div class="ref-ore sel"><img src="'+Ee(ore)+'"><span class="cand-info"><b>'+Ns(kt(ore))+' × '+q.quantity+'</b><small>持有 '+stock+(stock<q.quantity?' · 材料不足':'')+'</small></span><span class="pct">'+q.percent+'%</span></div>'+
 '<div class="smith-plan"><label><input id="smith-protect" type="checkbox" '+(protect?'checked':'')+'> +4 起保護精煉（不爆不降）</label>'+
 '<small>衝 +5 用 2 份，每升一級多 1 份。必定成功只用 1 份。保護不增加成功率。</small>'+
 '<div class="'+(q.percent===100||q.guarded?'ref-safe':'ref-warn')+'">'+risk+'</div>'+
 '<div class="smith-batch"><label>目標 <select id="smith-target"></select></label><label>最多 <input type="number" id="smith-limit" min="1" max="100" step="1" value="'+limit+'"> 次</label>'+
 '<button class="ro-btn" id="smith-auto">自動精煉</button></div><small>每批最多 100 次，達標或材料不足即停止。</small></div>');
 const target=xo("smith-target"),count=xo("smith-limit"),auto=xo("smith-auto");
 for(let j=current+1;j<=20;j++)target.add(new Option('+'+j,j,false,j===goal));
 target.onchange=()=>{goal=Number(target.value)};
 xo("smith-protect").onchange=event=>{protect=event.target.checked;f()};
 go.textContent="精煉至 +"+q.target;go.disabled=stock<q.quantity;
 count.oninput=()=>{auto.disabled=go.disabled||!count.value||!count.validity.valid;if(!auto.disabled)limit=count.valueAsNumber};
 count.oninput();
 go.onclick=()=>request(item,current,current+1,1);
 auto.onclick=()=>request(item,current,goal,limit);
};
const g=()=>{if(i){m();f()}};
function request(item,start,target,max){
 const guard=protect,uid=item.uid,kind=au(Ae[item.itemId]);
 const run=()=>{
  if(!i||s!==uid)return;
  t=st(a);
  const selected=r(uid);
  if(!selected||!h().includes(selected)||selected.itemId!==item.itemId||(selected.refine??0)!==start)return g();
  const wallet=Pt();
  const result=runSmithBatch({current:start,target,limit:max,materials:wallet.materials,
    quote:rank=>offer(selected,rank,guard),ore:rank=>pb(kind,rank)});
  if(!result)return;
  if(result.tries){
   if(result.destroyed){selected.cards=selected.cards.map(()=>null);J5(t,uid)}
   else selected.refine=result.refine;
   Yo({...wallet,inventory:t.inventory,cards:t.cards});
   if(result.destroyed)sd(Tn().map(row=>row.id===a?t:row));
   H.ui(result.refine>start?"bs_refinesuccess":"bs_refinefailed",.6);
  }
  const why={broken:"裝備已損毀",target:"達成目標",stock:"材料不足",limit:"已完成指定次數",invalid:"無法精煉"};
  n='<div role="status" class="ref-result '+(result.destroyed?'fail':'ok')+'">'+why[result.reason]+' · '+result.tries+' 次，成功 '+result.wins+' 次'+
    (result.destroyed?'':' · +'+start+' → +'+result.refine)+'<br>'+Object.entries(result.spent).map(([id,num])=>Ns(kt(Number(id)))+' × '+num).join('、')+'</div>';
  t=st(a);g();
 };
 if(max===1&&offer(item,start).percent===100)return run();
 const warning=guard?"已啟用 +4 起不爆不降，材料不足會停止。":"未啟用保護，失敗可能降級或永久損毀裝備、卡片及寶石。";
 ga(max===1?"精煉一次":"自動精煉",Ns(ea(item))+" → +"+target+"，最多 "+max+" 次。<br>"+warning,"確認精煉",run);
}
