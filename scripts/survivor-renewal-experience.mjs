// rAthena Renewal 1c3305835acb7387463b9e1395c2b58082bc8a1b, GPL-3.0-or-later.
// db/re/job_exp.yml (indexed by current level), level_penalty.yml and mob_db.yml.
// The last entry is the capped level's placeholder and is never charged.
import {advancedActive,secondParents} from "./survivor-ro-job-progress.mjs";

const base = [0,
  548,894,1486,2173,3152,3732,4112,4441,4866,5337,
  5804,5883,6106,6424,7026,7624,7981,8336,8689,9134,
  9670,10296,11012,12095,12986,13872,14753,15628,16498,17362,
  18221,19074,19923,20947,21604,23334,24606,25871,26682,27932,
  29175,29969,31636,32856,33194,34836,36468,38523,40565,42165,
  43754,45334,46903,48463,50013,51976,53084,54605,56116,57618,
  58277,60593,63721,66005,69097,72171,74407,77445,89404,103722,
  113105,124848,130898,136110,143684,149620,154725,158216,175461,194586,
  215795,239316,265401,294329,326410,361988,401444,445201,493727,547543,
  607225,673412,746813,828215,918490,1018605,1129632,1252761,9999999,
];
const first = [0,
  60,130,260,460,780,1060,1300,1560,1910,2290,
  2680,2990,3340,3740,4360,4970,5530,6120,6700,8090,
  8920,9970,11080,12690,14440,15850,17400,19220,21060,22870,
  24910,26840,29080,31320,33300,37110,40500,43570,46180,53510,
  57200,60310,65690,70090,72130,77540,83320,90120,97180,99999,
];
const second = [0,
  2500,4200,7000,10300,15900,18900,20900,22600,24900,28800,
  31500,32000,33300,35100,40500,44100,46300,48500,50700,56000,
  59400,63500,68100,75000,85700,90500,96600,102600,108600,119700,
  126000,132300,138600,146100,157500,170600,180400,190300,196800,214900,
  225200,232000,245700,255900,279300,294000,308700,327000,345400,999999,
];
const star = [0,
  50700,50700,50700,50700,50700,50700,50700,50700,50700,50700,
  50700,50700,50700,50700,50700,50700,50700,50700,101400,112000,
  118800,127000,136200,150000,171400,181000,193200,205200,217200,239400,
  252000,264600,277200,292200,315000,341200,360800,380600,393600,429800,
  450400,464000,491400,511800,558600,588000,617400,654000,690800,999999,
];
const extended = [0,
  200,300,400,600,700,1000,1200,1400,1700,1900,
  2400,2700,3200,3600,4200,4900,5500,6100,6900,7700,
  8400,9300,10100,11100,12100,13000,14600,16100,17500,18600,
  21500,23300,24700,27000,29000,30000,32400,35000,38100,41100,
  44000,46700,49600,52500,55600,58900,62700,65500,69200,72300,
  81200,84100,89300,95500,100900,107800,114900,120700,128600,150500,
  176900,196100,219600,234200,247900,266400,281300,296600,308000,999999,
];
const higher = [[16,40],[15,115],[14,120],[13,125],[12,130],[11,135],[10,140],[9,135],[8,130],[7,125],[6,120],[5,115],[4,110],[3,105]];
const lower = [[-31,10],[-26,35],[-21,60],[-16,85],[-11,90],[-6,95]];

