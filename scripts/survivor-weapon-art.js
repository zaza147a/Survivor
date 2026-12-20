// Visuals only. Never change the equipped item, ASPD or attack type.
function TP(job,sex,id){
 const key=job+"|"+sex+"|"+id;
 if(A0.has(key))return A0.get(key);
 const art=Ma.manifest.equipment;
 if(!art)return;
 const parent=art.weaponParents?.[job],type=af(id);
 const jobs=[job,parent].filter(Boolean);
 let path;
 for(const body of jobs){
  path=art.weapons[body]?.[sex]?.[id];
  if(path)break;
 }
 if(!path&&type){
  for(const body of [...jobs,...Object.keys(art.weaponDefaults)]){
   path=art.weaponDefaults[body]?.[sex]?.[type];
   if(path)break;
  }
  if(!path){
   for(const body of jobs){
    const pair=Object.entries(art.weapons[body]?.[sex]??{}).find(([item])=>af(Number(item))===type);
    if(pair){path=pair[1];break}
   }
  }
 }
 A0.set(key,path);
 return path;
}
