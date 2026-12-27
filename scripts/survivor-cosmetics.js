// Local display options. The first STR stays on the ground and the second
// faces the camera. Both use the same world position and game clock.
const survivorStepStyles = {
  bare:["赤足"],
  fire:["熔岩裂痕","bottom_crack","top_fire"],
  paw:["柴犬腳印","shibasays"],
  panda:["熊貓腳印","bottom_panda_basic","panda"],
  candy:["彩虹熊貓","panda_bottom_color","panda"],
  azure:["藍蝶","","butterfly_blue"],
  violet:["紫蝶","","butterfly_purple"],
  honey:["金蝶","","butterfly_yellow"],
  divine:["聖光","divine_bottom","divine"],
  blue:["藍色貓掌","nyar_blue_bottom","nyar_blue"],
  purple:["紫色貓掌","nyar_purple_bottom","nyar_purple"],
  pink:["黑龍幻影","fp_dragon_face_basic_bottom_pink","fp_dragon_face_basic_pink"],
  dragon:["小黑龍","fp_dragon_face_3d_bottom","fp_dragon_face_3d"],
  dumpling:["小籠包","dumpling_bottom","dumpling"],
  redStar:["紅星","bottom_red","red"],
  goldStar:["金星","bottom_yellow","yellow"],
  violetStar:["紫星","bottom_purple","purple"],
  victory:["勝利紀念","victory_bottom","victory"]
};
const survivorDigitStyles = {classic:"經典數字",digits:"彩色數字",han:"韓文數字"};
function survivorCosmeticRows(){
  function row(key,label,hint,options){
    return `<label class="opt-row survivor-look-setting"><span><b>${label}</b><small>${hint}</small></span>
      <select data-cosmetic="${key}" aria-label="${label}">${Object.entries(options).map(([value,text])=>
        `<option value="${value}"${Be[key]===value?" selected":""}>${text}</option>`).join("")}</select></label>`;
  }
  return row("damageStyle","傷害字型","彩色、韓文同步切換未命中、格擋及完全迴避提示",{default:"預設",...survivorDigitStyles})+
    row("criticalBackdrop","暴擊底圖","對敵人造成暴擊時的數字背景",{red:"紅色（預設）",blue:"藍色"})+
    row("footprint","足跡特效","戰鬥中移動時顯示",{off:"關閉",...Object.fromEntries(Object.entries(survivorStepStyles).map(([id,[name]])=>[id,name]))});
}
function survivorStepTracks(style){
  const list=Object.hasOwn(survivorStepStyles,style)&&survivorStepStyles[style];
  if(!list)return [];
  return list.slice(1).flatMap((file,i)=>file?[{id:"step_"+file,ground:i===0}]:[]);
}
function survivorLoadSteps(tracks){
  for(const {id} of tracks){
    if(!re.strs.has(id))re.strs.set(id,{
      data:{fps:60,layers:[],ready:false},stepAtlas:id.slice(5),loading:null
    });
    re.str(id);
  }
}
// Only the currently rendered style can retry. No timer survives a scene change.
function survivorStepsReady(tracks){
  let ready=true;
  for(const track of tracks){
    const entry=re.strs.get(track.id);
    if(entry?.data.ready)continue;
    ready=false;
    if(!entry||entry.loading||track.retries>=3)continue;
    const now=performance.now();
    track.retryAt??=now+500*2**(track.retries??0);
    if(now<track.retryAt)continue;
    track.retryAt=null;
    track.retries=(track.retries??0)+1;
    re.str(track.id);
  }
  return ready;
}
function survivorSetCosmetic(input){
  const key=input.dataset.cosmetic;
  if(!["footprint","damageStyle","criticalBackdrop"].includes(key))return;
  Eo({[key]:input.value});
  if(key==="footprint")survivorLoadSteps(survivorStepTracks(input.value));
}
function survivorBareStep(game,side,x,y,dx,dy){
  const view=new be(),print=new ja(re.sheet("ui_footprints").action("a0").dirs[0][side]);
  print.anchor.set(.5);
  view.addChild(print);
  let age=0;
  return {view,sprites:[print],update(ms){
    age+=ms;
    if(age>=1200)return true;
    const a=game.screenPos(x,y),b=game.screenPos(x+dx,y+dy);
    const squash=game.world3d.groundSquashAt(x,y);
    print.rotation=Math.atan2((b.y-a.y)/Math.max(.01,squash),b.x-a.x)+Math.PI/2;
    print.alpha=Math.min(.8,(1200-age)/550);
    return false;
  }};
}
// Render-only. Footprints never take combat FX slots, consume combat RNG,
// or queue work for the hidden-tab / offline simulation.
function survivorRenderSteps(game){
  const p=game.player,style=Be.footprint;
  const enabled=Be.fxOpacity>0&&Object.hasOwn(survivorStepStyles,style)&&!document.hidden;
  let s=game.survivorSteps;
  if(s&&(!enabled||s.style!==style)){
    s.layer.destroy({children:true});
    game.survivorSteps=s=null;
  }
  if(!enabled)return;
  const now=game.time;
  if(!s){
    const tracks=survivorStepTracks(style);
    survivorLoadSteps(tracks);
    const layer=new be();
    game.fxLayer.addChildAt(layer,0);
    game.survivorSteps=s={style,layer,tracks,marks:[],x:p.x,y:p.y,at:now,travel:0,last:-1,side:0};
  }
  if(!s.ready)s.ready=survivorStepsReady(s.tracks);
  const elapsed=Math.max(0,now-s.at),dx=p.x-s.x,dy=p.y-s.y,dist=Math.hypot(dx,dy);
  const large=style==="panda"||style==="candy"||style==="pink"||style==="victory";
  const stride=Math.max(large?70:47,Be.fxQuality==="high"?0:Be.fxQuality==="mid"?63:85);
  const cap=Be.fxQuality==="high"?6:Be.fxQuality==="mid"?4:2;
  // Never draw a connecting trail across a warp or a background catch-up.
  if(!p.moving||p.dead||dist>145||elapsed>.6)s.travel=0;
  else if(dist>0){
    s.travel+=dist;
    if(s.travel>=stride&&now-s.last>=.16&&s.ready){
      s.travel%=stride;
      s.last=now;
      // The world FX plane is composited over the actor. Leave space for
      // the player's legs and HP bar, especially on wide emblem tracks.
      const gap=large?42:18;
      const mark={x:p.x-gap*dx/dist,y:p.y-gap*dy/dist,born:now,parts:[]};
      if(style==="bare"){
        const fx=survivorBareStep(game,s.side,mark.x,mark.y,dx,dy);
        s.side^=1;
        mark.parts.push({fx,ground:true});
        s.layer.addChild(fx.view);
      }
      for(const {id,ground} of s.tracks){
        const fx=xt(id,mark.x,mark.y,large ? .66 : ground ? .87 : .76);
        if(!fx)continue;
        // Shiba is authored below canvas centre. Anchor its paw to the ground.
        if(style==="paw")fx.inner.y=(320-fx.data.layers[0].keys[0].pos[1])*fx.inner.scale.y;
        mark.parts.push({fx,ground});
        s.layer.addChild(fx.view);
      }
      s.marks.push(mark);
    }
  }
  s.at=now;s.x=p.x;s.y=p.y;
  for(let i=s.marks.length-1;i>=0;--i){
    const mark=s.marks[i],{x,y,parts}=mark;
    const pos=game.screenPos(x,y),scale=game.pixelScale(x,y);
    for(let j=parts.length-1;j>=0;--j){
      const {fx,ground}=parts[j];
      if(i<s.marks.length-cap||fx.update(mark.born===now?0:elapsed*1000)){
        fx.view.destroy({children:true});parts.splice(j,1);continue;
      }
      fx.view.position.set(pos.x,pos.y);
      fx.view.scale.set(scale,ground?scale*game.world3d.groundSquashAt(x,y):scale);
      fx.view.visible=scale>0;
    }
    if(!parts.length)s.marks.splice(i,1);
  }
}
