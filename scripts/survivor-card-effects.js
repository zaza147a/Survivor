// Resolve the original conditional commands once per host. Never mutate the shared item database.
function survivorResolveCard(card,c,host,equipped){
  if(!card||!c)return card;
  const r=host.refine??0,level=c.level??1,j=c.promotion??c.job;
  const family=({knight:"swordsman",crusader:"swordsman",assassin:"thief",rogue:"thief",monk:"acolyte",priest:"acolyte",wizard:"mage",sage:"mage",alchemist:"merchant",blacksmith:"merchant",bard:"archer",dancer:"archer",hunter:"archer"})[j]??j;
  const stat=k=>c.stats?.[k]??0,div=(k,d)=>Math.floor(stat(k)/d);
  const right=()=> (equipped??zo(c)).find(x=>x.slot==="weapon")?.inst;
  const type=h=>survivorOriginalEquipment[h?.itemId]?.SubType;
  const tiers=n=>Number(n>=10)+Number(n>=14);
  const skill=(key,n)=>'bonus2 bSkillAtk,"'+key+'",'+n+';';
  const magic=(key,n)=>'bonus2 bMagicAtkEle,Ele_'+key+','+n+';';
  const flat=(key,n)=>'bonus b'+key+','+n+';';
  // Set bonuses belong to one copy, even when the same card fills several slots.
  let combo="";
  if([4153,4161,4191,4246,27112,27114,27119,27173,27174,27363].includes(card.Id)){
    const gear=equipped??zo(c);
    const has=(...ids)=>ids.every(key=>gear.some(({inst})=>inst.cards?.includes(key)));
    if(gear.find(({inst})=>inst.cards?.includes(card.Id))?.inst===host){
      switch(card.Id){
        case 4153:if(has(4247,4273))combo='bonus2 bAddEle,Ele_Water,30;';break;
        case 4161:if(has(4031))combo='bonus bDef,3;bonus bVit,3;';break;
        case 4191:if(has(4208,4258,4309,4325,4327))combo='bonus bMaxHP,500;bonus bDef,5;bonus bMdef,5;'+['MG_FIREBOLT','MG_COLDBOLT','MG_LIGHTNINGBOLT'].map(k=>skill(k,10)).join('')+(family==='mage'?'bonus bVariableCastrate,-15;bonus bMatkRate,3;':'');break;
        case 4246:if(has(4311,4220,4319,4331))combo='bonus bStr,10;bonus bMaxHPrate,20;bonus bHPrecovRate,50;';break;
        case 27112:if(has(27111))combo='bonus2 bSubSize,Size_Medium,20;';break;
        case 27114:if(has(27115))combo=flat('MaxHPrate',Math.floor(r/3));break;
        case 27119:if(has(4305))combo='bonus2 bSubSize,Size_All,5;bonus bHit,25;bonus2 bAddSize,Size_All,20;';break;
        case 27173:if(has(27170))combo=skill('GS_SPREADATTACK',50);break;
        case 27174:if(has(27171))combo=skill('GS_RAPIDSHOWER',50);break;
        case 27363:if(has(4168))combo=magic('Fire',15)+skill('WZ_METEOR',15);break;
      }
    }
  }
  const result=Script=>({...card,Script:Script+combo});
  const id=card.Id;
  // Resolve host refinement and base attributes before the Renewal parsers run.
  const high=r>=15;
  if(card.Sealed15)card={...card,Script:high?card.Sealed15:card.Script};
  const hasEquipped=id=>equipped?.find(e=>e.inst.cards?.includes(id))?.inst;
  const tier=(low,upper)=>high?upper:low;
  const doubled=(key,value)=>stat(key)>=110?value*2:value;
  switch(id){
    case 4482:case 4491:case 4495:case 4499:case 4501:case 4536:case 4540:
    case 4542:case 27212:case 27214:case 27215:case 27216:case 27217:case 27218:
      card={...card,sealedHigh:high};break;
  }
  switch(id){
    // Renewal db/re 1c330583. Keep unsupported SP and wound procs out of the loadout.
    case 4650:return result(flat("Vit",3));
    case 27025:return result(flat("Def",30)+flat("Mdef",10));
    case 4592:return result(flat("Vit",4));
    case 4603:return result(flat("BaseAtk",20));
    case 27151:return result(flat("Mdef",5));
    case 27327:return {...card,Script:"",ankuChance:(1+r)/1000};
    case 4648:case 31026:case 27305:return result("");
    case 27106:return result(["bard","dancer"].includes(j)?flat("Matk",15*r):"");
    case 27182:return result(flat("BaseAtk",30)+skill("RL_AM_BLAST",r>=10?60:30)+skill("RL_HAMMER_OF_GOD",r>=10?60:30));
    case 300078:return result(skill("RL_FIREDANCE",60));
    case 27020:return result("bonus2 bAddClass,Class_All,10;");
    case 31023:return result(flat("MatkRate",10));
    case 4487:return result(["BaseAtk","Critical","Hit"].map(k=>flat(k,Math.floor((c.jobLevel??1)/20))).join(""));
    case 4488:return result(hasEquipped(4169)?flat("MaxHPrate",tier(10,15)):"");
    case 27213:case 27219:return result(flat("Flee",doubled("vit",tier(10,15))));
    case 27214:return result(flat("MatkRate",doubled("dex",tier(3,5))));
    case 27215:return result("bonus2 bAddClass,Class_All,"+doubled("agi",tier(3,5))+";");
    case 27216:return result(flat("Critical",doubled("str",tier(10,15))));
    case 27217:return result(flat("Hit",doubled("luk",tier(10,15))));
    case 27218:return result(flat("MaxHPrate",tier(5,7)+(stat("int")>=110?5:0)));
    case 27220:return result(["1hSword","2hSword"].includes(type(host))?flat("BaseAtk",tier(50,75)):"");
    case 300194:return result(flat("MaxHP",500)+flat("MaxHPrate",high?12:r>=12?8:0));
    case 300202:{
      const boot=hasEquipped(4488),n=boot?.refine>=15?12:8;
      return result(flat("Aspd",1)+(boot?magic("Fire",n)+skill("WZ_METEOR",n):""));
    }
    case 300204:return {...card,bossPhysicalResist:high?35:r>=10?25:15,Script:""};
    case 300205:{
      const paired=!!hasEquipped(4494);
      return result(flat("Def",15)+flat("Mdef",3)+"bonus2 bSubSize,Size_All,"+(tier(15,19)+(paired?3:0))+";"+
        (paired?"bonus bHit,15;bonus2 bAddSize,Size_All,10;":""));
    }
    case 300207:return result(magic("Holy",2*r+(high?7:0)));
    case 300208:return result("bonus2 bIgnoreDefClassRate,Class_Boss,"+(high?35:r>=10?25:15)+";");
  }
  if([300292,300293,300295,300446,300448,300005].includes(id))return result("");
  if((id>=300585&&id<=300602)||(id>=300761&&id<=300783)||(id>=300561&&id<=300565)||[300505,300506,300507,300509,300511].includes(id)||(id>=300514&&id<=300525)||id===300528||id===300529)return result("");
  // Resolve these effects together with their equipment pairs in capsuleGearEffects.
  if([4456,27321,300472,27381,27383,4601,4602,4604,300530,300531,300532,300533].includes(id))return result("");
  // The 13 Tomb MVP cards have two independent universal bonuses.
  // Resolve the class block only for the matching third/fourth job route.
  if(id>=4671&&id<=4683){
    const match=card.Script.match(/BaseJob == Job_(\w+)\)\s*\{([^}]+)\}/);
    const applies=!!c.upperJob&&match?.[1].toLowerCase()===j;
    let base=applies?match[2].replace(/bonus bMaxSPrate,\d+;/g,""):"";
    if(id===4676&&applies)base=base.replace("bonus2 bWeaponDamageRate,W_BOW,15;",type(right())==="Bow"?flat("AtkRate",15):"");
    return result(base+flat("AllStats",10*(Number(level>=175)+Number(r>=10))));
  }
  switch(id){
    case 4367:case 4276:case 4637:return result("");
    case 4357:return result(flat("MaxHPrate",-50));
    case 4419:return result("bonus2 bAddEle,Ele_Fire,50;");
    case 4565:return result(flat("MaxHPrate",stat("int")>=110?20:10));
    case 4563:return result(flat("Critical",stat("str")>=110?40:20));
    case 4561:return result(flat("MatkRate",stat("dex")>=110?14:7));
    case 4562:return result("bonus2 bAddClass,Class_All,"+(stat("agi")>=110?14:7)+";");
    case 4564:return result(flat("Hit",stat("luk")>=110?40:20));
    case 4560:case 4566:return result(flat("Flee",stat("vit")>=110?40:20));
    case 27113:return result(magic("Water",20+3*r));
    case 4509:return result(flat("Int",3)+"bonus2 bSubRace,RC_Insect,"+(r>=9?15:10)+";");
    case 4662:{
      const steps=key=>5-Math.min(5,div(key,10));
      return result(flat("BaseAtk",5*steps("str"))+flat("Matk",5*steps("int"))+
        flat("AspdRate",2*steps("agi"))+flat("MaxHP",200*steps("vit"))+
        flat("LongAtkRate",steps("dex"))+flat("CritAtkRate",2*steps("luk")));
    }
    case 4669:case 4670:return result("bonus2 bMagicAddEle,Ele_"+(id===4669?"Wind":"Fire")+","+(r>=9?7:r>=7?5:3)+";");
    case 27335:return result(flat("Critical",div("agi",15)));
    case 4556:return result(flat("Matk",50+5*r)+flat("FixedCastrate",-70));
    case 4399:return result(flat("Def",-30)+flat("Flee",-30));
    case 4526:return result(flat("Mdef",50));
    case 4528:return result(flat("MatkRate",2+Math.floor(r/2))+flat("MaxHPrate",-Math.floor(r/2)));
    case 4529:return result("bonus2 bAddClass,Class_All,"+(2+Math.floor(r/2))+";");
    case 27164:return result(flat("MaxHPrate",-10)+flat("Critical",15+r)+flat("CritAtkRate",r));
    case 27152:return result(flat("MaxHPrate",10)+flat("Agi",Math.floor(r/2))+flat("AspdRate",Math.floor(r/2)));
    case 300151:return result(flat("LongAtkRate",25));
    case 300014:return result(flat("AtkRate",-15)+flat("MaxHPrate",40));
    case 300013:return result(flat("AtkRate",30)+flat("MaxHPrate",-15));
    case 300377:return result(flat("AtkRate",5)+flat("MatkRate",5));
    case 300369:case 300371:return result(magic(id===300369?"Dark":"Poison",35));
    case 300464:return result(["Water","Poison","Holy"].map(k=>magic(k,25)).join(""));
    case 300372:case 300373:case 300379:case 300459:case 300460:
    case 300462:case 300463:case 300465:return result(""); // capsuleGearEffects
    case 300455:{
      const size=(key,n)=>["AddSize","MagicAddSize"].map(b=>"bonus2 b"+b+",Size_"+key+","+n+";").join("");
      return result(size("Small",15+5*Math.floor(r/4))+
        (survivorOriginalEquipment[right()?.itemId]?.WeaponLevel===5?size("Medium",12+4*Math.floor(r/3)):""));
    }
    case 300461:return result(flat("BaseAtk",40)+flat("ShortAtkRate",5+(r>=10?(survivorOriginalEquipment[host.itemId]?.WeaponLevel===5?15:5):0)));
    case 300470:return result(["Ghost","Neutral","Dark"].map(k=>magic(k,25)).join(""));
    case 300360:case 300456:case 300457:case 300458:return result(""); // capsuleGearEffects handles traits and sets.
    case 300450:return result(magic("Wind",3*r));
    case 300249:return result("bonus2 bAddRace,RC_Formless,"+(level>=200?20:5)+";");
    case 300244:case 300246:{
      const bonus=r>=11?3:r>=9?1:0;
      return result(flat("VariableCastrate",5-r)+(id===300244?flat("LongAtkRate",bonus):r>=9?flat("Mdef",8):""));
    }
    case 300442:{
      const count=Math.floor(r/3);
      return result(flat("MatkRate",5)+magic("All",(type(right())==="Staff"?10+2*count:0)+(level>=200?3*count:0)));
    }
    case 300443:return result(flat("AtkRate",5)+(r>=7?"bonus2 bAddEle,Ele_Earth,"+(r>=9?17:10)+";":""));
    case 300009:case 300010:{
      const weapon=right();
      return result(magic(id===300009?"Ghost":"Wind",10*(Number(["Staff","2hStaff"].includes(type(weapon)))+tiers(weapon?.refine??0))));
    }
    case 27287:return result(magic("Holy",3*r));
    case 27292:return result(flat("AspdRate",div("vit",10))+flat("MaxHP",150*div("vit",10)));
    case 27294:return result("bonus2 bIgnoreDefClassRate,Class_Boss,"+(r>=10?50:30)+";");
    case 27295:return result(flat("AspdRate",div("luk",10))+flat("CritAtkRate",div("luk",10)+(stat("luk")>=120?5:0)));
    case 27296:return result(flat("AspdRate",div("dex",10))+flat("BaseAtk",stat("dex")>=120?40:0)+(type(right())==="Bow"?flat("AtkRate",div("dex",10)):""));
    case 27298:return result("bonus2 bSubClass,Class_Boss,"+(r>=10?50:30)+";");
  }
  switch(id){
    // Set-only cards. Keep the original database scripts for reference.
    case 300296:return result('bonus bMatkRate,5;'+(r>=7?'bonus2 bMagicAddRace,RC_Insect,'+(r>=9?17:10)+';':''));
    case 300366:case 300368:return result(flat("Critical",6));
    case 300466:return result(flat("BaseAtk",40)+flat("LongAtkRate",r<10?5:survivorOriginalEquipment[host.itemId]?.WeaponLevel===5?20:10));
    case 300469:return result(magic("Earth",25)+magic("Fire",25)+magic("Wind",25));
    case 300467:case 300468:return result(flat(id===300467?"ShortAtkRate":"LongAtkRate",15)+flat("Critical",stat("luk")>=90?-15:0));
    case 300473:case 300474:return result(flat(id===300474?"ShortAtkRate":"LongAtkRate",30+5*Math.floor(r/3))+flat("Critical",-5*div("luk",20))+
      (survivorOriginalEquipment[host.itemId]?.ArmorLevel===2?"bonus2 bAddClass,Class_Boss,10;":""));
    case 4363: // Assumptio is resolved on incoming hits in upperIncoming.
    case 4112: // Silence immunity is inactive.
    case 4148:return {...card,Script:""};
    case 300200:return result(magic("Water",10+2*r+(r>=15?10:0)));
    case 4480:return {...card,sealedDelay:r>=15?20:15,Script:""};
    case 4494:return result('bonus2 bAddClass,Class_All,'+(r>=15?15:10)+';bonus3 bAutoSpell,"SM_MAGNUM",10,15;');
    case 27210:return result('bonus bDef,'+(r>=15?-40:-60)+';bonus bFlee,'+(r>=15?-40:-60)+';');
    case 4150:return result(r<6?'bonus bDef,2;bonus bMdef,5;':'');
    case 4160:return result('bonus bStr,2;'+(r>=9?'bonus bMaxHPrate,10;':''));
    case 4185:return result(family==='acolyte'?'bonus bInt,2;bonus bMdef,1;':'bonus bInt,1;');
    case 4226:return result('bonus bDef,2;'+(r>=9?'bonus bMdef,5;':''));
    case 4242:return result('bonus bVit,2;'+(r>=9?'bonus bMaxHP,800;':''));
    case 4257:return result('bonus bAgi,1;'+(family==='thief'?'bonus bFlee2,5;':''));
    case 4264:return result('bonus3 bAutoSpell,"WZ_JUPITEL",'+(survivorSkillTree.jobs[c.job]&&inheritedSkills(c).jupitel_thunder===10?10:3)+',20;');
    case 4319:return result('bonus bMaxHP,300;'+(r>=9?skill("SM_BASH",10):''));
    case 4331:return result('bonus bCritical,3;'+(family==='swordsman'?'bonus bFlee2,3;':''));
    case 4338:return result(flat('Vit',div('dex',18)));
    case 4346:return result(flat('Str',div('int',18)));
    case 4358:return result(flat('Str',r-6));
    case 4366:return result(flat('VariableCastrate',-r)+(r>=9?'bonus bMatkRate,2;':''));
    case 4369:return result(flat('Luk',div('agi',18)));
    case 4370:return result(flat('Vit',r-5));
    case 4387:return result(flat('Agi',div('luk',18)));
    case 4392:return result(flat('Dex',div('vit',18)));
    case 4402:return result(['swordsman','merchant','thief'].includes(family)?'bonus bStr,2;bonus bMaxHPrate,5;':['mage','archer','acolyte'].includes(family)?'bonus bInt,2;':'');
    case 4405:return result(flat('MagicDamageReturn',2*Math.min(10,r))+(family==='mage'?'bonus bMdef,3;':''));
    case 4409:return result('bonus bMatkRate,5;bonus bDef,-10;');
    case 4410:return result('bonus bBaseAtk,15;'+(family==='swordsman'?'bonus bMaxHP,500;':''));
    case 4411:case 4412:case 4413:case 4417:case 4425:case 27014:return result(card.Script.split('autobonus')[0]);
    case 4426:return result(j==='rogue'?'bonus bMatkRate,10;bonus2 bAddClass,Class_All,10;':'');
    case 4430:return result(['BaseAtk','Critical','Hit'].map(k=>flat(k,Math.floor((c.jobLevel??1)/10))).join(''));
    case 4438:return result(family==='mage'?'bonus bMaxHP,-100;'+['MG_NAPALMBEAT','MG_SOULSTRIKE','HW_NAPALMVULCAN'].map(k=>skill(k,20)).join(''):'');
    case 4440:return result(['Staff','2hStaff'].includes(type(right()))?'bonus bInt,1;bonus2 bIgnoreMdefClassRate,Class_Normal,2;bonus2 bIgnoreMdefClassRate,Class_Boss,2;':'');
    case 4465:case 4466:return result((id===4465?'bonus bBaseAtk,10;':'bonus bLongAtkRate,3;')+(type(right())===(id===4465?'2hSword':'Bow')?flat('Aspd',tiers(r)):''));
    case 4467:return result('bonus bStr,2;'+(family==='merchant'?skill('MC_CARTREVOLUTION',50):''));
    case 4506:return result(flat('Dex',2+(family==='archer'?Math.floor(r/3):0)));
    case 4513:return result(flat('CritAtkRate',2+(family==='thief'?Math.floor(r/2):0)));
    case 4517:return result(flat('Int',2+(family==='mage'?Math.floor(r/3):0)));
    case 4574:return result(['1hSword','2hSword'].includes(type(right()))?'bonus bBaseAtk,100;':'');
    case 4586:case 4597:case 27309:case 27310:return result('bonus bMatk,10;'+magic(({4586:'Wind',4597:'Water',27309:'Holy',27310:'Neutral'})[id],r>=9?10:5));
    case 4588:return result(flat('BaseAtk',Math.floor(stat('str')/2)));
    case 4589:return result(flat('MaxHP',20*stat('vit')));
    case 4593:return result(flat('LongAtkRate',div('dex',10)));
    case 4594:return result(flat('CritAtkRate',2*div('luk',10)));
    case 4595:return result(flat('AspdRate',2*div('agi',10)));
    case 4596:return result(flat('Matk',5*div('int',10)));
    case 4684:case 4685:case 4686:return result(skill(['GC_CROSSIMPACT','AB_ADORAMUS','WL_CRIMSONROCK'][id-4684],20+(r>=10?20:0)+(survivorOriginalEquipment[host.itemId]?.WeaponLevel===4?20:0)));
    case 27015:return result('bonus bHPrecovRate,25;'+flat('HPGainValue',r>=7?40:30));
    case 27017:return result('bonus2 bSubRace,RC_Formless,'+(r>=7?15:10)+';');
    case 27082:return result('bonus bCritAtkRate,10;'+flat('Critical',r>=10?15:5));
    case 27084:return result('bonus bMatk,10;'+(r>=10?'bonus bMatkRate,2;':''));
    case 27112:return result(flat('Def',5*(1+r)));
    case 27114:return result(flat('MaxHPrate',10+Math.floor(r/3))+(level>=160?'bonus bVit,3;bonus bDef,100;':'bonus bDef,50;'));
    case 27117:return result(['Whip','Musical','Book','2hSword','2hSpear'].includes(type(host))?'bonus bCritical,5;'+flat('BaseAtk',3*r)+flat('CritAtkRate',10+r):'bonus bCritAtkRate,10;');
    case 27118:return result('bonus bMaxHPrate,10;bonus bStr,2;'+['RK_HUNDREDSPEAR','LG_OVERBRAND'].map(k=>skill(k,(level>=160?10:0)+(r>=9?10:0))).join(''));
    case 27147:return result(flat('Hit',level>=90?15:5));
    case 27148:return result(flat('Flee',level>=90?20:10));
    case 27149:return result(['Revolver','Rifle','Grenade','GrenadeLauncher'].includes(type(host))?flat('LongAtkRate',5+r+(r>=10?5:0)):'');
    case 27150:return result('bonus bMaxHP,1000;'+(r>=12?'bonus bMaxHPrate,15;':''));
    case 4607:return result(["BaseAtk","Matk"].map(k=>flat(k,5+(type(right())==="Book"?20*tiers(r):0))).join(""));
    case 27172:return result(['BaseAtk','Matk'].map(k=>flat(k,5+(type(host)==='Dagger'?20*tiers(r):0))).join(''));
    case 27173:case 27174:return result(skill(id===27173?'GS_SPREADATTACK':'GS_RAPIDSHOWER',10+20*tiers(r)));
    case 27176:case 27177:{
      const k=id===27176?'str':'int';
      return result(flat(id===27176?'BaseAtk':'Matk',3*div(k,10)+(stat(k)>=120?40:0))+flat('AspdRate',div(k,10)));
    }
    case 27179:return result('bonus bNoCastCancel;'+flat('MaxHPrate',r>=10?-6:-12));
    case 27306:case 27307:return result(type(host)===(id===27306?'Revolver':'Gatling')?'bonus bHit,20;'+flat('LongAtkRate',5+r)+(r>=10?skill(id===27306?'RL_FIREDANCE':'RL_R_TRIP',15):''):'');
    case 27308:return result(flat('HealPower',r>=11?10:r>=9?5:2));
    case 27348:return result('bonus2 bMagicAddEle,Ele_Neutral,'+(r>=9?15:r>=7?8:3)+';');
    case 300118:return result(card.Script+skill("SJ_FALLINGSTAR",10));
    case 300122:case 300123:return result('bonus2 bSubEle,Ele_Neutral,15;'+magic(id===300122?'Holy':'Neutral',3*r));
    case 300215:return result(['Earth','Fire'].map(k=>magic(k,5+Math.floor(r/2))).join(''));
    case 300219:return result(['Staff','2hStaff'].includes(type(right()))?magic('Dark',10+10*tiers(right().refine??0)):'');
    case 300230:case 300233:return result('bonus2 bSubRace,RC_Insect,20;'+flat('MaxHPrate',r));
    default:return combo?result(card.Script):card;
  }
}

