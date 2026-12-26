// rAthena Renewal 1c3305835acb7387463b9e1395c2b58082bc8a1b, GPL-3.0-or-later.
// db/re/job_exp.yml (indexed by current level), level_penalty.yml and mob_db.yml.
// The last entry is the capped level's placeholder and is never charged.
import {upperRoutes,advancedActive,secondParents} from "./survivor-ro-job-progress.mjs";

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
const superNoviceExp = [0, 60, 130, 260, 460, 780, 1060, 1300, 1560, 1910, 2290, 2680, 2990, 3340, 3740, 4360, 4970, 5530, 6120, 6700, 8090, 8920, 9970, 11080, 12690, 14440, 15850, 17400, 19220, 21060, 22870, 24910, 26840, 29080, 31320, 33300, 37110, 40500, 43570, 46180, 53510, 57200, 60310, 65690, 70090, 72130, 77540, 83320, 90120, 99132, 109045, 119950, 131945, 145139, 159653, 175618, 193180, 212498, 233748, 257123, 282835, 311119, 342231, 376454, 414099, 455509, 501060, 551166, 606282, 617195, 628305, 639614, 651127, 662848, 674779, 686925, 699290, 711877, 724691, 737735, 751014, 764533, 778294, 792303, 806565, 821083, 835863, 850908, 866224, 881817, 897689, 913848, 930297, 947042, 964089, 981443, 999109, 1017092, 1035400, 9999999];
const extended = [0,
  200,300,400,600,700,1000,1200,1400,1700,1900,
  2400,2700,3200,3600,4200,4900,5500,6100,6900,7700,
  8400,9300,10100,11100,12100,13000,14600,16100,17500,18600,
  21500,23300,24700,27000,29000,30000,32400,35000,38100,41100,
  44000,46700,49600,52500,55600,58900,62700,65500,69200,72300,
  81200,84100,89300,95500,100900,107800,114900,120700,128600,150500,
  176900,196100,219600,234200,247900,266400,281300,296600,308000,999999,
];
// Only the Renewal bonus window survives. All other level gaps pay full EXP.
const bonusPercent = [105,110,115,120,125,130,135,140,135,130,125,120,115];

