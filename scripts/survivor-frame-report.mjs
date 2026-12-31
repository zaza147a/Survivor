// Browser callbacks measure presentation cadence, not simulation ticks or GPU time.
export function frameReport(intervals){
  if(!intervals.length||intervals.some(n=>!Number.isFinite(n)||n<0))throw Error("Invalid frame sample");
  let ms=0;
  const seconds=[];
  for(const interval of intervals){
    ms+=interval;
    const bin=Math.max(0,Math.ceil(ms/1000)-1);
    seconds[bin]=(seconds[bin]??0)+1;
  }
  const full=Array.from({length:Math.floor(ms/1000)},(_,i)=>seconds[i]??0);
  const sorted=intervals.slice().sort((a,b)=>a-b);
  const percentile=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2);
  if(ms<5000)throw Error("Frame sample shorter than 5s");
  return {frames:intervals.length,durationMs:Math.round(ms),fps:+(intervals.length*1000/ms).toFixed(1),
    p95Ms:percentile(.95),p99Ms:percentile(.99),over50Ms:intervals.filter(n=>n>50).length,
    seconds:full,worstFps:Math.min(...full)};
}
