// An artifact roll is stored as 10..20 points. Sum before rounding so the
// tooltip and the applied bonus agree, including runs from earlier versions.
{
  const add=(target,key,n)=>target[key]=(target[key]??0)+n;
  const extra=(s,k,v)=>add(s.ext,k,v);
  // Store ordinary chest totals in percentage points. Artifacts have their own rolls.
  function grant(s,key,value,limit){
    const before=s.ext[key]??0;
    const after=Math.min(limit,Math.round((before+value)*100)/100);
    s.ext[key]=after;
    return after-before;
  }
  // Skill critical damage applies at half strength. These always-on categories
  // use that effective cap and the same quality progression as the crit elixir.
  const specialist={
    e_magic:["全屬性魔法傷害","chestMagic","e_cast"],
    e_melee:["近戰物理傷害","chestMelee","e_dmg"],
    e_ranged:["遠距離物理傷害","chestRanged","e_crit"]
  };
  const effects={
    ordinary:["傷害 %",(s,v)=>s.damageMult+=grant(s,"chestDamage",v,100)/100],
    dmg:["獨立增傷 %",(s,v)=>extra(s,"artifactDamage",v/100)],
    crit:["暴擊率 %",(s,v)=>s.critChance+=v/100],
    critical:["暴擊傷害 %",(s,v,artifact)=>{
      const n=artifact?v:grant(s,"chestCritical",v,200);
      s.critMult+=n/100;
      extra(s,"runCritical",n);
    }],
    str:["STR",(s,v)=>s.str+=v],int:["INT",(s,v)=>s.int+=v],dex:["DEX",(s,v)=>s.dex+=v],
    cast:["變動詠唱速度 %",(s,v)=>s.castHaste+=v/100],
    hit:["HIT",(s,v)=>extra(s,"runHit",v)],
    flee:["FLEE",(s,v)=>extra(s,"runFlee",v)],
    armor:["護甲減傷 %",(s,v)=>extra(s,"runArmor",v/100)],
    hp:["最大 HP %",(s,v)=>s.maxHp*=1+v/100],
    regen:["每 5 秒回復 HP",(s,v)=>s.regen5+=v],
    speed:["移動速度 %",(s,v)=>s.speedMult+=v/100],
    zeny:["Zeny %",(s,v)=>s.zenyMult+=v/100],
    drop:["掉寶率 %",(s,v,artifact)=>{
      // All chest sources share 200 percentage points, regardless of slot order.
      const ext=s.ext;
      grant(s,artifact?"godDrop":"ordinaryDrop",v,200);
      const ordinary=Math.round((ext.ordinaryDrop??0)*100);
      const total=Math.min(20000,ordinary+Math.round((ext.godDrop??0)*100));
      ext.dropPoints=total/100;
      ext.runDrop=ordinary/10000;
      ext.artifactDrop=(total-ordinary)/10000;
    }],
    exp:["局內經驗 %",(s,v)=>s.expMult+=v/100],
    area:["範圍 %",(s,v)=>s.areaMult+=v/100],
    hitDamage:["物理命中傷害 %",(s,v)=>extra(s,"runHitDamage",v)],
    dodge:["閃避後 4 秒傷害 %",(s,v)=>extra(s,"dodgeDmg",v/100)],
    poison:["中毒傷害 %",(s,v)=>extra(s,"runPoison",v/100)]
  };
  function register(id,name,icon,parts,late=false){
    // 10..20 quality points average ~11.9 per pick at base quality weights.
    const values=points=>parts.map(([key,scale])=>{
      const limit=key==="drop"?200:scale;
      if(key==="zeny")return [key,Math.round(points*.4),Infinity];
      const precision=["str","int","dex","hit","flee","regen"].includes(key)?1:100;
      return [key,Math.min(limit,Math.round(points*scale/180*precision)/precision),limit];
    });
    xs[id]={id,name,icon,
      dropPoints:n=>values(n).find(([key])=>key==="drop")?.[1]??0,
      slot:"deity",range:[10,20],unit:true,late,
      apply:(stats,points)=>{for(const [key,n] of values(points))effects[key][1](stats,n,true)},
      text:points=>values(points).map(([key,n,max])=>{
        const label=effects[key][0],unit=label.endsWith(" %")?"%":"";
        return label.replace(" %","")+" +"+n+unit+(Number.isFinite(max)?(key==="drop"?"（共用上限 ":"（上限 ")+max+unit+"）":"");
      }).join(" · "),
      capped:points=>values(points).every(([,n,max])=>n>=max)
    };
  }
  register("g_avarice","貪婪神器",2630,[["zeny",Infinity],["drop",100]]);
  register("g_war","戰爭神器",1530,[["dmg",110],["hitDamage",20]]);
  register("g_executioner","處刑神器",1413,[["dmg",100],["crit",15],["critical",20]]);
  register("g_might","力量神器",2629,[["dmg",100],["str",30],["hit",20]]);
  register("g_thought","思想神器",6599,[["dmg",100],["int",20],["cast",15]]);
  register("g_memory","記憶神器",6600,[["dmg",100],["dex",30],["hit",60]]);
  register("g_bulwark","堡壘神器",2357,[["armor",40],["hp",50]],true);
  register("g_wind","疾風神器",2410,[["speed",60],["flee",60]]);
  register("g_life","生命神器",2353,[["regen",100],["hp",80]],true);
  register("g_wisdom","智慧神器",7019,[["exp",80],["drop",100]]);
  register("g_binding","束縛神器",7058,[["area",60],["dmg",100]]);
  register("g_trickery","詭計神器",1262,[["flee",40],["dodge",130]]);
  register("g_torment","折磨神器",2678,[["poison",250],["dmg",100]]);
  // Ww interpolates low..high at quality/4. Keep the original stored units.
  function pace(item,limit){
    item.range=[limit/18,limit/9];
    item.unit=false;
  }
  function change(id,name,parts){
    const values=n=>parts.map(([key,scale,cap])=>[key,Math.min(cap,Math.round(n*scale*100)/100),cap]);
    pace(xs[id],parts[0][0]==="drop"?1:parts[0][2]/parts[0][1]);
    Object.assign(xs[id],{name,
      dropPoints:n=>values(n).find(([key])=>key==="drop")?.[1]??0,
      apply:(s,n)=>{for(const [key,v] of values(n))effects[key][1](s,v)},
      text:n=>values(n).map(([key,v,cap])=>{
        const label=effects[key][0],unit=label.endsWith(" %")?"%":"";
        return label.replace(" %","")+" +"+v+unit+(Number.isFinite(cap)?(key==="drop"?"（共用上限 ":["ordinary","critical"].includes(key)?"（一般物品共用上限 ":"（上限 ")+cap+unit+"）":"");
      }).join(" · "),
      capped:n=>values(n).every(([,v,cap])=>v>=cap)
    });
  }
  for(const [id,name] of [["p_dmg","傷害藥水"],["e_dmg","傷害靈藥"],["b_dmg","傷害祝福"]]){
    change(id,name,[["ordinary",100,100]]);
    delete xs[id].curve;
  }
  change("p_armor","護甲藥水",[["armor",1,40]]);
  change("e_armor","護甲靈藥",[["armor",100,40]]);
  change("e_dodge","迴避靈藥",[["flee",100,60]]);
  change("p_discovery","掉寶藥水",[["drop",100,200]]);
  change("e_surprise","掉寶靈藥",[["drop",100,200]]);
  change("b_plenty","豐收祝福",[["drop",100,200],["zeny",180,Infinity]]);
  change("p_cast","詠唱藥水",[["cast",100,100]]);
  change("e_cast","詠唱靈藥",[["cast",100,100]]);
  change("b_cast","詠唱祝福",[["cast",100,100]]);
  change("e_dot","中毒靈藥",[["poison",100,150]]);
  change("e_critdmg","暴擊傷害靈藥",[["critical",100,200]]);
  for(const [id,[label,key,art]] of Object.entries(specialist)){
    xs[id]={id,slot:"elixir",icon:xs[art].icon,art};
    effects[key]=[label+" %",(s,v)=>grant(s,key,v,100)];
    change(id,label+"靈藥",[[key,100,100]]);
  }
  // Keep the former average of fifteen rolls for previously unlimited items.
  // Flat stats retain integer rolls. Zeny alone stays unlimited.
  const limits={
    p_regen:26,p_pickup:26,p_hp:1.8,e_hp:270,p_speed:1.8,b_wisdom:1.8,
    e_crit:.26,b_regen:.26,b_lifesteal:.026,
    p_area:3,e_area:3,b_area:3,p_reach:1.5,b_reach:1.5,p_cd:2.5,b_cd:2.5
  };
  for(const id of Object.keys(xs))if(id.startsWith("d_"))limits[id]=26;
  for(const [id,limit] of Object.entries(limits)){
    const item=xs[id],{apply,text}=item;
    const speed=id==="p_cd"||id==="b_cd";
    if(!item.unit)pace(item,limit);
    const bounded=n=>Math.min(limit,n);
    item.apply=(stats,n,...args)=>{
      apply(stats,bounded(n),...args);
      // One full chest track gives +50% attack speed and -100% shared delay.
      if(speed)extra(stats,"chestHaste",bounded(n));
    };
    item.text=n=>text(bounded(n));
    item.capped=n=>n>=limit-1e-9;
  }
}
