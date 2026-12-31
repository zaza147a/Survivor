// Optional accents live under the existing FX layer, below warnings and damage
// numbers. Never consume native FX slots (some skills use their count to
// decide whether a fallback STR is needed). No simulation clock or random draws.
const survivorCueLists=new WeakMap();
const survivorCueMotion=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
const survivorCueColors={
 Neutral:[0x839ac9,0xdbeeff], Water:[0x2677fc,0x74f5ff], Earth:[0xb36622,0xffcc63],
 Fire:[0xff3827,0xffb326], Wind:[0x00aa99,0x83ffcc], Poison:[0x9829df,0xf5a5ff],
 Holy:[0xf39119,0xffe784], Dark:[0x6627bb,0xe277ff], Ghost:[0x6553ea,0xb2abff],
 Undead:[0xaf1750,0xff759d], Leaf:[0x138564,0xaff577], Rune:[0x7847ee,0x63fcff]
};
const survivorCueArt=new Map();
const survivorSecondaryCues=new Set(["echo","return","link","rune","trap"]);
// Build a white silhouette just once, then share its Pixi GraphicsContext.
// Polygons are in local pixels, radial elements point along +X.
function survivorCueShape(name){
 if(!survivorCueArt.has(name)){
  const pen=new no();
  function path(points,angle=0,x=0,y=0,alpha=1){
   const c=Math.cos(angle),s=Math.sin(angle),p=[];
   for(let i=0;i<points.length;i+=2){
    p.push(x+points[i]*c-points[i+1]*s,y+points[i]*s+points[i+1]*c);
   }
   pen.poly(p).fill({color:0xffffff,alpha});
  }
  function rays(n,points,offset=0){
   for(let i=0;i<n;i++)path(points,i*2*Math.PI/n+offset);
  }
  function sweep(start,end,radius,width,dy=0){
   const edge=[],inner=[];
   for(let i=0;i<=24;i++){
    const t=i/24,a=start+(end-start)*t,r=radius-width*Math.sin(Math.PI*t);
    edge.push(radius*Math.cos(a),dy+radius*Math.sin(a));
    inner.unshift(r*Math.cos(a),dy+r*Math.sin(a));
   }
   path(edge.concat(inner));
  }
  function star(x,y,r){
   path([-r,0,-r*.19,-r*.18,0,-r*1.5,r*.19,-r*.18,r,0,r*.19,r*.18,0,r*1.5,-r*.19,r*.18],0,x,y);
  }
  switch(name){
   case "glint":star(0,0,17);break;
   case "sparks":
    star(-22,-14,4);star(26,-18,6);star(12,24,4);star(-35,9,3);star(2,-36,3);break;
   case "flare":
    for(let i=0;i<12;i++)path([5,0,15,-2,i%2?30:49,0,15,2],i*Math.PI/6,0,0,.56);
    break;
   case "blade":
    path([0,10,-7,-9,-7,-67,-4,-71,-3,-85,0,-92,3,-85,4,-71,7,-67,7,-9]);
    path([-30,-78,-9,-70,0,-76,9,-70,30,-78,22,-66,8,-63,0,-56,-8,-63,-22,-66]);break;
   case "edge":
    path([0,8,-4,-10,-4,-58,0,-51,2,-11]);
    path([-25,-74,0,-65,25,-74,20,-69,0,-61,-20,-69]);star(0,-66,7);star(0,-87,4);break;
   case "petals":
    rays(7,[2,0,10,-8,22,-11,33,-8,46,0,33,8,22,11,10,8],-Math.PI/2);break;
   case "pollen":
    rays(7,[4,0,17,-6,33,-5,42,0,28,-2,20,0,10,4],-Math.PI/2);
    rays(7,[32,0,42,-3,52,0,42,3],-Math.PI/2+Math.PI/7);break;
   case "slash":
    sweep(-2.9,-.08,59,11,38);sweep(-2.25,-.22,69,3,38);break;
   case "streak":
    sweep(-2.81,-.15,57,3,38);break;
   case "shard":
    for(const a of [-.55,0,.55])path([1,0,22,-6,a?49:71,0,22,6],a);break;
   case "split":
    for(const a of [-.55,0,.55])path([3,0,22,-3,a?44:65,0,21,1],a);break;
   case "bolt":
    path([-68,-1,-26,-6,-30,-14,29,-2,52,0,-10,6,-6,14]);break;
   case "fork":
    path([-58,-1,-22,-3,-25,-9,40,0,-16,2,-12,8]);
    path([7,1,37,-13,29,-13,58,-25,35,-16,44,-16,14,1]);
    path([7,1,39,8,32,9,49,19,25,8,30,7]);break;
   case "breath":
    for(const sign of [-1,1]){
     const p=[-92,0,-49,-9,-24,-21,-4,-37,-6,-25,24,-40,11,-22,50,-24,21,-8,68,0];
     path(p.map((v,i)=>i%2?v*sign:v),0,0,0,.84);
    }
    break;
   case "fang":
    for(const sign of [-1,1]){
     const p=[-73,0,-24,-8,10,-28,-2,-12,36,-17,13,-6,56,0,-12,0];
     path(p.map((v,i)=>i%2?v*sign:v));
    }
    break;
   case "crest":
    for(let i=0;i<4;i++)sweep(i*Math.PI/2+.08,(i+1)*Math.PI/2-.08,36,3);
    rays(4,[23,0,34,-4,46,0,34,4]);break;
   case "sigil":
    rays(6,[6,0,17,-5,29,0,17,5,14,3,21,0,16,-2]);break;
   case "rune":
    rays(4,[-20,-24,4,-24,0,-20,-16,-20,-16,-9,-20,-5],Math.PI/4);
    rays(4,[26,0,32,-4,42,0,32,4]);break;
   case "trap":
    rays(4,[9,-2,18,-2,26,-11,26,11,18,2,9,2],Math.PI/4);break;
   case "link":
    rays(2,[0,-12,10,-22,32,0,10,22,0,12,5,12,10,16,25,0,10,-16,5,-12]);break;
   case "echo":
    rays(3,[7,0,22,-7,17,0,31,5,17,4],-.4);break;
   case "return":
    path([-25,-2,-6,-16,-9,-7,13,-7,22,0,19,11,6,15,14,8,14,2,8,0,-9,1,-6,10]);break;
   case "grove":
    for(let i=-2;i<=2;i++)path([0,0,11,-7,26,-8,41,0,27,-2,17,0,31,1,39,2,23,8,12,7],i*.66-Math.PI/2,0,12);
    break;
   case "shield":
    path([0,-26,24,-15,21,7,14,18,0,28,-14,18,-21,7,-24,-15],0,0,0,.35);
    for(const d of [-1,1]){
     const p=[0,-28,26,-16,23,7,14,20,0,30,15,12,19,5,21,-13,0,-23];
     path(p.map((v,i)=>i%2?v:v*d));
    }
    break;
   case "heal":rays(4,[0,-5,15,-5,15,5,0,5]);break;
  }
  survivorCueArt.set(name,pen);
 }
 return survivorCueArt.get(name).clone();
}