function survivorConfigureCardEffects(cards,s,skills,c){
  const has=id=>cards.some(row=>row.Id===id);
  const add=(key,value)=>s[key]=(s[key]??0)+value;
  for(const {Id:id,Script:script,sealedHigh:high,bossPhysicalResist} of cards){
    if(bossPhysicalResist)add("bossPhysicalResist",bossPhysicalResist);
    if(id===4482)add(high?"sealedRegen10":"sealedRegen15",50);
    if(id===4491)(s.sealedDrain??=[]).push(high?5:10);
    if(id===4499)add(high?"sealedLoss8":"sealedLoss5",high?777:888);
    if(id===4491||id===4499)s.noRegen=true;
    if(id===4501)add("sealedAssumptio",high?35:25);
    if(id===4536)(s.sealedHaste??=[]).push(high?75:50);
    if(id===4540){add("sealedComa",1);add("sealedAilments",high?350:250)}
    if(id===27212)add("sealedReflect",high?30:15);
    if(id===27211)s.sealedSplash=true;
    // Hidden rates are per thousand from the project's pinned Renewal scripts.
    const sealedProc=({
      4481:["frost_nova",10,10],4488:["meteor_storm",5,50],
      4495:["ro_pr_kyrie",high?8:5,15],4542:["ro_sa_landprotector",1,35],
      27214:["ro_sa_landprotector",high?3:1,1],27215:["ro_mo_investigate",high?3:1,1],
      27216:["acid_terror",high?3:1,1],27218:["grand_cross",high?7:5,1]
    })[id];
    if(sealedProc)(s.hurtSkills??=[]).push([...sealedProc,id]);
    if([4648,4650,27025,4603,4592,27305,31026].includes(id))add(id,1);
    if(id===27151)s.iceChance=c.stats?.int>=110?.4:.3;
    if(id===4604)add("corruptionRoot",1);
    if(id===27017&&script.includes("Formless,15"))add("scrap",1);
    if([4154,4177,4188,4195,4206,4227,4271,4376,4389].includes(id))add(id,1);
    if(id===300193||id===300192)skills.delay+=5;
    if(id===4403)skills.delay+=30;
    if(id===4421)add("longCrit",.15);
    if(id===27292&&c.stats?.vit>=120)skills.delay+=3;
    if(id===4367||id===4276)add(id,1);
    if(id===4637)add("killHp",50);
    if([4263,4637,4367].includes(id))s.noRegen=true;
    if(id===4352||id===4263)add("tickHp",id===4352?50:-666);
    if(id===4435||id===4647||id===27015)add("killHp",Number(script.match(/bHPGainValue,\s*(\d+)/)?.[1]??0));
    if([4411,4412,4413,4417,4425,27014,4436,4390,4511].includes(id))add(id,1);
    for(const [,key,n] of (script??'').matchAll(/bonus2\s+bVariableCastrate,\s*"(\w+)",\s*(-?\d+)/g)){
      s.cast??={};s.cast[key]=(s.cast[key]??0)-Number(n)/100;
    }
    for(const [,key,num] of (script??'').matchAll(/bAddEffWhenHit,\s*Eff_(\w+),\s*(\d+)/g)){
      const stat=({4181:"vit",4194:"dex",4315:"int"})[id];
      const rate=Number(num)+(stat&&c.stats?.[stat]>=77?600:0);
      (s.reactions??=[]).push([key.toLowerCase(),rate,[4333,4383,4404].includes(id),id]);
    }
    const proc=({4561:["ro_sa_landprotector",5,100],4419:["frost_nova",10,20],4565:["grand_cross",10,100],4563:["acid_terror",5,100],4562:["ro_mo_investigate",5,100],4161:["ro_pr_gloria",1,50],4168:["meteor_storm",5,100],4191:["heal",3,50],4244:["sight",1,200],4349:["ro_al_pneuma",1,50],4234:["concentration",1,30],4280:["blessing",2,30],4313:["ro_wz_quagmire",1,50],4364:["ro_pr_lexdivina",5,150],4420:["heal",1,100]})[id];
    if(proc){
      proc.push(id);
      const max=({4234:10,4280:10,4313:5})[id];
      if(max&&survivorSkillTree.jobs[c.job]&&inheritedSkills(c)[proc[0]]===max)proc[1]=max;
      (s.hurtSkills??=[]).push(proc);
      if(id===4420)s.hurtSkills.push(["increase_agi",1,100,id]);
    }
  }
  // The pinned Renewal script gives (1 + refine) per mille, marked uncertain upstream.
  for(const row of cards)if(row.ankuChance)add("ankuChance",row.ankuChance);
  if(has(27147)&&has(27148))skills.delay+=3;
}

