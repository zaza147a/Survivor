// Slot and job checks use renewalWeaponCatalog, not visual weapon families.
function Vo(def){
  return def?.slot==="weapon"&&survivorWeaponRecords.get(Number(def.id))?.Locations?.Both_Hand===true;
}
// pc_equippoint_sub, src/map/pc.cpp @ 1c330583. Ao still checks class eligibility.
function survivorHandJob(c){
  return c.job==="ninja"&&["kagerou","oboro","shinkiro","shiranui"].includes(c.upperJob)?c.upperJob:c.job;
}
function V5(job,def){
  if(def?.slot!=="weapon"||!["assassin","kagerou","oboro","shinkiro","shiranui"].includes(job))return false;
  const row=survivorWeaponRecords.get(def.id);
  return !!row?.Locations?.Right_Hand&&["Dagger","1hSword","1hAxe"].includes(row.SubType)&&
    def.jobs.includes(job==="assassin"?"assassin":"ninja");
}
function survivorWeaponJobs(row){
  const result=new Set();
  for(const [name,enabled] of Object.entries(row.Jobs)){
    if(!enabled||name==="Novice")continue;
    if(name==="BardDancer"){
      if(row.SubType!=="Whip")result.add("bard");
      if(row.SubType!=="Musical")result.add("dancer");
      continue;
    }
    result.add(({Swordman:"swordsman",StarGladiator:"star_gladiator",SuperNovice:"super_novice",
      Spirit_Handler:"summoner",SoulLinker:"soul_linker",Rebellion:"gunslinger",KagerouOboro:"ninja"})[name]??name.toLowerCase());
  }
  return [...result];
}
function survivorWeaponJobFits(c,def){
  const row=survivorWeaponRecords.get(def.id);
  if(!row||!def.jobs?.includes(c.job))return false;
  if(row.Jobs.Spirit_Handler&&!row.Jobs.Summoner&&c.upperJob!=="spirit_handler")return false;
  if(row.Jobs.Rebellion&&!row.Jobs.Gunslinger&&!["rebellion","night_watch"].includes(c.upperJob))return false;
  if(row.Jobs.KagerouOboro&&!row.Jobs.Ninja&&!["kagerou","oboro","shinkiro","shiranui"].includes(c.upperJob))return false;
  if(row.SubType==="Musical")return c.job==="bard";
  if(row.SubType==="Whip")return c.job==="dancer";
  return !def.gender||def.gender===c.look?.gender;
}
for(const [id,row] of survivorWeaponRecords){
  const def=Ae[id];
  if(!def)continue;
  const sprite=survivorWeaponSprites[row.SubType];
  if(!sprite||!row.Jobs||!!row.Locations?.Both_Hand===!!row.Locations?.Right_Hand)
    throw Error("Invalid weapon restrictions "+id);
  def.jobs=survivorWeaponJobs(row);
  def.wtype=sprite;
}