const highFirst=[0, 100, 200, 350, 550, 800, 1100, 1450, 1850, 2300, 2800, 3350, 3950, 4600, 5300, 6050, 6850, 7700, 8600, 9550, 10550, 11600, 12700, 13850, 15050, 16300, 17600, 18950, 20350, 21800, 23300, 24850, 26450, 28100, 29800, 31550, 33350, 35200, 37100, 39050, 41050, 43100, 45200, 47350, 49550, 51800, 54100, 56450, 58850, 61300, 99999];
const highSecond=[0, 1354, 1624, 1949, 2339, 2807, 3368, 4042, 4850, 5820, 6984, 8381, 10057, 12069, 14483, 17379, 20855, 25026, 30031, 36037, 43245, 51894, 55163, 58638, 62333, 66260, 70434, 74871, 79588, 84602, 89932, 95598, 101620, 108023, 114828, 122062, 129752, 137926, 146616, 155853, 165671, 176109, 187203, 198997, 211534, 224861, 239027, 254086, 270093, 287109, 305197, 324424, 344863, 366589, 389684, 414234, 440331, 468072, 497561, 528907, 562228, 597649, 635300, 675324, 717870, 763096, 811171, 862274, 916598, 974343, 999999];
const emperorExp=[0, 12800, 16384, 20971, 26843, 34359, 43980, 56294, 72057, 92233, 118059, 151115, 193428, 247588, 316912, 405648, 519229, 664613, 850705, 1088903, 1393796, 1784059, 2283596, 2923003, 3741444, 4231573, 4785909, 5412863, 6121948, 6923924, 7830958, 8856813, 10017056, 11329290, 12813427, 14491986, 16390436, 18537584, 20966007, 23712554, 26818899, 30332175, 34305690, 38799735, 43882500, 49631108, 56132783, 63486178, 71802867, 81209043, 91847428, 103879441, 117487647, 132878529, 150285617, 169973033, 192239500, 217422874, 245905271, 278118862, 319836691, 367812195, 422984024, 486431628, 559396372, 632361116, 705325860, 778290604, 851255348, 924220092, 0];
// Taiwan tables https://ro.ntome.com/stat/exp/{base,jobBasic,jobEx}.html
const highBase=[0,
  658,1073,1783,2608,3782,4478,4935,5330,
  5839,6404,6965,7060,7328,7708,8431,9149,
  9578,10004,10427,11874,12571,13385,14315,15724,
  17124,18034,19179,20316,21447,22571,23687,24797,
  25900,27231,28085,30334,31988,33632,34687,39106,
  40845,41956,44291,45998,46472,48771,51056,53933,
  56792,59031,61256,63467,65665,67848,70018,72766,
  74317,76447,78562,86427,87416,90889,95582,99008,
  103646,108256,111611,116167,134106,155583,169658,187272,
  196347,204165,215526,224430,232088,237325,257972,280415,
  304811,331329,360154,391487,425546,462568,502811,546555,
  594105,645792,701975,763046,829431,901591,980029,1065291,
  1157971,1258714,
];
const upperBase=[
  1272747,1354202,1440870,1533085,1631202,1735598,1846676,1964863,
  2090614,2224413,2366775,2518248,2679415,2850897,3033354,3227488,
  3434047,3653826,3887670,4136480,4401214,4755467,5138234,5551810,
  5998675,6481508,7003204,7566891,8175950,8834032,9545083,10313366,
  11143488,12040427,13009560,14056699,15188122,16410613,17731503,19158711,
  20700795,22367001,24167320,26112547,28214345,30485317,32939080,35590346,
  38455012,41550255,44894635,48508204,52412629,56631321,61189576,66114724,
  71436298,77186205,83398922,90111701,97364791,105201683,113669366,122818613,
  132704283,143385650,154926760,167396814,180870583,195428856,211158924,228155105,
  246519309,266361648,287801097,310966207,320295193,329904048,339801169,349995204,
  360495060,371309911,382449208,393922684,405740364,417912574,430449951,443363449,
  456664352,470364282,484475210,499009466,513979749,529399141,545281115,561639548,
  578488734,595843396,613718697,632130257,651094164,653047446,655006588,656971607,
  658942521,660919348,662902106,664890812,666885484,668886140,670892798,672905476,
  674924192,676948964,678979810,681016749,683059799,685108978,687164304,689225796,
  691293473,788074559,898404997,1024181696,1167567133,1331026531,1517370245,1729802079,
  1971974370,2248050781,2562777890,2927566794,3330586145,3796868205,4328429753,4934409918,
  5625227306,6412759128,7310545405,8334021761,9500784807,10830894679,12347219934,14075830724,
  16046447024,18292949608,20853962553,23773517310,27101809733,30896063095,35221511928,43181573623,
  52940609261,64905186953,79573759204,97557428784,119605407689,146636229826,179776017766,220405397781,
  270217017679,283727868563,297914261991,312809975091,328450473845,344872997537,353494822479,362332193038,
  371390497864,380675260310,390192141818,397995984654,405955904348,414075022434,422356522883,430803653341,
  437265708141,443824693763,450482064169,457239295132,464097884559,468738863405,473426252039,478160514559,482942119705,487771540902,
  0
];
const fourthExp=[0,
  4700000,5522500,6488938,7624502,8958789,10526577,12368729,14533256,
  17076576,20064977,23576347,27702208,32550095,38246361,44939475,52803883,
  62044562,72902360,85660274,100650821,118264715,138961040,163279222,191853086,
  216793987,244977206,276824243,312811394,353476875,399428869,451354622,510030723,
  576334717,651258230,735921800,831591634,939698547,1061859358,1199901074,1355888214,
  1532153682,1731333660,1956407036,2210739951,2498136145,2822893843,3189870043,3604553149,
  4073145058,4480459564,4928505520,5421356072,5963491679,6559840847,7543816974,8675389520,
  9976697948,11473202640,13194183036,
  15898990559,19158283624,23085731766,27818306778,33521059668,
  0
];
const doramExp=[0, 60, 130, 260, 460, 780, 1060, 1300, 1560, 1910, 2500, 4200, 7000, 10300, 15900, 18900, 20900, 22600, 24900, 28800, 33300, 35100, 40500, 44100, 46300, 48500, 50700, 56000, 59400, 63500, 68100, 75000, 85700, 90500, 106000, 112000, 355000, 615000, 917000, 1253000, 1595000, 2007000, 2430000, 2868000, 3420000, 3863000, 4504000, 4998000, 5769000, 6321000, 7585200, 9860760, 13805064, 20707596, 33132154, 53011447, 72890740, 92770033, 112649326, 132528619, 0];
const tiers=new Map(Object.values(upperRoutes).flatMap(([third,fourth])=>[[third,3],[fourth,4]]));
const tier=c=>tiers.get(typeof c==="string"?c:c?.upperJob??(c?.emperor?"star_emperor":c?.job));
export const baseCap=c=>tier(c)===4?285:tier(c)===3?200:99;
function jobTable(job){
  if(tier(job)===4)return fourthExp;
  if((job?.job??job)==="summoner")return doramExp;
  if(tier(job)===3)return emperorExp;
  if(typeof job==="object"&&job){
    if(advancedActive(job))return secondParents[job.job]?highSecond:highFirst;
    job=job.job;
  }
  if(job==="super_novice")return superNoviceExp;
  if(job==="highFirst")return highFirst;
  if(job==="highSecond")return highSecond;
  if(job==="star_gladiator")return star;
  if(job==="ninja"||job==="gunslinger"||job==="druid")return extended;
  return Object.hasOwn(secondParents,job)?second:first;
}
export const baseCost = (level,c)=>level>=99&&baseCap(c)>99?upperBase[level-99]:level<99&&advancedActive(c)?highBase[level]:base[level];
export const jobCost = (level,job)=>jobTable(job)[level];
export const jobCap = job=>jobTable(job).length-1;

