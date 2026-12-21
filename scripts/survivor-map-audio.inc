// Limit background work to two requests, allow four during map loading. Changing
// maps discards pending work only. Actual playback still calls loadBuffer directly.
warmScene(ids,preload=false){
  const state=this.sceneAudio??={common:null,scene:[],active:0};
  if(ids){
    if(state.hold)clearTimeout(state.hold);
    state.hold=null;
    state.finish?.();
    state.finish=null;
    const wanted=new Set();
    for(const id of ids){
      const sheet=Ma.sheetInfo(id);
      for(const action of Object.values(sheet?.actions??{}))
        for(const sound of Object.values(action.sounds??{}))wanted.add(sound);
    }
    state.scene=[...wanted].filter(key=>Ma.sounds.has(key));
  }
  if(!this.ctx||!Ma.sounds.size)return;
  if(!state.common){
    const actors=new Set();
    for(const [id,sheet] of Ma.sheets){
      if(/^(fx_|npc_|chest_|ui_)/.test(id))continue;
      for(const action of Object.values(sheet.actions))
        for(const sound of Object.values(action.sounds))actors.add(sound);
    }
    state.common=[...Ma.sounds.keys()].filter(key=>!actors.has(key));
  }
  let ready;
  if(preload)ready=new Promise(resolve=>{state.finish=resolve});
  const pump=()=>{
    if(state.hold)return;
    while(state.active<(state.finish?4:2)&&(state.scene.length||state.common.length)){
      const scene=state.scene.length>0;
      const key=scene?state.scene.shift():state.common.shift();
      if(this.buffers.has(key)||(!scene&&this.loading.has(key)))continue;
      if(scene)state.inFlight=(state.inFlight??0)+1;
      state.active++;
      const done=()=>{if(scene)state.inFlight--;state.active--;pump()};
      (this.loading.get(key)??this.loadBuffer(key)).then(done,done);
    }
    if(!state.scene.length&&!state.inFlight&&state.finish){
      state.finish();
      state.finish=null;
    }
  };
  pump();
  return ready;
}

// Keep speculative downloads off the first playable frames. Playback bypasses this queue.
holdSceneAudio(){
  const state=this.sceneAudio;
  if(!state)return;
  clearTimeout(state.hold);
  state.hold=setTimeout(()=>{state.hold=null;this.warmScene()},4500);
}
