import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {upperNames} from './survivor-ro-job-progress.mjs';

const source=['rune-data','rune-defense','rune-auras','runes','gear-export'].map(name=>
 fs.readFileSync(new URL('./survivor-'+name+'.js',import.meta.url),'utf8')).join('\n');
const hero={id:'hero',newPayonEnabled:true,level:285,upperJob:'dragon_knight',equipped:{}};
const mage={...hero,upperJob:'arch_mage'};
const full={
 holes:{one:2,two:3,defense:6,aura:3},threshold:8,
 one:{core:5,pair:'猛觸',triggerIds:['flame','water']},two:{core:3,pair:'擊暴'},
 defense:{core:'盾',pair:'靈固息守堅危'},aura:{core:'肉雷',pair:'啟賦',sand:true}
};

// Use full-em glyphs to exercise wrapping, and record the actual canvas draw calls.
function canvasStub(){
 const labels=[],boxes=[];
 const size=()=>Number(/(\d+)px/.exec(ctx.font)[1]);
 const ctx={
  beginPath(){},fill(){},roundRect(x,y,w,h){boxes.push({x,y,w,h})},
  measureText(text){return {width:[...text].length*size()}},
  fillText(text,x,y){
   const width=this.measureText(text).width;
   const left=x-(this.textAlign==='right'?width:this.textAlign==='center'?width/2:0);
   labels.push({text,left,right:left+width,y,size:size()});
  }
 };
 return {labels,boxes,getContext:()=>ctx,toBlob(done,type){done({type})}};
}
function setup(wallet={}){
 const canvases=[],downloads=[];
 const api=vm.runInNewContext(source+'\n;({survivorRuneRows,survivorGearCanvas,survivorExportEquipment,runePlan,runeRemember})',{
  upperNames,we:{flame:{name:'龍之氣息'},water:{name:'龍之氣息-水'}},survivorRenewal:{},
  Pt:()=>wallet,shadowGear:()=>({}),costumeState:()=>({stones:{top:'範例石(頭上)'}}),costumeSlots:{top:'頭上'},
  document:{body:{append(){}},createElement(tag){
   if(tag==='canvas'){const canvas=canvasStub();canvases.push(canvas);return canvas}
   if(tag==='a')return {click(){downloads.push([this.download,this.href])},remove(){}};
   assert.fail(tag);
  }},
  URL:{createObjectURL:blob=>blob.type},setTimeout(){},console,window:{alert:assert.fail}
 });
 return {...api,canvases,downloads};
}
const textOf=canvas=>canvas.labels.map(line=>line.text).join('\n');

test('自創配置列出技能、核心、各欄孔數、完整輔助、輪放順序與切換門檻',()=>{
 const {survivorRuneRows,runePlan}=setup();
 const rows=survivorRuneRows(runePlan(full));
 assert.deepEqual(Array.from(rows,r=>r.slot),['攻擊一 · 2 孔','攻擊二 · 3 孔','防禦 · 6 孔','光環 · 3 孔','雙核心']);
 assert.equal(rows[0].name,'活力之源（普攻） · 血刃狂戰');
 assert.equal(rows[0].details,'連續猛擊、暴擊時施放\n輪放順序　龍之氣息 → 龍之氣息-水');
 assert.equal(rows[1].name,'神龍貫刺 · 龍牙鑽');
 assert.equal(rows[1].details,'多重打擊、暴擊傷害');
 assert.equal(rows[2].name,'AA 盾');
 assert.match(rows[2].details,/符文格擋或閃避機率 .*直接受傷額外減少 12%/);
 assert.equal(rows[3].name,'血肉（沙姿態）、雷霆');
 assert.equal(rows[3].details,'啟蒙、賦予');
 assert.match(rows[4].name,/8 隻/);
});

test('套組省略孔數，支援單一輪放、空欄、關閉切換，只有血肉顯示姿態',()=>{
 const {survivorRuneRows,runePlan}=setup();
 const rows=survivorRuneRows({one:{core:5,pair:'觸',triggerId:'water'},aura:{core:'肉',pair:''},threshold:0});
 assert.ok(rows.every(r=>!r.slot.includes('孔')));
 assert.match(rows[0].details,/輪放順序　龍之氣息-水/);
 assert.equal(rows[1].name,'未裝備');
 assert.equal(rows[2].name,'未裝備');
 assert.equal(rows[3].name,'血肉（血姿態）');
 assert.equal(rows[3].details,'無輔助');
 assert.match(rows[4].name,/0（關閉）/);
 assert.equal(survivorRuneRows({aura:{core:'雷',pair:'',sand:true}})[3].name,'雷霆');
 assert.equal(survivorRuneRows(runePlan())[3].name,'未啟用');
 const unknown=survivorRuneRows({one:{core:5,pair:'觸',triggerId:'private-id'}});
 assert.doesNotMatch(unknown[0].details,/private-id/);
});