// Build only on a visible frame. Animate transforms, never rebuild paths per tick.
function survivorCueView(cue){
 const view=new be(),[shade,light]=survivorCueColors[cue.element]??survivorCueColors.Neutral;
 const white=0xfffef4,style=cue.style,angle=cue.angle;
 const layers=[];
 function part(shape,color,alpha=1,size=1,turn=0,spin=0,dx=0,dy=0,rise=0){
  const art=survivorCueShape(shape);
  art.tint=color;
  view.addChild(art);
  layers.push({art,alpha,size,turn,spin,dx,dy,rise});
 }
 function pair(shape,detail,turn,spin=0,dx=0,dy=0){
  part(shape,shade,.88,1.12,turn,spin,dx,dy);
  part(shape,light,.94,1,turn,spin,dx,dy);
  part(detail,white,1,1,turn,spin,dx,dy);
 }
 const dx=Math.cos(angle),dy=Math.sin(angle);
 switch(style){
  case "sword":
   part("flare",light,.7,1.1);
   pair("blade","edge",-.1,0,0,-57);
   part("sparks",white,1,1.2,0,.25,0,0,14);break;
  case "burst":case "bloom":
   part("petals",shade,.92,1,0,-.55);
   part("pollen",light,1,1,0,-.55);
   part("petals",light,.83,.62,.2,.7);
   part("pollen",white,.86,.6,.2,.7);
   if(style==="burst")part("flare",white,.85,1.4,.14,.4);
   part("sparks",light,1,1.25,0,-.5,0,0,15);break;
  case "slash":pair("slash","streak",angle-.87,1.22);break;
  case "breath":pair("breath","fang",angle,0,-31*dx,-31*dy);break;
  case "shard":pair("shard","split",angle,0,18*dx,18*dy);break;
  case "bolt":pair("bolt","fork",angle,0,-21*dx,-21*dy);break;
  case "grove":
   part("grove",shade,.98,1.15,0,0,0,0,16);
   part("grove",light,.96,1,0,0,0,0,16);
   part("sparks",white,1,1.25,0,.5,0,0,25);break;
  case "heal":case "shield":
   part(style,shade,1,1.2,0,0,0,0,13);
   part(style,light,1,1,0,0,0,0,13);
   part("sparks",white,1,1,0,.5,0,0,23);break;
  case "echo":case "return":case "link":{
   const turn=style==="link"?0:angle,spin=style==="echo"?1.3:0;
   part(style,shade,1,1.24,turn,spin);
   part(style,light,1,1,turn,spin);break;
  }
  default:{
   const ring=style==="sigil"?"crest":"rune";
   part(ring,shade,.93,1.15,0,.75);
   part(ring,light,1,1,0,.75);
   if(style!=="rune")part(style,light,.9,.96,0,-.9);
   part("sparks",white,1,1.1,.25,-.65,0,0,12);
  }
 }
 if(style!=="rune"&&style!=="heal")part("glint",white,.93,style==="sword"?1.3:.7);
 cue.view=view;
 cue.layers=layers;
}
function survivorHideCues(){
 return survivorCueMotion?.matches||typeof document!=="undefined"&&document.hidden||
  typeof Be!=="undefined"&&(Be.fxOpacity===0||Be.fxQuality==="low");
}
function survivorRemoveCue(list,i){
 list[i].view?.destroy({children:true});
 list.splice(i,1);
}
function survivorSkillCue(g,target,style,element,channel,origin){
 if(!g.fxLayer?.addChild||!g.fxRoom?.(true)||!g.screenPos||!g.pixelScale||
    !Number.isFinite(g.time)||!Number.isFinite(target?.x)||!Number.isFinite(target?.y)||survivorHideCues())return;
 let list=survivorCueLists.get(g.fxLayer);
 if(!list)survivorCueLists.set(g.fxLayer,list=[]);
 const quality=typeof survivorVisualQuality==="function"?survivorVisualQuality(g):typeof Be!=="undefined"?Be.fxQuality:null;
 if(quality==="low")return;
 const small=typeof tt!=="undefined"&&tt,medium=quality==="mid";
 const cap=small?3:medium?5:9;
 const extra=survivorSecondaryCues.has(style);
 const gap=small ? .25 : extra ? .13 : .10;
 // Impacts can be queued before this frame's cleanup. A finisher may
 // displace an older accent, but never recreate it for a second victim.
 for(let i=list.length-1;i>=0;i--){
  const c=list[i],age=g.time-c.start;
  if(age>=c.seconds||age<0)survivorRemoveCue(list,i);
  else if(c.channel===channel&&age<gap||channel==="support"&&c.style==="heal"&&age===0)return;
 }
 const {x,y}=target,follow=target===g.player;
 if(!follow&&g.inView&&!g.inView(x,y))return;
 if(list.length>=cap-Number(extra)){
  if(style!=="burst")return;
  const victim=list.findIndex(c=>c.style==="bloom"||c.style==="echo");
  survivorRemoveCue(list,Math.max(0,victim));
 }
 let angle=0;
 if(!follow&&g.player){
  const source=Number.isFinite(origin?.fromX)&&Number.isFinite(origin?.fromY)?{x:origin.fromX,y:origin.fromY}:g.player;
  const a=g.world3d?.project?.(source.x,source.y)??source;
  const b=g.world3d?.project?.(x,y)??target;
  angle=Math.atan2(b.y-a.y,b.x-a.x);
 }
 if(!Object.hasOwn(survivorCueColors,element))element=renewalCanonicalElement(element)??"Neutral";
 list.push({style,element,channel,x,y,angle,follow,start:g.time,
  seconds:extra ? .28 : style==="burst" ? .54 : (style==="sword"||follow) ? .47 : .36,
  size:(small ? .83 : 1)*(style==="burst" ? 1.55 : style==="bloom" ? .86 : 1)});
}
function survivorRenderSkillCues(g){
 const list=survivorCueLists.get(g.fxLayer);
 if(!list?.length)return;
 const hide=survivorHideCues();
 for(let i=list.length-1;i>=0;i--){
  const c=list[i],t=(g.time-c.start)/c.seconds;
  if(hide||t>=1||t<0){
   survivorRemoveCue(list,i);
   continue;
  }
  const {x,y}=c.follow?g.player:c,scale=g.pixelScale(x,y);
  if(!(scale>0)){
   if(c.view)c.view.visible=false;
   continue;
  }
  if(!c.view){
   survivorCueView(c);
   g.fxLayer.addChild(c.view);
  }
  const p=g.screenPos(x,y,c.follow?45:32),open=1-(1-Math.min(t*3.5,1))**3;
  const spread=1-(1-t)**2,fade=Math.min(1,(1-t)*1.6);
  c.view.visible=true;
  c.view.position.set(p.x,p.y);
  c.view.scale.set(scale*c.size);
  for(const l of c.layers){
   const a=l.art;
   a.alpha=l.alpha*fade;
   a.rotation=l.turn+l.spin*spread;
   a.position.set(l.dx*(1-open),l.dy*(1-open)-l.rise*spread);
   a.scale.set(l.size*(.55+.35*open+.23*spread));
  }
 }
}