const highFirst=[0, 100, 200, 350, 550, 800, 1100, 1450, 1850, 2300, 2800, 3350, 3950, 4600, 5300, 6050, 6850, 7700, 8600, 9550, 10550, 11600, 12700, 13850, 15050, 16300, 17600, 18950, 20350, 21800, 23300, 24850, 26450, 28100, 29800, 31550, 33350, 35200, 37100, 39050, 41050, 43100, 45200, 47350, 49550, 51800, 54100, 56450, 58850, 61300, 99999];
const highSecond=[0, 1354, 1624, 1949, 2339, 2807, 3368, 4042, 4850, 5820, 6984, 8381, 10057, 12069, 14483, 17379, 20855, 25026, 30031, 36037, 43245, 51894, 55163, 58638, 62333, 66260, 70434, 74871, 79588, 84602, 89932, 95598, 101620, 108023, 114828, 122062, 129752, 137926, 146616, 155853, 165671, 176109, 187203, 198997, 211534, 224861, 239027, 254086, 270093, 287109, 305197, 324424, 344863, 366589, 389684, 414234, 440331, 468072, 497561, 528907, 562228, 597649, 635300, 675324, 717870, 763096, 811171, 862274, 916598, 974343, 999999];
const emperorExp=[0, 12800, 16384, 20971, 26843, 34359, 43980, 56294, 72057, 92233, 118059, 151115, 193428, 247588, 316912, 405648, 519229, 664613, 850705, 1088903, 1393796, 1784059, 2283596, 2923003, 3741444, 4231573, 4785909, 5412863, 6121948, 6923924, 7830958, 8856813, 10017056, 11329290, 12813427, 14491986, 16390436, 18537584, 20966007, 23712554, 26818899, 30332175, 34305690, 38799735, 43882500, 49631108, 56132783, 63486178, 71802867, 81209043, 91847428, 103879441, 117487647, 132878529, 150285617, 169973033, 192239500, 217422874, 245905271, 278118862, 319836691, 367812195, 422984024, 486431628, 559396372, 632361116, 705325860, 778290604, 851255348, 924220092, 0];
function jobTable(job){
  if(job==="star_emperor"||job?.emperor&&job.job==="star_gladiator")return emperorExp;
  if(typeof job==="object"&&job){
    if(advancedActive(job))return secondParents[job.job]?highSecond:highFirst;
    job=job.job;
  }
  if(job==="highFirst")return highFirst;
  if(job==="highSecond")return highSecond;
  if(job==="star_gladiator")return star;
  if(job==="ninja"||job==="gunslinger")return extended;
  return Object.hasOwn(secondParents,job)?second:first;
}
export const baseCost = level=>base[level];
export const jobCost = (level,job)=>jobTable(job)[level];
export const jobCap = job=>jobTable(job).length-1;

export function expPercent(player,monster){
  const diff=monster-player;
  for(const [limit,rate] of diff>0?higher:lower){
    if(diff>0?diff>=limit:diff<=limit)return rate;
  }
  return 100;
}

export function expGain(raw,percent){
  return raw>0?Math.max(1,Math.floor(raw*percent/100)):0;
}

// Keep levels and progress within the current level. Never refund or spend points.
export function migrateExperience(c,oldBase,oldJob){
  if(c.levelRules>=6)return;
  function convert(amount,from,to){
    return amount>0?Math.max(1,Math.min(to-1,Math.round(amount/from*to))):0;
  }
  function jobProgress(job,level,amount){
    return level>=jobCap(job)?0:convert(amount,oldJob(level),jobCost(level,job));
  }
  c.exp=c.level>=99?0:convert(c.exp,oldBase(c.level),baseCost(c.level));
  c.jobExp=jobProgress(c.job,c.jobLevel,c.jobExp);
  for(const [job,entry] of Object.entries(c.jobProgress??{})){
    if(entry?.level)entry.exp=jobProgress(job,entry.level,entry.exp);
  }
  c.levelRules=6;
}

