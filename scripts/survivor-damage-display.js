// Keep hit calculations and logs numeric. Only abbreviate at the display boundary.
function survivorCompactDamage(value,stats=false){
  const units=stats?["","K","M","B","T","Qa","Qi"]:["","K","M"];
  let n=Math.round(value),i=0;
  const precision=stats?100:10;
  while(i<units.length-1 && Math.round(n*precision)>=1000*precision){
    n/=1000;i++;
  }
  return String(Math.round(n*precision)/precision)+units[i];
}
const survivorDamageGlyphs=new Map();
// MSG action 0 = miss, 1 = guard, 3 = perfect dodge. The two skins share
// ACT timings, but the bubble and the word are separate sprite layers.
function survivorCombatMessage(kind,actor,lift){
  const style=Be.damageStyle;
  if(style!=="digits"&&style!=="han"){
    return kind==="guard"?null:hd(ze("fx_miss",actor.x,actor.y-lift,{add:false,ms:600}),lift);
  }
  const track=survivorMessageTracks[kind];
  const textures=re.sheet("ui_damage_"+style).action("messages").dirs[0];
  const view=new be(),sprites=[];
  view.position.set(actor.x,actor.y-lift);
  let age=0,last=-1;
  function update(ms){
    age+=ms;
    const index=Math.floor(age/track.ms);
    if(index>=track.frames.length)return true;
    if(last===index)return false;
    last=index;
    const layers=track.frames[index];
    for(let i=0;i<layers.length;i++){
      const [id,x,y,alpha,sx,sy]=layers[i];
      if(!sprites[i]){
        const sprite=new ja(textures[id]);
        sprite.anchor.set(.5);
        view.addChild(sprite);sprites.push(sprite);
      }
      const sprite=sprites[i];
      sprite.visible=true;
      sprite.texture=textures[id];
      sprite.alpha=alpha/255;
      sprite.position.set(x*2,y*2);
      sprite.scale.set(sx*2,sy*2);
    }
    for(let i=layers.length;i<sprites.length;i++)sprites[i].visible=false;
    return false;
  }
  update(0);
  return {view,lift,upright:true,update};
}
function survivorCriticalBurst(){
  return Be.criticalBackdrop==="blue"?re.sheet("ui_damage_digits").action("blue").dirs[0][0]:re.iconTextures.get("crit_burst");
}
function survivorDamageGlyph(char,base){
  const key=char+":"+base.frame.width+"x"+base.frame.height;
  if(survivorDamageGlyphs.has(key))return survivorDamageGlyphs.get(key);
  const canvas=document.createElement("canvas");
  canvas.width=base.frame.width;canvas.height=base.frame.height;
  const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  const rows={K:[17,18,20,24,20,18,17],M:[17,27,21,21,17,17,17],".":[0,0,0,0,0,6,6]}[char];
  for(const margin of [1,0]){
    ctx.fillStyle=margin?"#121526":"#fff";
    rows.forEach((bits,y)=>{
      for(let x=0;x<5;x++)if(bits&(16>>x)){
        const px=Math.round(1+x*(w-2)/5),py=Math.round(1+y*(h-2)/7);
        ctx.fillRect(px-margin,py-margin,Math.ceil((w-2)/5)+2*margin,Math.ceil((h-2)/7)+2*margin);
      }
    });
  }
  const texture=base.constructor.from(canvas);
  survivorDamageGlyphs.set(key,texture);
  return texture;
}
class SurvivorDamageNumber extends jP {
  draw(value,color,critical){
    const label=survivorCompactDamage(Math.max(0,value));
    if(Object.hasOwn(survivorDigitStyles,Be.damageStyle)){
      const digits=re.sheet("ui_damage_"+Be.damageStyle).action("a0").dirs[0];
      const tint=Be.damageStyle==="digits"?0xffffff:color;
      const sprites=[];
      let width=0;
      for(const char of label){
        const numeral=digits[char==="K"?10:char==="M"?11:Number(char)];
        const sprite=new ja(numeral??survivorDamageGlyph(char,digits[0]));
        sprite.anchor.set(0,.5);
        sprite.x=width;
        sprite.tint=numeral?tint:color;
        width+=sprite.texture.frame.width-1;
        sprites.push(sprite);
      }
      for(const sprite of sprites)sprite.x-=width/2;
      const burst=critical&&survivorCriticalBurst();
      if(burst){
        const sprite=new ja(burst);
        sprite.anchor.set(.5);
        sprite.scale.set(Math.max(.55,(width+14)/burst.width));
        this.view.addChild(sprite);
      }
      this.view.addChild(...sprites);
      return;
    }
    // Reserve equal-width cells through the original digit renderer so crit
    // bursts, animation and combo setValue updates stay aligned.
    super.draw(Number(label.replace(/[.KM]/g,"0")),color,critical);
    const children=this.view.children,start=children.length-label.length;
    if(critical&&start>0&&Be.criticalBackdrop==="blue"){
      const burst=children[0],width=burst.width;
      burst.texture=survivorCriticalBurst();
      burst.scale.set(width/burst.texture.width);
    }
    for(let i=0;i<label.length;i++){
      if(!/[.KM]/.test(label[i]))continue;
      const sprite=children[start+i];
      sprite.texture=survivorDamageGlyph(label[i],sprite.texture);
    }
  }
}
