// Shared by the download button and the sample layout. Rows grow for long names.
function survivorExportStones(stones={}){
 return Object.entries(costumeSlots).map(([key,slot])=>{
  const name=stones[key]||"";
  const suffix="("+slot+")";
  return {slot,name:name.endsWith(suffix)?name.slice(0,-suffix.length):name};
 });
}
async function survivorGearCanvas(front,back,stones,sample=false){
 const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
 const width=1480,margin=44,body=width-margin*2;
 const font=(size,bold=false)=>ctx.font=(bold?"700 ":"500 ")+size+'px "Microsoft JhengHei","Noto Sans TC",sans-serif';
 const wrap=(text,max)=>{
  const out=[];
  let line="";
  for(const part of (text||"—").split("、")){
   const word=line?"、"+part:part;
   if(line&&ctx.measureText(line+word).width>max){out.push(line);line=""}
   for(const ch of (line?word:part)){
    if(line&&ctx.measureText(line+ch).width>max){out.push(line);line=""}
    line+=ch;
   }
  }
  out.push(line);
  return out;
 };
 const sections=[{rows:front,heads:["部位","裝備","附魔","卡片"],xs:[72,190,673,1120],tint:"#27529b",bg:"#dce9fc"},
                 {rows:back,heads:["部位","影裝","影裝附魔"],xs:[72,190,673],tint:"#116659",bg:"#d4efe9"}];
 let height=128;
 for(const section of sections){
  height+=64+28;
  for(const row of section.rows){
   row.cells=[row.name,row.enchants,...(section.rows===front?[row.cards]:[])].map((text,i)=>{
    font(i?23:25,!i);
    return wrap(text,(section.xs[i+2]??(width-margin))-section.xs[i+1]-(i?38:104));
   });
   row.h=Math.max(80,26+Math.max(...row.cells.map(c=>c.length))*34);
   height+=row.h;
  }
 }
 await Promise.all([...front,...back].map(async row=>{
  if(!row.icon)return;
  const img=new Image();
  img.src=row.icon;
  try{await img.decode();row.img=img}catch{/* Keep the name when an icon is unavailable. */}
 }));
 const stoneWidth=body/stones.length;
 font(24,true);
 const names=stones.map(row=>wrap(row.name,stoneWidth-38));
 const stoneHeight=68+Math.max(...names.map(lines=>lines.length))*33;
 canvas.width=width;canvas.height=height+64+stoneHeight+42;
 function box(x,y,w,h,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
 }
 function draw(text,x,y,size,color,bold=false){
  font(size,bold);ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(text,x,y);
 }
 box(0,0,width,canvas.height,0,"#eff4fb");
 box(0,0,width,102,0,"#142d54");
 box(48,30,7,42,3,"#66d5c2");
 draw("裝備一覽",78,52,40,"#ffffff",true);
 if(sample)draw("範例配裝",288,54,23,"#b2cff6");
 ctx.textAlign="right";draw("RO  /  SURVIVOR",width-48,53,24,"#b4d5ff",true);ctx.textAlign="left";
 let y=128;
 for(const {rows,heads,xs,tint,bg} of sections){
  box(margin,y,body,64,[16,16,0,0],bg);
  heads.forEach((name,i)=>draw(name,xs[i],y+33,25,tint,true));
  y+=64;
  rows.forEach((row,j)=>{
   const mid=y+row.h/2;
   box(margin,y,body,row.h-1,j===rows.length-1?[0,0,16,16]:0,j%2?"#f9fbff":"#ffffff");
   draw(row.slot,xs[0],mid,22,tint,true);
   if(row.img){
    box(xs[1],mid-25,50,50,10,"#edf2f9");
    const k=42/Math.max(row.img.width,row.img.height);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(row.img,xs[1]+25-row.img.width*k/2,mid-row.img.height*k/2,row.img.width*k,row.img.height*k);
   }
   row.cells.forEach((lines,i)=>lines.forEach((line,n)=>{
    draw(line,xs[i+1]+(i?0:64),mid+(n-(lines.length-1)/2)*34,i?23:25,line==="—"?"#9baac2":i===1?"#59447d":i===2?"#265d63":"#172f52",!i);
   }));
   y+=row.h;
  });
  y+=28;
 }
 box(margin,y,body,64,[16,16,0,0],"#e9e2fb");
 draw("時裝附魔石",72,y+33,25,"#634398",true);
 y+=64;
 box(margin,y,body,stoneHeight,[0,0,16,16],"#fff");
 ctx.textAlign="center";
 stones.forEach(({slot},i)=>{
  const x=margin+(i+.5)*stoneWidth;
  if(i)box(margin+i*stoneWidth,y+18,2,stoneHeight-36,0,"#e9e5f4");
  draw(slot,x,y+28,21,"#745e9a",true);
  names[i].forEach((line,k)=>draw(line,x,y+64+k*33,24,line==="—"?"#9baac2":"#362957",true));
 });
 return canvas;
}

async function survivorExportEquipment(c,getItem,button){
 if(button.disabled)return;
 button.disabled=true;
 button.textContent="製作中…";
 try{
  const slots={head_top:"頭上",head_mid:"頭中",head_low:"頭下",armor:"鎧甲",garment:"披肩",shoes:"鞋子",weapon:"武器",shield:"副手",acc1:"飾品一",acc2:"飾品二"};
  const front=Object.entries(slots).map(([key,slot])=>{
   const item=c.equipped[key]&&getItem(c.equipped[key]);
   if(!item)return {slot};
   const name=(item.refine?"+"+item.refine+" ":"")+(item.equipmentGrade&&/^[ABCD]$/.test(item.equipmentGrade)?"["+item.equipmentGrade+"] ":"")+ea({...item,refine:0,affixes:[]});
   const enchants=Array.from(enchantSlots(item).keys(),i=>enchantEntry(item,i)?.name?.replace(/。$/,"")).filter(Boolean).join("、");
   return {slot,name,icon:survivorGearDetailImage(item.itemId),enchants,cards:item.cards.filter(Boolean).map(id=>jt(id)).join("、")};
  });
  const wallet=Pt(),gear=shadowGear(wallet,c);
  const back=Object.entries({weapon:"手套",shield:"神盾",armor:"鎧甲",shoes:"戰靴",acc1:"耳環",acc2:"墜子"}).map(([key,slot])=>{
   const item=gear[key];
   if(!item)return {slot};
   const icon=document.createElement("span");
   icon.innerHTML=shadowItemIcon(item.id);
   return {slot,name:(item.r?"+"+item.r+" ":"")+shadowBook[item.id].name,icon:icon.firstChild.src,enchants:(item.lines??[]).filter(Boolean).map(line=>line.replace(/(?: 傷害 \+2%，每| 每 \+).*$/,"")).join("、")};
  });
  const stones=survivorExportStones(costumeState(wallet,c).stones);
  const canvas=await survivorGearCanvas(front,back,stones);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  if(!blob)throw Error("PNG");
  const link=document.createElement("a");
  link.download="Survivor-裝備一覽.png";link.href=URL.createObjectURL(blob);
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 }catch(err){
  console.error(err);
  window.alert("裝備圖片匯出失敗，請重試。");
 }finally{button.textContent="匯出圖片";button.disabled=false}
}
