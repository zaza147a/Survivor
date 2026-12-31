// Only pace presentation and worker wake-ups. The combat clock still consumes
// all elapsed time in the same fixed steps, including on a return from sleep.
function survivorEconomyEnabled(){
 return typeof survivorUi!=="undefined"&&survivorUi?.preferences?.backgroundEconomy!==false;
}
function survivorFrameLimit(limit,battle){
 if(!survivorEconomyEnabled()||typeof document==="undefined")return limit;
 // Leave the active viewport and any stricter manual limit alone.
 const idle=document.hidden||document.hasFocus?.()===false;
 if(!idle)return limit;
 const cap=battle?30:20;
 return limit>0?Math.min(limit,cap):cap;
}
function survivorQuietVisual(){
 return typeof document!=="undefined"&&document.hidden&&survivorEconomyEnabled();
}
function survivorWakeInterval(game){
 if(!survivorQuietVisual())return 50;
 // A player waiting on a manual choice needs no fast poll. Visibility events
 // resume the clock immediately. Advancing a choice remains a microtask.
 return game.state==="playing"||game.state==="levelup"&&survivorUi.preferences.autoCards?100:300;
}
