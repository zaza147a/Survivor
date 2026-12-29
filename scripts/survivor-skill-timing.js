// Shared by the job tree, skill loadout and the standalone Wiki.
function survivorSkillTimePanel(timing){
  const panel=document.createElement("span");
  panel.className="sv-time-band";
  const grid=document.createElement("span");
  grid.className="sv-skill-time";
  grid.setAttribute("role","group");
  grid.setAttribute("aria-label","基礎施放時間");
  for(const [key,title] of [["cd","獨立延遲"],["delay","共通延遲"],["cast","變動詠唱"],["fixed","固定詠唱"]]){
    const cell=document.createElement("span"),label=document.createElement("span"),value=document.createElement("span");
    cell.dataset.time=key;
    label.textContent=title;
    value.textContent=timing[key]?timing[key]/1000+" 秒":"無";
    if(!timing[key])value.className="sv-time-none";
    cell.append(label,value);
    grid.append(cell);
  }
  panel.append(grid);
  return panel;
}