function survivorImpactStyle(skill,hit){
 switch(skill?.key){
  case "CD_LEX_EXPIATRIX":return "sword";
  case "AG_ALL_BLOOM":return hit.survivorBloomFinale?"burst":"bloom";
  case "DK_DRAGONIC_BREATH":return "breath";
  case "WH_FRAGMENT_BOLT":return "shard";
  case "BO_RAMPANT_VINE":return "grove";
 }
 if(hit.survivorElementalBoltKey)return "bolt";
 if(skill?.key?.includes("TRAP"))return "trap";
 if(skill?.magic||hit.survivorAttackKind==="magic"||hit.survivorAttackKind==="singleMagic")return "sigil";
 return (hit.survivorWeaponRange?hit.survivorWeaponRange==="ranged":skill?.ranged)?"shard":"slash";
}
function survivorSkillHitCue(g,e,h,core){
 if(!g.fxLayer)return;
 if(h.runeEcho){
  const back=!!h.runeReturn;
  survivorSkillCue(g,e,back?"return":"echo",back?"Holy":"Rune",back?"return":"echo");
  return;
 }
 const skill=survivorRenewal[h.src];
 if(skill?.tier===4||h.survivorElementalBoltKey){
  const style=survivorImpactStyle(skill,h);
  survivorSkillCue(g,e,style,h.element??skill?.element??"Neutral",style==="burst"?style:h.src,h);
 }
 if(core){
  const tags=core.tags??runeCatalog[core.id-1]?.tags;
  const style=h.runeLink?"link":tags?.includes("陷阱")?"trap":tags?.includes("召喚")?"grove":"rune";
  survivorSkillCue(g,e,style,style==="grove"?"Leaf":"Rune","core-"+core.id);
 }
}
function survivorSupportCue(g,s){
 const tree=["BO_WOODENWARRIOR","BO_WOODEN_FAIRY","BO_HELLTREE","BO_CREEPER"].includes(s.key);
 const style=tree?"grove":s.key.includes("SHIELD")?"shield":"sigil";
 survivorSkillCue(g,g.player,style,tree?"Leaf":"Holy",tree?"grove":"support");
}