// XP-only associations. Do not expand spawn pools or change combat stats or drops.
// Custom Tarou variants use Tarou. GOBLIN_KING has no active Renewal record,
// so the local boss uses the Goblin Leader reward.
const aliases = {
  picky:1049,
  condor:1009,
  baby_desert_wolf:1107,
  dragon_fly:1091,
  tarou_bite:1175,
  tarou_plague:1175,
  tarou_burrow:1175,
  whisper:1179,
  penomena:1216,
  wolf:1013,
  dragon_tail:1321,
  vagabond_wolf:1092,
  hyegun:1512,
  petite:1155,
  petite_sky:1156,
  argos:1100,
  kobold:1133,
  kobold_2:1134,
  kobold_archer:1282,
  kobold_3:1135,
  gef_argiope:1099,
  kobold_axe:1133,
  kobold_hammer:1134,
  kobold_mace:1135,
  kobold_leader:1296,
  goblin_steam:1280,
  goblin_king:1299,
};
const extra = {
  1009:{"AegisName":"CONDOR","Name":"Condor","Level":12,"BaseExp":160,"JobExp":95,"MvpExp":0,"Race":"Brute"},
  1013:{"AegisName":"WOLF","Name":"Wolf","Level":45,"BaseExp":369,"JobExp":301,"MvpExp":0,"Race":"Brute"},
  1049:{"AegisName":"PICKY","Name":"Picky","Level":9,"BaseExp":154,"JobExp":80,"MvpExp":0,"Race":"Brute"},
  1091:{"AegisName":"DRAGON_FLY","Name":"Dragon Fly","Level":47,"BaseExp":180,"JobExp":202,"MvpExp":0,"Race":"Insect"},
  1092:{"AegisName":"VAGABOND_WOLF","Name":"Vagabond Wolf","Level":93,"BaseExp":853,"JobExp":1300,"MvpExp":0,"Race":"Brute"},
  1099:{"AegisName":"ARGIOPE","Name":"Argiope","Level":75,"BaseExp":794,"JobExp":734,"MvpExp":0,"Race":"Insect"},
  1100:{"AegisName":"ARGOS","Name":"Argos","Level":47,"BaseExp":370,"JobExp":319,"MvpExp":0,"Race":"Insect"},
  1107:{"AegisName":"DESERT_WOLF_B","Name":"Baby Desert Wolf","Level":14,"BaseExp":164,"JobExp":105,"MvpExp":0,"Race":"Brute"},
  1133:{"AegisName":"KOBOLD_1","Name":"Kobold","Level":107,"BaseExp":1845,"JobExp":1759,"MvpExp":0,"Race":"Demihuman"},
  1134:{"AegisName":"KOBOLD_2","Name":"Kobold","Level":102,"BaseExp":1565,"JobExp":1487,"MvpExp":0,"Race":"Demihuman"},
  1135:{"AegisName":"KOBOLD_3","Name":"Kobold","Level":101,"BaseExp":1545,"JobExp":1467,"MvpExp":0,"Race":"Demihuman"},
  1216:{"AegisName":"PENOMENA","Name":"Penomena","Level":85,"BaseExp":1018,"JobExp":953,"MvpExp":0,"Race":"Fish"},
  1282:{"AegisName":"KOBOLD_ARCHER","Name":"Kobold Archer","Level":108,"BaseExp":1866,"JobExp":1780,"MvpExp":0,"Race":"Demihuman"},
  1296:{"AegisName":"KOBOLD_LEADER","Name":"Kobold Leader","Level":112,"BaseExp":1718,"JobExp":1571,"MvpExp":0,"Race":"Demihuman"},
  1321:{"AegisName":"DRAGON_TAIL","Name":"Dragon Tail","Level":86,"BaseExp":1035,"JobExp":970,"MvpExp":0,"Race":"Insect"},
  1512:{"AegisName":"HYEGUN","Name":"Yao Jun","Level":87,"BaseExp":1157,"JobExp":935,"MvpExp":0,"Race":"Undead"},
};
export function expMonster(id,catalog,mapping){
  const key=mapping[id]??aliases[id];
  return catalog[key]??extra[key];
}

// Both the battle HUD and permanent settlement use this level transition.
export function advance(level,exp,gain,cost,cap){
  exp+=gain;
  while(level<cap && exp>=cost(level)){
    exp-=cost(level);
    level++;
  }
  return [level,level>=cap?0:exp];
}

export class CharacterExperience {
  constructor(character){
    this.jobId=character.emperor?"star_emperor":character.job;
    this.advanced=advancedActive(character);
    this.jobMax=jobCap(character);
    this.startLevel=character.level;
    this.startExp=character.exp??0;
    this.startJobLevel=character.jobLevel??1;
    this.startJobExp=character.jobExp??0;
    this.base=this.job=0;
    this.restoreProgress();
  }
  restoreProgress(){
    [this.level,this.exp]=advance(this.startLevel,this.startExp,this.base,baseCost,99);
    [this.jobLevel,this.jobExp]=advance(this.startJobLevel,this.startJobExp,this.job,
      level=>jobCost(level,this.advanced?(secondParents[this.jobId]?"highSecond":"highFirst"):this.jobId),this.jobMax);
  }
  kill(monsterLevel,baseReward,jobReward,mvpReward=0){
    const percent=expPercent(this.level,monsterLevel);
    // MVP EXP is a separate Base reward with no level penalty in this ruleset.
    const baseGain=expGain(baseReward,percent)+mvpReward;
    const jobGain=expGain(jobReward,percent);
    this.base+=baseGain;
    this.job+=jobGain;
    [this.level,this.exp]=advance(this.level,this.exp,baseGain,baseCost,99);
    [this.jobLevel,this.jobExp]=advance(this.jobLevel,this.jobExp,jobGain,
      level=>jobCost(level,this.advanced?(secondParents[this.jobId]?"highSecond":"highFirst"):this.jobId),this.jobMax);
  }
}