export function expPercent(player,monster){
  return bonusPercent[monster-player-3] ?? 100;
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
  // A shared Base can already exceed this job's cap. Freeze its partial bar.
  if(level>=cap)return [level,exp];
  exp+=gain;
  while(level<cap && exp>=cost(level)){
    exp-=cost(level);
    level++;
  }
  return [level,level>=cap?0:exp];
}

export const expeditionExpRate=5;
export class CharacterExperience {
  constructor(character){
    this.jobId=character.upperJob??(character.emperor?"star_emperor":character.job);
    this.baseMax=baseCap(character);
    this.advanced=advancedActive(character)&&!character.upperJob;
    this.jobMax=jobCap(character);
    this.startLevel=character.level;
    this.startExp=character.exp??0;
    this.startJobLevel=character.jobLevel??1;
    this.startJobExp=character.jobExp??0;
    this.base=this.job=0;
    this.restoreProgress();
  }
  restoreProgress(){
    [this.level,this.exp]=advance(this.startLevel,this.startExp,this.base,lv=>this.advanced&&lv<99?highBase[lv]:baseCost(lv,this.jobId),this.baseMax);
    [this.jobLevel,this.jobExp]=advance(this.startJobLevel,this.startJobExp,this.job,
      level=>jobCost(level,this.advanced?(secondParents[this.jobId]?"highSecond":"highFirst"):this.jobId),this.jobMax);
  }
  kill(monsterLevel,baseReward,jobReward,mvpReward=0,rate=1,boost=1){
    const percent=expPercent(this.level,monsterLevel);
    // MVP EXP is a separate Base reward outside the level bonus.
    const baseGain=Math.round((expGain(baseReward,percent)+mvpReward)*rate)*boost;
    const jobGain=Math.round(expGain(jobReward,percent)*rate)*boost;
    this.base+=baseGain;
    this.job+=jobGain;
    [this.level,this.exp]=advance(this.level,this.exp,baseGain,lv=>this.advanced&&lv<99?highBase[lv]:baseCost(lv,this.jobId),this.baseMax);
    [this.jobLevel,this.jobExp]=advance(this.jobLevel,this.jobExp,jobGain,
      level=>jobCost(level,this.advanced?(secondParents[this.jobId]?"highSecond":"highFirst"):this.jobId),this.jobMax);
  }
}
