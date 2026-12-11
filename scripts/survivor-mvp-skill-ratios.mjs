// Verified base ratios from pinned rAthena per-skill implementations.
// These are coefficients, not complete combat effects. Never activate the AI
// solely because a coefficient exists: geometry, timing, defense and status
// application must be implemented by the battle adapter.
export function mvpSkillRatio(skillId,level,{inner=false,edge=false}={}){
 if(!Number.isInteger(level)||level<1)throw new RangeError("invalid skill level");
 switch(skillId){
  case 5:return {type:"physical",percent:100+30*level,hits:1,hitRateMultiplier:1+0.05*level};
  case 7:return {type:"physical",percent:100+(inner?20:10)*level,hits:1,element:"Fire",hitRateMultiplier:1+0.1*level};
  case 42:return {type:"physical",percent:100+50*level,hits:1};
  case 17:return {type:"magic",percent:Math.trunc((140+20*level)*(edge?0.75:1)),hits:1,element:"Fire"};
  case 14:return {type:"magic",percent:100,hits:level,element:"Water"};
  case 15:return {type:"magic",percent:100+10*level,hits:1,element:"Water",status:{type:"Freeze",baseChance:Math.min(level*3+35,level+60)}};
  case 21:return {type:"magic",percent:100,hits:level,element:"Wind"};
  default:return null;
 }
}