test('多行輔助完整繪於欄位及各列內，範例和一般版維持原高度',async()=>{
 const {survivorRuneRows,survivorGearCanvas}=setup();
 const rows=survivorRuneRows(full),stones=[{slot:'頭上',name:'範例石'}];
 const plain=await survivorGearCanvas([],[],stones);
 const sample=await survivorGearCanvas([],[],stones,true,rows);
 assert.equal(plain.height,128+2*(64+28)+64+68+33+42);
 assert.equal(sample.height,plain.height);
 assert.match(textOf(sample),/範例配裝/);
 assert.doesNotMatch(textOf(sample),/自創符文/);
 const image=await survivorGearCanvas([],[],stones,false,rows);
 assert.ok(image.height>plain.height+64+28+5*80);
 const labels=image.labels.filter(line=>line.y>image.labels.find(l=>l.text==='自創符文').y&&
  line.y<image.labels.find(l=>l.text==='時裝附魔石').y);
 for(const {left,right,y,size} of labels){
  assert.ok(right<=({72:284,284:720,720:image.width-44})[left]);
  assert.ok(image.boxes.some(b=>b.x===44&&y-size/2>=b.y&&y+size/2<=b.y+b.h&&b.y+b.h<=image.height));
 }
 const drawn=labels.map(l=>l.text).join('').replaceAll('、','');
 const expected=rows.map(r=>r.slot+r.name+r.details).join('').replace(/[、\n]/g,'');
 assert.equal(drawn,expected);
 assert.match(textOf(image),/時裝附魔石.*範例石/s);
});

test('按匯出只加入當前自創角色配置，其他職業、其他角色及一般模式不帶入',async()=>{
 const wallet={customRunes:{hero:full,other:{one:{core:15,pair:''},aura:{core:'旗',pair:''}}}};
 const {survivorExportEquipment,downloads,canvases}=setup(wallet);
 const button={};
 for(const c of [hero,{...mage,id:'other'},{...hero,newPayonEnabled:false},mage,{...hero,id:'empty'}]){
  await survivorExportEquipment(c,()=>null,button);
  assert.equal(button.disabled,false);
  assert.deepEqual(downloads.at(-1),['Survivor-裝備一覽.png','image/png']);
 }
 assert.equal(downloads.length,5);
 assert.match(textOf(canvases[0]),/自創符文.*血刃狂戰.*沙姿態.*範例石/s);
 assert.doesNotMatch(textOf(canvases[0]),/抗爭之旗/);
 assert.match(textOf(canvases[1]),/火種寄生.*抗爭之旗/s);
 assert.doesNotMatch(textOf(canvases[1]),/血刃狂戰/);
 assert.doesNotMatch(textOf(canvases[2]),/自創符文|切換門檻|血肉/);
 assert.doesNotMatch(textOf(canvases[3]),/血刃狂戰|AA 盾|血肉|火種寄生/);
 assert.match(textOf(canvases[4]),/自創符文.*未裝備.*未啟用/s);
});

test('同一角色多職業記憶採當前職業和實際孔數，匯出不更動存檔',async()=>{
 const wallet={customRunes:{}};
 const {survivorExportEquipment,canvases,runePlan,runeRemember}=setup(wallet);
 const current=runePlan({one:{core:15,pair:'咒'},aura:{core:'旗',pair:''},threshold:0});
 wallet.customRunes.hero=runeRemember(full,mage,current,hero);
 const before=JSON.stringify(wallet);
 for(const c of [hero,mage])await survivorExportEquipment(c,()=>null,{});
 assert.match(textOf(canvases[0]),/攻擊一 · 1 孔.*血刃狂戰.*連續猛擊.*沙姿態.*切換門檻 · 8 隻/s);
 assert.doesNotMatch(textOf(canvases[0]),/暴擊時施放|輪放順序|賦予|火種寄生|抗爭之旗/);
 assert.match(textOf(canvases[1]),/火種寄生.*法術暴擊.*抗爭之旗.*切換門檻 · 0（關閉）/s);
 assert.doesNotMatch(textOf(canvases[1]),/血刃狂戰|AA 盾|血肉/);
 assert.equal(JSON.stringify(wallet),before);
});
