// node scripts/audit-rune-six.mjs [60-second --balance output files...]
// Count unordered legal sets independently of the candidate scoring model.
// Report observed maxima only. A covered cell does not certify all of its sets.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source=['custom-gauntlet','rune-data','rune-defense','rune-auras','runes','rune-zones']
 .map(name=>fs.readFileSync(new URL('./survivor-'+name+'.js',import.meta.url),'utf8')).join('\n');
const {runeCatalog,runePair,runeConflicts,runeVitals}=vm.runInNewContext(
 source+'\n;({runeCatalog,runePair,runeConflicts,runeVitals})',{});
const edges=[...runeConflicts];
for(let i=0;i<runeVitals.length;i++){
 for(const c of runeVitals.slice(i+1))edges.push(runeVitals[i]+c);
}
const memo=new Map();
function count(chars,slots){
 if(slots===0)return 1;
 if(chars.length<slots)return 0;
 const key=slots+chars;
 if(memo.has(key))return memo.get(key);
 // For any conflict, partition by whether the first support is present.
 const edge=edges.find(([a,b])=>chars.includes(a)&&chars.includes(b));
 let n=1;
 if(edge){
  const first=edge[0],rest=chars.replace(first,'');
  const allowed=[...rest].filter(c=>!edges.some(e=>e.includes(first)&&e.includes(c))).join('');
  n=count(rest,slots)+count(allowed,slots-1);
 }else{
  for(let j=1;j<=slots;j++)n=n*(chars.length+1-j)/j;
 }
 assert.ok(Number.isSafeInteger(n));
 memo.set(key,n);
 return n;
}
const rows=new Map();
for(const row of runeCatalog){
 const chars=row.allow;
 assert.equal(new Set(chars).size,chars.length);
 const plain=count(chars.replace(row.tags.includes('法術')?/[咒載暴率球]/g:/咒/g,''),6);
 const spell=chars.includes('咒')?count(chars.replace(/[咒毀]/g,''),5):0;
 rows.set(row.id,{row,plain,spell,cells:new Map()});
}
let total=0,coverage=0;
const files=process.argv.slice(2);
for(const file of files){
 for(const line of fs.readFileSync(file,'utf8').split('\n')){
  if(!line.startsWith('RATE '))continue;
  const [id,p,dps,,,,,,duration]=JSON.parse(line.slice(5));
  const {row,cells}=rows.get(id);
  assert.ok(runePair(row,p)&&Number.isFinite(dps)&&Math.abs(duration-60)<.01,line);
  if(p.length!==6)continue;
  for(const c of p){
   if(!cells.has(c)||dps>cells.get(c).dps)cells.set(c,{p,dps});
  }
 }
}
for(const {row,plain,spell,cells} of rows.values()){
 total+=plain+spell;
 coverage+=cells.size;
 if(files.length)assert.equal(cells.size,row.allow.length,'missing '+row.id+' '+[...row.allow].filter(c=>!cells.has(c)).join(''));
 console.log(JSON.stringify({id:row.id,plain,spell,observed:Object.fromEntries(cells)}));
}
console.error(JSON.stringify({cores:rows.size,total,coverage}));