// Use native ranks and targets without occupying a player's active cast or queuing more procs.
function survivorGearSpell(game,enemy,key,rank){
  const id=({WZ_QUAGMIRE:"ro_wz_quagmire",WZ_FROSTNOVA:"frost_nova"})[key]??upperId(key);
  const skill=survivorRenewal[id];
  if(!skill||rank>skill.rank)return;
  game.schedule(.01,()=>{
    if(game.player.dead||game.state==="over"||!(game.hp>0))return;
    if(skill.target!=="Self"&&(!enemy||enemy.dead||enemy.removed||enemy.hp<=0))return;
    const w={id,rank,survivorCastRank:rank,survivorEquipmentProcRank:rank,element:"neutral",reach:()=>9*32,
      mod:()=>({dmg:0,reach:0,area:0,hit:{survivorEquipmentProc:true}})};
    const aim={kind:"enemy",e:enemy};
    if(key==="WZ_QUAGMIRE")return survivorRenewalSupport(game,w,skill,aim);
    if(key==="WZ_FROSTNOVA")return survivorFrostNovaAttack(game,w,skill,rank);
    return survivorUpperCast(game,w,skill,aim);
  });
}
function survivorTelekinesis(game){
  return Math.max(game.stats?.ext?.upper?.telekinesis??0,game.capsuleUntil?.celinePair>game.time?4:0,
    game.capsuleUntil?.gloveDress>game.time?(game.stats.ext.renewalLoadout.capsuleProcs.gloveDress===2?3:1):0);
}
function survivorCardSetHp(game,next){
  const before=game.hp;
  game.hp=next;
  if(next>before&&typeof survivorReportHeal==="function")survivorReportHeal(game,next-before);
}
function survivorCardTick(game){
  const special=game.stats?.ext?.renewalLoadout?.cardSpecial;
  if(!special||game.hp<=0)return;
  if(special.sealedRegen10||special.sealedRegen15||special.sealedLoss5||special.sealedLoss8){
    const clocks=game.sealedHpClocks??={};
    for(const [key,period,sign] of [["sealedRegen10",10,1],["sealedRegen15",15,1],["sealedLoss5",5,-1],["sealedLoss8",8,-1]]){
      if(!special[key]||game.time<(clocks[key]??period))continue;
      clocks[key]=period*(Math.floor(game.time/period)+1);
      survivorCardSetHp(game,Math.max(1,Math.min(game.stats.maxHp,game.hp+sign*special[key])));
    }
  }
  if(special.amdaraisPeriod&&game.time>=(game.amdaraisNext??special.amdaraisPeriod)){
    const interval=special.amdaraisPeriod;
    game.amdaraisNext=interval*(Math.floor(game.time/interval)+1);
    game.hp=Math.max(1,game.hp-666);
  }
  if(special.ingrid&&game.time>=(game.ingridNext??4)){
    game.ingridNext=4*(Math.floor(game.time/4)+1);
    game.hp=Math.max(1,game.hp-1000*special.ingrid);
  }
  if(special.tickHp&&game.time>=(game.cardHpNext??10)){
    game.cardHpNext=(game.cardHpNext??10)+10;
    survivorCardSetHp(game,Math.max(1,Math.min(game.stats.maxHp,game.hp+special.tickHp)));
  }
}
// A cosmetic overlay uses the existing raid sprites. Never replace the actor or its hitbox.
function survivorCardAppearance(game,delta){
  const p=game.player;
  if(!p?.sprite||!p.view?.addChild)return;
  const key=p.dead?null:game.capsuleUntil?.ankuForm>game.time?"raid_3029":
    game.capsuleUntil?.celine>game.time?"raid_2996":null;
  let form=game.cardAppearance;
  if(form&&form.key!==key){
    form.sprite.destroy();p.sprite.renderable=form.original;
    game.cardAppearance=form=null;
  }
  if(!key)return;
  if(!form){
    const sheet=re.sheet(key);
    if(!sheet?.loaded)return;
    const sprite=new cs(sheet,"idle");
    sprite.scale.set(key==="raid_3029"?.65:.85);
    form=game.cardAppearance={sprite,key,original:p.sprite.renderable};
    p.view.addChild(sprite);p.sprite.renderable=false;
  }
  form.sprite.dir=p.sprite.dir??0;
  form.sprite.play(p.moving?"walk":"idle");
  form.sprite.update(delta*1000);
}
function survivorCardOnHurt(game,enemy,damage,fixed,normal,ranged,kind,random=ge){
  const s=game.stats?.ext?.renewalLoadout?.cardSpecial;
  if(!s||fixed||!enemy||!(damage>0)||!(game.hp>0))return;
  const magic=kind==="magic"||kind==="singleMagic";
  if(!magic&&!normal&&!ranged&&kind!=="weapon")return;
  const fx=game.stats.ext.renewalLoadout.capsuleProcs;
  if(fx?.glovePin===1&&random()<.05)survivorGearSpell(game,enemy,"WZ_QUAGMIRE",3);
  if(fx?.glove&&random()<.05){
    // rAthena 1c330583 archer/dazzler.cpp, Lv.1.
    const {x,y}=game.player;
    game.schedule(3,()=>{
      if(game.player.dead||game.state==="over")return;
      for(const e of game.enemiesInRadius(x,y,14*32)){
        if(!e.dead&&!e.removed&&!survivorEnemyStatusImmune(e))game.applyStatus(e,{src:"ro_dc_scream",stun:4.5,stunChance:.3});
      }
    });
  }
  if(s[4592]&&magic&&random()<.02)survivorRootSpells(game,1,random,4,["stone"],1);
  if(s.ankuChance){
    if(random()<s.ankuChance)survivorRootSpells(game,1,random,3,["curse"],1);
    if(random()<s.ankuChance){
      (game.capsuleUntil??={}).ankuPower=game.time+10;
      game.recomputeStats();
    }
  }
  if(s[31026]&&random()<(magic?.08:.035))
    survivorGearSpell(game,enemy,magic?"SO_ELECTRICWALK":"SO_FIREWALK",5);
  if((s[4648]||s[4650]||s[27025]||s.iceChance)&&!enemy.dead&&!enemy.removed&&!survivorEnemyStatusImmune(enemy)){
    if(!magic&&s[4648]&&random()<.5)
      survivorRenewalSupport(game,{id:"provoke",survivorCastRank:10,reach:()=>9*32},survivorRenewal.provoke,{e:enemy});
    if(magic&&s[4650])game.applyStatus(enemy,{src:"card4650",stun:4.5,stunChance:1});
    if(s[27025]){
      const o=survivorMonsterStatus(game,enemy,"silence",.2,10);
      if(random()<o.chance)enemy.survivorSilenceUntil=Math.max(enemy.survivorSilenceUntil??0,game.time+o.duration);
    }
    if(!magic&&s.iceChance&&random()<s.iceChance)
      enemy.upperFreezingUntil=Math.max(enemy.upperFreezingUntil??0,game.time+10);
  }
  const timeEnchant=fx?.timeEnchant;
  if(timeEnchant&&capsuleTimeProc(game,timeEnchant,true,!magic,magic,random))game.recomputeStats();
  if(!magic)capsuleReaction(game,enemy,random);
  if(s[4413]&&random()<.003*s[4413])survivorSetRenewalBuff(game,"card4413",10,t=>t.ext.cardDodge=30);
  if(s[4417]&&random()<.003*s[4417])survivorSetRenewalBuff(game,"card4417",10,t=>t.ext.cardDefense=10);
  if((magic||normal)&&s[27014]&&random()<.02*s[27014]){
    const token=game.cardRegenToken={};
    for(let n=1;n<=5;n++)game.schedule(n,()=>{if(game.cardRegenToken===token&&game.hp>0)survivorCardSetHp(game,Math.min(game.stats.maxHp,game.hp+1000))});
  }
  for(const [id,rank,rate,card] of s.hurtSkills??[]){
    if(card===4420&&ranged||card!==4419&&card!==4481&&magic!==(id==="ro_sa_landprotector"||id==="ro_pr_lexdivina"))continue;
    if(random()>=(rate+(card===4495&&game.stats.int>=99?35:0))/1000)continue;
    game.schedule(.01,()=>{
      if(game.player.dead||game.state==="over"||game.survivorPermanentSkills?.has(id))return;
      if(card===4495)return survivorApplyKyrieShield(game,id,rank,10,true);
      const skill=survivorRenewal[id];
      if(!skill)return;
      const weapon={id,survivorCastRank:rank,survivorEquipmentProcRank:rank,reach:()=>9*32,mod:()=>({dmg:0,hit:{}})};
      if([4419,4565,4563,4562,4481,27215,27216,27218].includes(card)||id==="meteor_storm"||id==="ro_wz_waterball"){
        if(!enemy.dead&&!enemy.removed)survivorRenewalAttack(game,weapon,skill,{e:enemy});
      }else survivorRenewalSupport(game,weapon,skill,{e:enemy});
    });
  }
  if(magic||!s.reactions)return;
  for(const [status,rate,self,id] of s.reactions){
    if(ranged&&[4170,4439].includes(id))continue;
    if(self)renewalApplyPlayerStatus(game,status,status==="bleeding"?120:status==="poison"?18:10,rate,random);
    if(enemy.dead||enemy.removed||survivorEnemyStatusImmune(enemy))continue;
    if(["freeze","stun","blind"].includes(status)){
      const hit=renewalWeaponStatusHit({[status]:rate},random);
      if(hit[status])game.applyStatus(enemy,hit);
    }else if(status==="stone")survivorStoneCurse(game,enemy,survivorRenewal.stone_curse,1,random,rate/10000);
    else if(status==="bleeding")survivorGunBleeding(game,enemy,1,120,random,"card_bleed",rate/10000);
    else if(status==="poison")survivorEnvenomPoison(game,enemy,1,random,{chance:rate/10000,duration:18,source:"equipment_poison"});
    else if(["sleep","silence","curse"].includes(status)){
      const result=survivorMonsterStatus(game,enemy,status,rate/10000,10);
      const field="survivor"+status[0].toUpperCase()+status.slice(1)+"Until";
      if(random()<result.chance)enemy[field]=Math.max(enemy[field]??0,game.time+result.duration);
    }
  }
}
// Awakening Corruption Root: three independent Lv.2 spells on short physical hits.
// The proc belongs to the wearer, never the monster AI.
function survivorRootSpells(game,count,random,rank=2,statuses=["stone","sleep","curse"],chance=.05){
  const half=(rank*3-.5)*32,{x,y}=game.player;
  for(const status of statuses){
    if(chance<1&&random()>=Math.min(1,count*chance))continue;
    for(const target of game.enemiesInRadius(x,y,Math.SQRT2*half)){
      if(Math.max(Math.abs(target.x-x),Math.abs(target.y-y))>=half||
        !survivorSageOrdinaryTarget(game,target)||survivorEnemyStatusImmune(target)||
        game.walk?.lineClear&&!game.walk.lineClear(x,y,target.x,target.y))continue;
      if(status==="stone"){
        survivorStoneCurse(game,target,{key:"NPC_WIDESTONE",duration:100,duration2:17000},rank,random,1);
        continue;
      }
      const outcome=survivorMonsterStatus(game,target,status,1,18);
      const key=status==="sleep"?"survivorSleepUntil":"survivorCurseUntil";
      if(random()<outcome.chance)target[key]=Math.max(target[key]??0,game.time+outcome.duration);
    }
  }
}
function survivorCardOnHit(game,enemy,hit,damage,random=ge){
  const s=game.stats?.ext?.renewalLoadout?.cardSpecial;
  if(!s||!(damage>0)||hit.final||hit.survivorSecondary||hit.survivorRightLanded===false||hit.survivorEquipmentProc)return;
  if(hit.survivorAttackKind==="magic"){
    if(s[31026]&&random()<.025){
      (game.capsuleUntil??={}).stefanSpeed=game.time+10;
      game.recomputeStats();
    }
    if(s[4412]&&random()<.05*s[4412])survivorSetRenewalBuff(game,"card4412",5,t=>{t.ext.cardCast=.5;t.ext.cardFlee=30});
    if(s[4511]&&!survivorEnemyStatusImmune(enemy)){
      const result=survivorMonsterStatus(game,enemy,"silence",Math.min(1,.1*s[4511]),10);
      if(random()<result.chance)enemy.survivorSilenceUntil=Math.max(enemy.survivorSilenceUntil??0,game.time+result.duration);
    }
    return;
  }
  const basic=hit.src===game.basicAttack&&!hit.part;
  if(!basic&&hit.survivorAttackKind!=="weapon")return;
  if(s[31026]&&random()<.03){
    (game.capsuleUntil??={}).stefanFlee=game.time+10;
    game.recomputeStats();
  }
  if((s[4603]||s[27305])&&(hit.survivorWeaponRange==="melee"||hit.survivorShortWeapon||basic&&!hit.survivorWeaponRange&&!survivorPhysicalRanged(hit.src))){
    if(s[4603])survivorRootSpells(game,s[4603],random,1);
    if(s[27305]&&random()<.02*s[27305])game.schedule(.01,()=>capsuleSpell(game,enemy,"WL_HELLINFERNO",random,true));
  }
  if(s.corruptionRoot&&(hit.survivorWeaponRange==="melee"||hit.survivorShortWeapon||basic&&!survivorPhysicalRanged(hit.src)))
    survivorRootSpells(game,s.corruptionRoot,random);
  if(s[4367]&&game.hp>0&&random()<.05*s[4367])survivorCardSetHp(game,Math.min(game.stats.maxHp,game.hp+Math.floor(.2*damage)));
  for(const rate of s.sealedDrain??[])if(game.hp>0&&random()<.05)survivorCardSetHp(game,Math.min(game.stats.maxHp,game.hp+Math.floor(rate*damage/100)));
  for(const rate of s.sealedHaste??[])if(random()<.005)survivorSetRenewalBuff(game,"sealedHaste",10,t=>t.ext.cardAspd=(t.ext.cardAspd??0)+rate);
  if((s[4276]||s.sealedComa)&&!survivorEnemyStatusImmune(enemy)){
    if(!enemy.def?.boss&&random()<((s[4276]??0)+(s.sealedComa??0))/10000)enemy.hp-=survivorRaidDamage(enemy,Math.max(0,enemy.hp-1),game);
    if(hit.survivorWeaponRange==="melee"||hit.survivorShortWeapon||basic&&!survivorPhysicalRanged(hit.src)){
      const chance=(500*(s[4276]??0)+(s.sealedAilments??0))/10000;
      const status=renewalWeaponStatusHit({stun:Math.round(chance*10000)},random);
      if(status.stun)game.applyStatus(enemy,status);
      for(const name of ["curse","silence"]){
        const result=survivorMonsterStatus(game,enemy,name,chance,10);
        const key=name==="curse"?"survivorCurseUntil":"survivorSilenceUntil";
        if(random()<result.chance)enemy[key]=Math.max(enemy[key]??0,game.time+result.duration);
      }
      survivorGunBleeding(game,enemy,1,120,random,"card_bleed",chance);
      survivorEnvenomPoison(game,enemy,1,random,{chance,duration:18,source:"equipment_poison"});
    }
  }
  if(s[4436]&&(hit.survivorWeaponRange==="melee"||hit.survivorShortWeapon||basic&&!survivorPhysicalRanged(hit.src)))renewalApplyPlayerStatus(game,"bleeding",120,10*s[4436],random);
  if(s[4390])survivorGunBleeding(game,enemy,1,120,random,"card_bleed",.05*s[4390]);
  if(basic&&s[4411]&&random()<.005*s[4411])survivorSetRenewalBuff(game,"card4411",5,t=>{t.ext.cardCrit=100;t.critChance+=1});
  if(s[4425]&&random()<.005*s[4425])survivorSetRenewalBuff(game,"card4425",10,t=>t.ext.cardAspd=100);
}
