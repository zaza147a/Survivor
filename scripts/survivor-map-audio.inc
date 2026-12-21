// Two decoders shared between common effects and the current scene. Changing
// maps discards pending work only. Actual playback still calls loadBuffer directly.
warmScene(ids){
  const state=this.sceneAudio??={common:null,scene:[],active:0};
  if(ids){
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
  const pump=()=>{
    if(state.hold)return;
    while(state.active<2&&(state.scene.length||state.common.length)){
      const key=state.scene.shift()??state.common.shift();
      if(this.loading.has(key)||this.buffers.has(key))continue;
      state.active++;
      this.loadBuffer(key).finally(()=>{state.active--;pump()});
    }
  };
  pump();
}

// Keep speculative downloads off the first playable frames. Playback bypasses this queue.
holdSceneAudio(){
  const state=this.sceneAudio;
  if(!state)return;
  clearTimeout(state.hold);
  state.hold=setTimeout(()=>{state.hold=null;this.warmScene()},4500);
}
