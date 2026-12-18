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
function survivorDamageGlyph(char,base){
  if(survivorDamageGlyphs.has(char))return survivorDamageGlyphs.get(char);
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
  survivorDamageGlyphs.set(char,texture);
  return texture;
}
class SurvivorDamageNumber extends jP {
  draw(value,color,critical){
    const label=survivorCompactDamage(Math.max(0,value));
    // Reserve equal-width cells through the original digit renderer so crit
    // bursts, animation and combo setValue updates stay aligned.
    super.draw(Number(label.replace(/[.KM]/g,"0")),color,critical);
    const children=this.view.children,start=children.length-label.length;
    for(let i=0;i<label.length;i++){
      if(!/[.KM]/.test(label[i]))continue;
      const sprite=children[start+i];
      sprite.texture=survivorDamageGlyph(label[i],sprite.texture);
    }
  }
}
