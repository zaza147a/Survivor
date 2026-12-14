// Validate newly converted Coffee monster atlases against the native format.
// Usage: node scripts/check-coffee-monster-atlas.mjs path/to/sprite.json
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
export function validateCoffeeMonsterAtlas(data,width,height){
  assert(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0,'invalid atlas dimensions');
  assert(typeof data.image==='string'&&/^[^/\\]+\.png$/i.test(data.image),'expected local PNG atlas');
  assert(Array.isArray(data.frames)&&data.frames.length>0,'missing frames');
  for(const [i,f] of data.frames.entries()){
    assert(Array.isArray(f)&&[6,8].includes(f.length)&&f.every(Number.isInteger),'invalid frame '+i);
    const [x,y,w,h]=f;
    assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,'frame outside atlas '+i);
  }
  for(const name of ['idle','walk','attack','die']){
    const a=data.actions?.[name];
    assert(a&&Number.isFinite(a.delay)&&a.delay>0,'missing/invalid action '+name);
    assert(Array.isArray(a.dirs)&&a.dirs.length===8,'expected eight directions '+name);
    for(const d of a.dirs)assert(Array.isArray(d)&&d.length>0&&d.every(i=>Number.isInteger(i)&&i>=0&&i<data.frames.length),'invalid frame references '+name);
  }
  return {frames:data.frames.length,actions:Object.keys(data.actions)};
}
if(process.argv[2]){
  const file=process.argv[2],data=JSON.parse(fs.readFileSync(file,'utf8'));
  assert(typeof data.image==='string'&&/^[^/\\]+\.png$/i.test(data.image),'expected local PNG atlas');
  const png=fs.readFileSync(path.join(path.dirname(file),data.image));
  assert(png.length>=33&&png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&png.toString('ascii',12,16)==='IHDR','invalid PNG header');
  console.log(validateCoffeeMonsterAtlas(data,png.readUInt32BE(16),png.readUInt32BE(20)));
}
