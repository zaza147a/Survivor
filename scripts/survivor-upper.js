// Tree, timers and restrictions: rAthena db/re at 1c3305835acb7387463b9e1395c2b58082bc8a1b.
// Damage references: landgris ROCalculator skills.json. PvP, party, crafting,
// mount and summon effects without native mechanics remain prerequisites.
// kRO 285. rAthena PRs 10114–10131, client tables 2026-09-30.
// Trait and BaseLv scaling are provisional. Keep AP out of solo combat.
const lexCompetentia=[1500,1350,5];
// Formula-only entries for unplayable jobs. No registry or loadout entries.
const upperFuture285={
 AT_NATURE_RAGE:[0,700],AT_PLUME_PIERCER:[0,900,5],
 MT_OVERDRIVE_PROTOCAL:[2600,1050,5],EM_BURNING_FLAME:[4400,400,5],
 EM_FROZEN_HAIL:[4400,400,5],EM_STORM_RISE:[4400,400,5],EM_TERRA_BURST:[4400,400,5],
 EM_VENOM_BOMBARD:[4400,400,5],CD_PUNITIO:[1000,550,5],CD_LEX_EXPIATRIX:[1500,1000,5],
 SOA_FIELD_OF_KIRIN:[850,1550,7]
};
const upperWeaponKinds={Musical:"악기",Whip:"채찍","1hAxe":"도끼","2hAxe":"양손도끼",Revolver:"권총",Grenade:"그레네이드건",Rifle:"라이플",Shotgun:"샷건",Gatling:"개틀링건"};
const elementalBolts=["EM_BURNING_FLAME","EM_FROZEN_HAIL","EM_STORM_RISE","EM_TERRA_BURST","EM_VENOM_BOMBARD"];
const spiritElements=["fire","water","wind","earth","poison"];
// kROM skill rows (2026-12-25), with trait coefficients from db/re.
const spiritCommunion={
 SH_CHUL_HO_SONIC_CLAW:[1400,3000,50,100],SH_HOWLING_OF_CHUL_HO:[700,1150,50,100],
 SH_HOGOGONG_STRIKE:[250,350,10,20],SH_HYUN_ROK_CANNON:[1450,2700,50,75],SH_HYUN_ROKS_BREEZE:[750,950,20,40]
};
const spiritResonance={SH_CHUL_HO_SONIC_CLAW:50,SH_HOWLING_OF_CHUL_HO:30,SH_HOGOGONG_STRIKE:60,SH_CHUL_HO_BATTERING:50,
 SH_HYUN_ROKS_BREEZE:50,SH_HYUN_ROK_CANNON:30,SH_HYUN_ROK_SPIRIT_POWER:60};
const directionTalismans=["SOA_TALISMAN_OF_BLUE_DRAGON","SOA_TALISMAN_OF_WHITE_TIGER","SOA_TALISMAN_OF_RED_PHOENIX","SOA_TALISMAN_OF_BLACK_TORTOISE"];
const directionEnhanced=[[1250,3500],[1000,1600],[2250,2650],[2300,2100]];
const upperAttack={
 SOA_EXORCISM_OF_MALICIOUS_SOUL:[0,150,1],
 SOA_FIELD_OF_KIRIN:upperFuture285.SOA_FIELD_OF_KIRIN,
 SU_BITE:[200,0],SU_SCRATCH:[50,50],SU_PICKYPECK:[200,100],SU_SCAROFTAROU:[0,100],SU_LUNATICCARROTBEAT:[200,100],
 SU_CN_METEOR:[200,100],SU_SV_STEMSPEAR:[700,0],SU_SVG_SPIRIT:[250,150],
 SP_SHA:[0,5],SP_SPA:[500,250],SP_SWHOO:[1500,200],SP_CURSEEXPLOSION:[400,100],
 SOA_TALISMAN_OF_SOUL_STEALING:[500,1250,3],SOA_TALISMAN_OF_BLUE_DRAGON:[1250,2650,5],
 SOA_TALISMAN_OF_WHITE_TIGER:[600,1200,5],SOA_TALISMAN_OF_RED_PHOENIX:[1650,2150,5],
 SOA_TALISMAN_OF_BLACK_TORTOISE:[2150,1600,5],SOA_TALISMAN_OF_FOUR_BEARING_GOD:[50,250,5],
 SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS:[500,2000,5],
 SH_CHUL_HO_BATTERING:[550,250,5],SH_CHUL_HO_SONIC_CLAW:[1450,2650,5],SH_HOGOGONG_STRIKE:[180,200,5],
 SH_HOWLING_OF_CHUL_HO:[600,1050,5],SH_HYUN_ROK_CANNON:[1450,2250,5],SH_HYUN_ROK_SPIRIT_POWER:[350,200,5],SH_HYUN_ROKS_BREEZE:[650,750,5],
 GS_DISARM:[100, 0],
 WS_CARTTERMINATION:[0, 0],
 RL_AM_BLAST:[3500, 300],
 RL_SLUGSHOT:[0, 1200],
 NC_MAGMA_ERUPTION:[450, 50],
 RL_QD_SHOT:[100, 0],


 MT_OVERDRIVE_PROTOCAL:upperFuture285.MT_OVERDRIVE_PROTOCAL,
 SO_PSYCHIC_WAVE:[0,70],SO_VARETYR_SPEAR:[0,0],SO_DIAMONDDUST:[500,0],SO_EARTHGRAVE:[500,0],
 SO_CLOUD_KILL:[0,40],SO_POISON_BUSTER:[1000,300],
 EM_DIAMOND_STORM:[600,3000,5],EM_TERRA_DRIVE:[600,3000,5],EM_LIGHTNING_LAND:[700,1100,5],
 EM_CONFLAGRATION:[700,1100,5],EM_VENOM_SWAMP:[700,1100,5],EM_ELEMENTAL_BUSTER:[550,2650,10],EM_PSYCHIC_STREAM:[1750,3850,7],
 NC_BOOSTKNUCKLE:[100,240],NC_VULCANARM:[0,230],NC_ARMSCANNON:[400,350],NC_AXETORNADO:[200,180],
 NC_AXEBOOMERANG:[160,40],NC_POWERSWING:[300,100],NC_PILEBUNKER:[300,100],NC_FLAMELAUNCHER:[300,300],NC_COLDSLOWER:[300,300],
 MT_AXE_STOMP:[450,1150,5],MT_MIGHTY_SMASH:[80,240,7],MT_TRIPLE_LASER:[650,1150,12],MT_SPARK_BLASTER:[600,1400,7],
 MT_RUSH_STRIKE:[650,3750,1],MT_POWERFUL_SWING:[300,880,1],MT_ENERGY_CANNONADE:[250,750,1],MT_RUSH_QUAKE:[0,3600,10],MT_A_MACHINE:[150,700,5],
 RL_HAMMER_OF_GOD:[0,100],RL_R_TRIP:[500,200],RL_D_TAIL:[500,200],RL_BANISHING_BUSTER:[1000,200],RL_MASS_SPIRAL:[0,200],RL_FIREDANCE:[200,100],
 RL_FIRE_RAIN:[3500,300],RL_S_STORM:[1700,200],RL_H_MINE:[200,200],
 NW_BASIC_GRENADE:[1500,2100,5],NW_HASTY_FIRE_IN_THE_HOLE:[1500,1500,5],NW_GRENADES_DROPPING:[550,850,5],NW_MISSION_BOMBARD:[5000,1800,5],
 NW_MAGAZINE_FOR_ONE:[300,800,2],NW_THE_VIGILANTE_AT_NIGHT:[0,350,3],NW_ONLY_ONE_BULLET:[1200,3400,3],
 NW_SPIRAL_SHOOTING:[1400,2800,3],NW_WILD_FIRE:[1500,3550,3],NW_WILD_SHOT:[850,230,1],NW_MIDNIGHT_FALLEN:[2500,850,1],
 AB_JUDEX:[300,70],AB_ADORAMUS:[300,250],
 CD_ARBITRIUM:[0,1200,7],CD_FRAMEN:[0,1550,3],CD_DIVINUS_FLOS:[0,4000,10],
 CD_EFFLIGO:[0,1800,7],CD_PETITIO:[0,1375,5],CD_PNEUMATICUS_PROCELLA:[150,2100,10],
 CD_PUNITIO:upperFuture285.CD_PUNITIO,CD_LEX_EXPIATRIX:upperFuture285.CD_LEX_EXPIATRIX,
 DK_SERVANT_W_CLEAVE:[300,750,5], IG_SHIELD_SLAM:[1000,4000,5],
 BO_RAMPANT_VINE:[1000,700,5], ABC_PHANTOM_DAGGER:[7000,1150,5],
 AG_WRAITH_DASH:[3000,4000], IQ_BROKENHEAVEN:[2450,1100,5],
 WH_FRAGMENT_BOLT:[3000,800,5], WH_SOLIDTRAP_ATK:[0,3950,5],
 WH_DEEPBLINDTRAP_ATK:[0,3950,5], WH_SWIFTTRAP_ATK:[0,3950,5], WH_FLAMETRAP_ATK:[0,3950,5],
 TR_FUGUE_DES_FLECHES:[300,250], SS_KAGEGEKIRYU:[0,650],
 SKE_SEVENTH_KICK:[0,7000,5], HN_WIND_CUTTER_TURBO:[0,550,5], HN_HIGH_MAGNUM_BREAK:[0,1600,5],
 WM_GREAT_ECHO:[250,500],KO_SETSUDAN:[0,100],SS_SHIMIRU:[0,700,5],SS_TOKEDASU:[0,700,5],KO_KAIHOU:[2000,0],

 // TW ROCalculator skills.json. Mastery terms use learned ranks at cast time.
 CG_ARROWVULCAN:[500,100],WM_METALICSOUND:[0,120],WM_REVERBERATION:[700,300],WM_SEVERE_RAINSTORM:[0,100],
 TR_SOUNDBLEND:[0,120,5],TR_ROSEBLOSSOM:[200,2000],TR_RHYTHMSHOOTING:[550,950],TR_METALIC_FURY:[0,3850],TR_RHYTHMICAL_WAVE:[250,3650],
 KO_HUUMARANKA:[0,150],KO_JYUMONJIKIRI:[0,200],KO_BAKURETSU:[0,200],
 HN_DOUBLEBOWLINGBASH:[250,400,2],HN_MEGA_SONIC_BLOW:[900,825,4],HN_SHIELD_CHAIN_RUSH:[600,1300,3],
 HN_SPIRAL_PIERCE_MAX:[1000,1500,3],HN_METEOR_STORM_BUSTER:[300,600,3],HN_JUPITEL_THUNDER_STORM:[0,1800,3],
 HN_JACK_FROST_NOVA:[400,500,4],HN_HELLS_DRIVE:[1700,900,3],HN_NAPALM_VULCAN_STRIKE:[350,650,3],HN_GROUND_GRAVITATION:[3000,1500,10],
 SS_SEKIENHOU:[600,1100,5],SS_REIKETSUHOU:[450,950,5],SS_RAIDENPOU:[600,1100,5],SS_KINRYUUHOU:[800,1500,5],SS_ANTENPOU:[450,950,5],
 SS_ANKOKURYUUAKUMU:[17500,0,10],SS_KUNAIWAIKYOKU:[300,600,3],SS_KUNAIKAITEN:[1000,1350,4],SS_KUNAIKUSSETSU:[300,450,5],
 SS_HITOUAKUMU:[22500,0,10],SS_FUUMASHOUAKU:[850,350,3],SS_FUUMAKOUCHIKU:[900,1750,5],
 SS_KAGEGARI:[600,900,3],SS_KAGENOMAI:[750,900,4],SS_KAGEGISSEN:[1500,950,5],SS_KAGEAKUMU:[22500,0,10],
 WL_TETRAVORTEX:[800,400],
 WL_CRIMSONROCK:[700, 600, 0],
 WL_EARTHSTRAIN:[1000, 600, 0],
 WL_JACKFROST:[1000, 300, 0],
 WL_CHAINLIGHTNING:[400, 100, 0],
 WL_SOULEXPANSION:[1000, 200, 0],
 WL_HELLINFERNO:[0, 400],
 WL_COMET:[2500, 700, 0],
 AG_FLORAL_FLARE_ROAD:[50, 740, 5],
 AG_ALL_BLOOM:[200, 1200, 5],
 AG_RAIN_OF_CRYSTAL:[180, 760, 5],
 AG_FROZEN_SLASH:[450, 950, 5],
 AG_CRYSTAL_IMPACT:[400,1400,10],
 AG_TORNADO_STORM:[100, 760, 5],
 AG_STORM_CANNON:[0, 1550, 5],
 AG_DESTRUCTIVE_HURRICANE:[600,3250,10],
 AG_STRANTUM_TREMOR:[100, 730, 5],
 AG_ROCK_DOWN:[0, 1550, 5],
 AG_VIOLENT_QUAKE:[200, 1200, 5],
 AG_DEADLY_PROJECTION:[0, 2800, 5],
 AG_MYSTERY_ILLUSION:[0, 950, 5],
 AG_SOUL_VC_STRIKE:[50,330,3],
 AG_ASTRAL_STRIKE:[700,2600,3],
 WL_FROSTMISTY:[200, 100],
 WL_DRAINLIFE:[500, 100],
 AG_CRIMSON_ARROW:[0, 400, 3],

 SR_DRAGONCOMBO:[100,80],SR_SKYNETBLOW:[0,200],SR_EARTHSHAKER:[0,300],SR_FALLENEMPIRE:[100,300],
 SR_TIGERCANNON:[0,0],SR_RAMPAGEBLASTER:[0,350],SR_KNUCKLEARROW:[500,100],SR_WINDMILL:[0,0],
 SR_GATEOFHELL:[0,500],SR_GENTLETOUCH_QUIET:[0,100],SR_HOWLINGOFLION:[0,500],SR_RIDEINLIGHTNING:[0,40],
 IQ_OLEUM_SANCTUM:[500,2000,5],IQ_MASSIVE_F_BLASTER:[0,2500,15],IQ_EXPOSION_BLASTER:[450,2600,10],
 IQ_FIRST_BRAND:[0,1200,5],IQ_SECOND_FLAME:[200,2900,9],IQ_SECOND_FAITH:[100,2300,5],IQ_SECOND_JUDGEMENT:[2000,500,7],
 IQ_THIRD_PUNISH:[450,1800,10],IQ_THIRD_FLAME_BOMB:[0,650,10],IQ_THIRD_CONSECRATION:[0,1250,10],
 IQ_BLAZING_FLAME_BLAST:[2000,3800,5],
 // ROCalculator four-job skills.json. Negative hit counts split a single damage result.
 GN_CRAZYWEED:[700,100],GN_HELLS_PLANT:[0,100],GN_CART_TORNADO:[0,200],GN_CARTCANNON:[0,350],GN_SPORE_EXPLOSION:[400,200],
 BO_ACIDIFIED_ZONE_FIRE:[0,400,6],BO_ACIDIFIED_ZONE_GROUND:[0,400,6],
 BO_ACIDIFIED_ZONE_WIND:[0,400,6],BO_ACIDIFIED_ZONE_WATER:[0,400,6],
 BO_EXPLOSIVE_POWDER:[500,650,7],BO_MAYHEMIC_THORNS:[200,340,7],
 BO_MYSTERY_POWDER:[1500,4000,1],BO_DUST_EXPLOSION:[500,620,1],
 RK_SONICWAVE:[1050,150],RK_HUNDREDSPEAR:[600,200],RK_WINDCUTTER:[0,300],RK_IGNITIONBREAK:[0,450],
 RK_DRAGONBREATH:[0,100],RK_PHANTOMTHRUST:[80,20],RK_DRAGONBREATH_WATER:[0,100],
 LG_CANNONSPEAR:[0,120],LG_BANISHINGPOINT:[0,100],LG_SHIELDPRESS:[0,200],LG_PINPOINTATTACK:[0,100],
 LG_RAGEBURST:[3000,0],LG_OVERBRAND:[0,350],LG_MOONSLASHER:[0,120],LG_RAYOFGENESIS:[0,350],
 LG_EARTHDRIVE:[0,380],LG_HESPERUSLIT:[0,300],
 RA_ARROWSTORM:[200,180],RA_AIMEDBOLT:[500,20],RA_DETONATOR:[100,150],RA_CLUSTERBOMB:[200,100],
 RA_WUGDASH:[300,0],RA_WUGSTRIKE:[0,200],RA_WUGBITE:[400,200],RA_SENSITIVEKEEN:[100,50],
 RA_FIRINGTRAP:[100,0],RA_ICEBOUNDTRAP:[100,0],
 GC_CROSSIMPACT:[1400,150],GC_DARKILLUSION:[100,0],GC_COUNTERSLASH:[300,150],GC_VENOMPRESSURE:[1000,0],
 GC_PHANTOMMENACE:[300,0],GC_ROLLINGCUTTER:[50,80],GC_CROSSRIPPERSLASHER:[0,80],GC_DARKCROW:[0,100],
 SC_FATALMENACE:[0,120],SC_TRIANGLESHOT:[0,230],SC_FEINTBOMB:[0,0],
 DK_SERVANT_W_SIGN:[1300,2200,5],DK_SERVANT_W_PHANTOM:[200,300,5],DK_SERVANT_W_DEMOL:[0,500,5],DK_HACKANDSLASHER:[500,1000,7],
 DK_DRAGONIC_BREATH:[250,400,7],DK_DRAGONIC_AURA:[0,3650,10],DK_MADNESS_CRUSHER:[1750,4350,10],
 DK_STORMSLASH:[300,750,5],DK_DRAGONIC_PIERCE:[900,730,7],
 IG_GRAND_JUDGEMENT:[250,1500,10],IG_JUDGEMENT_CROSS:[0,1950,10],IG_SHIELD_SHOOTING:[1000,3500,10],
 IG_OVERSLASH:[0,260,7],IG_CROSS_RAIN:[0,450,7],IG_IMPERIAL_CROSS:[1650,1350,5],
 IG_RADIANT_SPEAR:[3500,1150,5],IG_IMPERIAL_PRESSURE:[3750,2650,7],
 WH_HAWKRUSH:[0,500,5],WH_HAWKBOOMERANG:[0,600,10],WH_GALESTORM:[0,1350,10],
 WH_DEEPBLINDTRAP:[0,850,5],WH_SOLIDTRAP:[0,850,5],WH_SWIFTTRAP:[0,850,5],WH_FLAMETRAP:[0,850,5],
 WH_CRESCIVE_BOLT:[500,1300,10],WH_WILD_WALK:[1800,2800,5],
 SHC_DANCING_KNIFE:[0,200,5],SHC_SAVAGE_IMPACT:[0,130,5],SHC_ETERNAL_SLASH:[0,300,2],
 SHC_SHADOW_STAB:[0,650,5],SHC_IMPACT_CRATER:[0,200,3],SHC_FATAL_SHADOW_CROW:[0,1300,10],SHC_CROSS_SLASH:[0,300,5],
 ABC_ABYSS_DAGGER:[350,1400,5],ABC_UNLUCKY_RUSH:[100,300,5],ABC_CHAIN_REACTION_SHOT:[0,850,15],
 ABC_ABYSS_STRIKE:[0,2650,10],ABC_DEFT_STAB:[700,550,7],ABC_ABYSS_SQUARE:[0,900,5],ABC_FRENZY_SHOT:[350,825,15],
 ABC_HIT_AND_SLIDING:[0,3500,5],ABC_CHASING_BREAK:[1550,450,5],ABC_CHASING_SHOT:[1750,850,5],ABC_ABYSS_FLAME:[0,500,5],
 SKE_RISING_SUN:[500,600,5],SKE_RISING_MOON:[700,450,5],SKE_TWINKLING_GALAXY:[250,600,5],
 SKE_NOON_BLAST:[1750,1550,5],SKE_MIDNIGHT_KICK:[850,1700,5],SKE_STAR_BURST:[500,400,5],
 SKE_SUNSET_BLAST:[1200,500,5],SKE_DAWN_BREAK:[750,850,5],SKE_STAR_CANNON:[150,650,5],
 SKE_ALL_IN_THE_SKY:[250,1200,10],SKE_SKY_SUN:[250,1650,5],SKE_SKY_MOON:[1250,500,7],SKE_STAR_LIGHT_KICK:[400,200,3]
};
// D 站繁中技能說明。三欄依序為小、中、大型。只儲存等級，條件在結算時判斷。
const upperSizes={"DK_TWOHANDDEF": [[1, 2, 3], [2, 3, 5], [3, 5, 7], [4, 6, 9], [5, 8, 10], [6, 9, 12], [7, 11, 13], [8, 12, 15], [9, 14, 16], [10, 15, 18]], "ABC_DAGGER_AND_BOW_M": [[1, 2, 2], [2, 3, 4], [3, 5, 6], [4, 6, 8], [5, 8, 10], [6, 9, 12], [7, 11, 14], [8, 12, 16], [9, 14, 18], [10, 15, 20]], "ABC_MAGIC_SWORD_M": [[2, 2, 2], [3, 3, 3], [5, 5, 5], [6, 6, 6], [8, 8, 8], [9, 9, 9], [11, 11, 11], [12, 12, 12], [14, 14, 14], [15, 15, 15]]};
const upperPrerequisites={
 SP_SOULDIVISION:"限 PvP 或攻城戰",SP_SOULEXPLOSION:"限 PvP 或攻城戰",
 SP_KAUTE:"回復 SP，單人模式無 SP",SP_SOULREVOLVE:"將靈魂轉為 SP，單人模式無 SP",
 SH_KI_SUL_RAMPAGE:"僅回復其他隊員的 AP，單人模式無有效目標",
 SU_BASIC_SKILL:"基本操作已直接開放",
 SU_HIDE:"躲藏與敵方偵測尚未開放",SU_LOPE:"指定落點跳躍尚未開放",
 SU_POWEROFFLOCK:"恐懼與冰凍的持續時間及成功率待核對，尚未開放",
 SO_EL_CONTROL:"場內選擇一種精靈。Lv.1 解鎖被動模式，Lv.2 可選自身防禦效果。未開放精靈實體攻擊、分攤承傷與地面結界",
 SO_EL_ACTION:"沒有精靈實體可指揮攻擊",
 SO_EL_ANALYSIS:"未開放元素礦石分解與合成",
 SO_EL_SYMPATHY:"沒有精靈實體可提升生命與攻擊，未開放 SP 消耗",
 SO_EL_CURE:"沒有精靈實體可治癒",
 EM_ELEMENTAL_SPIRIT_M:"沒有精靈實體可強化獨立攻擊或生命，技能倍率另依已學等級計算",
 EM_ELEMENTAL_VEIL:"沒有精靈實體可隱藏",
 NC_EMERGENCYCOOL:"沒有機甲過熱系統",
 NC_STEALTHFIELD:"隱形力場只保護隊友，目前沒有隊友",
 NC_SILVERSNIPER:"沒有 FAW 實體可獨立射擊",
 NC_MAGICDECOY:"沒有 FAW 實體可獨立施法",
 NC_DISJOINT:"沒有 FAW 實體可拆除",
 MT_SUMMON_ABR_MOTHER_NET:"沒有其他 ABR 實體可修復或強化",
 MC_INCCARRY:"沒有負重系統",
 MC_PUSHCART:"未開放手推車外觀與負重，終結技視為滿載",
 MC_CHANGECART:"未開放手推車外觀",

 ...Object.fromEntries(["SO_SUMMON_AGNI","SO_SUMMON_AQUA","SO_SUMMON_VENTUS","SO_SUMMON_TERA","EM_SUMMON_ELEMENTAL_ARDOR","EM_SUMMON_ELEMENTAL_DILUVIO","EM_SUMMON_ELEMENTAL_PROCELLA","EM_SUMMON_ELEMENTAL_TERREMOTUS","EM_SUMMON_ELEMENTAL_SERPENS"].map(k=>[k,"學會後可在場內選擇單一精靈，切換後記憶，不獨立攻擊"])),
 PF_HPCONVERSION:"單人模式未啟用 SP",PF_SOULCHANGE:"無隊友與 SP 系統",PF_SOULBURN:"未開放對玩家使用",
 EM_ACTIVITY_BURN:"尚未啟用行動點數",EM_INCREASING_ACTIVITY:"尚未啟用行動點數",WS_WEAPONREFINE:"精煉請使用城內 NPC",MT_M_MACHINE:"施法免耗材料",
 HP_MANARECHARGE:"未開放 SP 消耗",
 AB_CONVENIO:"單人模式沒有可召集的隊友",
 WM_RANDOMIZESPELL:"僅能解除其他玩家的高級合奏",PR_MAGNIFICAT:"未開放 SP 回復",MG_SRECOVERY:"未開放 SP 回復",NJ_NINPOU:"未開放 SP 回復",
 WM_SONG_OF_MANA:"未開放 SP 回復",DC_UGLYDANCE:"限有 SP 的敵方玩家",MO_ABSORBSPIRITS:"未開放 SP 與氣彈吸取",
 CH_SOULCOLLECT:"已按滿氣彈計算，不消耗氣彈",BS_REPAIRWEAPON:"未開放裝備損壞",
 WZ_ESTIMATION:"戰鬥中可手動查詢附近魔物情報",CG_MARIONETTE:"需其他隊員",WM_DEADHILLHERE:"需倒地的隊員",
 CG_SPECIALSINGER:"單人合奏已允許自由移動",BD_ADAPTATION:"常駐演奏無需中止，請在出戰前調整",
 CG_HERMODE:"需攻城地圖及隊員",WM_SOUND_OF_DESTRUCTION:"需有演奏狀態的敵方玩家",
 WM_MELODYOFSINK:"限敵方玩家",WM_BEYOND_OF_WARCRY:"限敵方玩家",WM_SATURDAY_NIGHT_FEVER:"限敵方玩家",
 TR_RETROSPECTION:"已選演奏整場有效，不重複施放",
 KO_KYOUGAKU:"限敵方玩家",KO_JYUSATSU:"限敵方玩家",KG_KAGEHUMI:"限隱匿中的敵方玩家",OB_OBOROGENSOU:"限玩家，未開放 SP",

 SC_SHADOWFORM:"習得等級用於魅影追蹤者石與 II（頭中）的技能共通延遲減免，不開放主動轉移傷害",
 WH_WIND_SIGN:"僅供學習憤怒暴風，無獨立戰鬥效果",
 AG_ENERGY_CONVERSION:"未開放 SP 回復",

 WL_FREEZE_SP:"未開放屬性球或魔法書儲存與釋放",
 WL_READING_SB:"未開放屬性球或魔法書儲存與釋放",
 WL_RELEASE:"未開放屬性球或魔法書儲存與釋放",
 WL_SUMMONSTONE:"未開放屬性球或魔法書儲存與釋放",
 WL_SUMMONWB:"未開放屬性球或魔法書儲存與釋放",
 WL_SUMMONBL:"未開放屬性球或魔法書儲存與釋放",
 WL_SUMMONFB:"未開放屬性球或魔法書儲存與釋放",

 WL_STASIS:"未開放區域魔法封鎖",

 WL_SIENNAEXECRATE:"未開放石化",
 WL_WHITEIMPRISON:"未開放白色監獄",
 SR_CURSEDCIRCLE:"咒縛未開放",
 SR_ASSIMILATEPOWER:"滿氣彈，不消耗氣彈",SR_POWERVELOCITY:"未開放轉移氣彈",
 SR_GENTLETOUCH_ENERGYGAIN:"已採滿氣彈",

 ...Object.fromEntries(["GN_THORNS_TRAP","GN_BLOOD_SUCKER",
  "GN_WALLOFTHORN","GN_DEMONIC_FIRE","GN_FIRE_EXPANSION",
  "GN_MANDRAGORA","GN_ILLUSIONDOPING"].map(key=>[key,"尚未開放此技能的戰鬥效果"])),
 ...Object.fromEntries(["GN_CHANGEMATERIAL","GN_MIX_COOKING","GN_S_PHARMACY","BO_BIONIC_PHARMACY"]
   .map(key=>[key,"尚未開放製作系統"])),
 BO_THE_WHOLE_PROTECTION:"未開放化學保護",BO_ADVANCE_PROTECTION:"未開放化學保護",
 RK_DEATHBOUND:"未開放特殊反擊",LG_REFLECTDAMAGE:"未開放反射",CR_REFLECTSHIELD:"未開放反射",
 LG_BANDING:"需要隊友",
 LG_TRAMPLE:"沒有可踩除的敵方陷阱",
 RA_WUGDASH:"騎狼尚未開放，無法使用疾狼術",NC_PILEBUNKER:"需裝備衝擊椎，目前武器清單未開放",
 RA_WUGMASTERY:"學會狼突擊後隨普攻觸發，未開放獨立狼隻",RA_WUGRIDER:"未開放騎狼",RA_CAMOUFLAGE:"未開放偽裝",
 GC_CLOAKINGEXCEED:"未開放偽裝強化，野蠻衝擊維持 3 擊",SC_MAELSTROM:"未開放地面魔法吸收",SC_BLOODYLUST:"未開放狂暴領域",
 SC_ESCAPE:"未開放後退設陷阱",SC_MANHOLE:"未開放隔離目標",SC_DIMENSIONDOOR:"未開放傳送",SC_CHAOSPANIC:"未開放混亂領域",
 IG_REBOUND_SHIELD:"需保護隊友",IG_ULTIMATE_SACRIFICE:"需保護隊友",
 WH_HAWK_M:"學會獵鷹奇襲後隨弓普攻觸發，未開放獨立獵鷹",
 RG_GANGSTER:"需要隊友",RG_CLEANER:"未開放塗鴉",RG_FLAGGRAFFITI:"未開放塗鴉",
 HT_SHOCKWAVE:"魔物沒有 SP",RK_DRAGONHOWLING:"未開放恐懼狀態",
 ...Object.fromEntries(["RG_STRIPHELM","RG_STRIPARMOR","RG_STRIPSHIELD","RG_STRIPWEAPON","GC_WEAPONCRUSH","SC_STRIPACCESSARY","ABC_STRIP_SHADOW"].map(k=>[k,"不開放卸除裝備"]))
};
const upperGraceStatuses=["stone","freeze","stun","poison","silence","blind","sleep","bleeding","curse","confusion","hallucination","burning","crystalize","freezing","deepSleep","fear","mandragora"];
const upperCureStatuses=["stone","freeze","stun","poison","silence","blind","hallucination"];
// twRO 5002 / 5328, 2026-12-20. Percentage points in the long-range physical pool.
const upperUnlimitRates=[0,150,200,250,300,350];
// twRO GN_CARTBOOST #2478. Speed is a reduction in walk delay, capped at 60%.
// https://www.pttweb.cc/bbs/RO/M.1788655059.A.918
const upperGeneticCartSpeed=[0,50,50,75,75,100];
// TWRO percentages added to the skill's base ratio, before equipment skill damage.
function survivorPhysicalRatioBonus(ext){
 const x=ext.upper;
 return 2*(ext.sight??0)+(x?.overMax?20*x.overMax:ext.renewalOverthrust??0)+(x?.heatBarrel?60+20*x.heatBarrel:0);
}
function survivorNoboruRangeBonus(ext){
 return 30*(ext.upper?.noboru??0)+5*(ext.upper?.rushQuake??0);
}
function survivorSymphonySkillBonus(ext,key){
 if(!ext.upper?.mystic||!["TR_ROSEBLOSSOM","TR_RHYTHMSHOOTING","TR_SOUNDBLEND"].includes(key))return 0;
 return 100;
}
function upperRangedBonus(ext){
 const x=ext?.upper;
 return Math.max(x?.ranged??0,x?.gale?upperUnlimitRates[5]:0);
}
// kROM 2596–2599. Only the first equipped soul may take effect.
const upperBuff={
 SU_HISS:{catHiss:1},SU_GROOMING:{catGroom:1},SU_PURRING:{catGroom:1},
 SU_FRESHSHRIMP:{freshShrimp:1},SU_SHRIMPARTY:{shrimpParty:1},SU_SPIRITOFSEA:{seaSpirit:1},
 SP_SOULUNITY:{soulUnity:1},
 SU_SPIRITOFLAND:{landSpirit:1},SU_SOULATTACK:{soulAttack:1},SU_TUNAPARTY:{},SU_STOOP:{stoop:1},SU_SPIRITOFLIFE:{animalSpirit:1},SU_POWEROFSEA:{seaPower:1},SU_MEOWMEOW:{chattering:1},
 SOA_TALISMAN_OF_PROTECTION:{protectionCharmRank:1},SOA_TOTEM_OF_TUTELARY:{},
 SP_SOULGOLEM:{golemSoul:1},SP_SOULSHADOW:{shadowSoul:1},SP_SOULFALCON:{falconSoul:1},SP_SOULFAIRY:{fairySoul:1},
 SU_ARCLOUSEDASH:{arclouse:1},SU_BUNCHOFSHRIMP:{shrimp:1},SU_CHATTERING:{chattering:1},SU_TUNABELLY:{},
 SP_SOULENERGY:{soulCapacity:3},SP_SOULCOLLECT:{soulCollect:1},SP_SOULREAPER:{soulHarvest:1},
 SOA_SOUL_GATHERING:{},SH_COMMUNE_WITH_KI_SUL:{turtleLink:1},SH_KI_SUL_WATER_SPRAYING:{},
 SH_BLESSING_OF_MYSTICAL_CREATURES:{spiritMagic:10,spiritPhysical:10},SH_COLORS_OF_HYUN_ROK:{deerColor:1},
 SU_SPRITEMABLE:{doramHealth:1000},SU_POWEROFLAND:{landPower:1,int:20},SU_POWEROFLIFE:{doramLife:20},
 SOA_TALISMAN_MASTERY:{spiritMagic:1},SOA_SOUL_MASTERY:{spiritSpl:1},
 SOA_TALISMAN_OF_MAGICIAN:{spiritMagic:2},SOA_TALISMAN_OF_WARRIOR:{spiritPhysical:2},
 SOA_TALISMAN_OF_FIVE_ELEMENTS:{fiveElements:4},SOA_SOUL_OF_HEAVEN_AND_EARTH:{spiritEarth:1},
 SH_COMMUNE_WITH_CHUL_HO:{tigerLink:1},SH_COMMUNE_WITH_HYUN_ROK:{deerLink:1},
 SH_MYSTICAL_CREATURE_MASTERY:{spiritMagic:1,spiritPhysical:1},
 SH_KI_SUL_AND_CHUL_HO:{tigerResonance:1},SH_KI_SUL_AND_HYUN_ROK:{deerResonance:1},
 SH_TEMPORARY_COMMUNION:{spiritHeal:3,spiritMagic:3,spiritPhysical:3,tigerLink:1,deerLink:1},
 SH_MARINE_FESTIVAL_OF_KI_SUL:{turtlePhysical:2},SH_SANDY_FESTIVAL_OF_KI_SUL:{turtleMagic:2},
 PF_MEMORIZE:{},
 PF_FOGWALL:{},
 SO_FIREWALK:{fireWalk:1},
 SO_ELECTRICWALK:{electricWalk:1},
 SO_STRIKING:{striking:1},
 SO_WARMER:{},
 SO_ELEMENTAL_SHIELD:{},
 WS_MELTDOWN:{meltdown:1},
 WS_CARTBOOST:{wsBoost:1},
 WS_OVERTHRUSTMAX:{overMax:1},
 NC_ACCELERATION:{accelMado:1},
 NC_HOVERING:{hoverMado:1},
 NC_F_SIDESLIDE:{},
 NC_B_SIDESLIDE:{},
 NC_SHAPESHIFT:{shapeMado:1},
 NC_NEUTRALBARRIER:{neutralBarrier:1},
 NC_REPAIR:{},
 NC_RESEARCHFE:{researchFE:1},
 RL_E_CHAIN:{eChain:1},
 RL_P_ALTER:{pAlter:1},
 RL_HEAT_BARREL:{heatBarrel:1},
 SA_CASTCANCEL:{},

 MI_RUSH_WINDMILL:{windmill:1},MI_ECHOSONG:{echoSong:1},
 EM_SPELL_ENCHANTING:{spellEnchant:1},EM_MAGIC_BOOK_M:{magicBook:1},EM_ELEMENTAL_INTEGRATION:{integration:1},
 GN_TRAINING_SWORD:{geneticSword:1},GN_REMODELING_CART:{},GN_CARTBOOST:{geneticCart:1},
 NC_MADOLICENCE:{madoLicense:1},NC_TRAININGAXE:{axeTraining:1},NC_MAINFRAME:{mainframe:1},
 MT_D_MACHINE:{defenseDevice:1},PF_DOUBLECASTING:{doubleBolt:1},MT_TWOAXEDEF:{twoAxe:1},MT_ABR_M:{study:1},MT_SUMMON_ABR_BATTLE_WARIOR:{abrWarrior:1},MT_SUMMON_ABR_DUAL_CANNON:{abrDual:1},MT_SUMMON_ABR_INFINITY:{abrInfinity:1},
 RL_RICHS_COIN:{},SO_SPELLFIST:{spellFist:1},NW_GRENADE_FRAGMENT:{fragment:1},NW_AUTO_FIRING_LAUNCHER:{launcher:1},NW_P_F_I:{pfi:1},NW_GRENADE_MASTERY:{study:1},NW_INTENSIVE_AIM:{aimCount:10},NW_HIDDEN_CARD:{hiddenCard:1},NW_TACTICAL_REPOSITIONING:{},
 PR_SLOWPOISON:{slowPoison:1},HP_ASSUMPTIO:{assumptio:1},HP_BASILICA:{basilica:1},HP_MEDITATIO:{meditation:1},
 AB_ANCILLA:{},AB_CLEMENTIA:{clementia:1},AB_CANTO:{canto:1},AB_CHEAL:{},AB_EPICLESIS:{epiclesis:1},AB_PRAEFATIO:{},
 AB_LAUDAAGNUS:{agnus:1},AB_LAUDARAMUS:{ramus:1},AB_RENOVATIO:{renovatio:1},AB_HIGHNESSHEAL:{},
 AB_EXPIATIO:{expiatio:1},AB_DUPLELIGHT:{duple:1},AB_SECRAMENT:{secrament:1},AB_OFFERTORIUM:{offertorium:1},
 CD_REPARATIO:{},CD_MEDIALE_VOTUM:{mediale:1},CD_MACE_BOOK_M:{maceBook:1},CD_ARGUTUS_VITA:{vita:1},
 CD_ARGUTUS_TELUM:{telum:1},CD_PRESENS_ACIES:{acies:1},CD_FIDUS_ANIMUS:{fidus:1},
 CD_COMPETENTIA:{competentia:1},CD_DILECTIO_HEAL:{},CD_RELIGIO:{religio:1},CD_BENEDICTUM:{benedictum:1},
 SHC_VENOMIGNITION:{venomIgnition:1},WH_PRIMED_TRAP:{primedTrap:1},
 SS_SHINKIROU_GUNSHU:{},SS_NOBORU:{noboru:1},
 BO_BIONICS_M:{bionics:1},BO_CREEPER:{creeper:1},BO_WOODENWARRIOR:{woodenWarrior:1},BO_WOODEN_FAIRY:{woodenFairy:1},BO_HELLTREE:{hellTree:1},
 IQ_FIRST_FAITH_POWER:{faithChapter:1},IQ_JUDGE:{judgeChapter:1},IQ_THIRD_EXOR_FLAME:{flameChapter:1},
 CG_MOONLIT:{moonlit:1},KO_YAMIKUMO:{cloudHide:1},KO_ZANZOU:{decoy:1},NV_HELPANGEL:{angel:1},WM_SIRCLEOFNATURE:{nature:1},WM_UNLIMITED_HUMMING_VOICE:{humming:1},
 KO_MEIKYOUSISUI:{calm:1},KO_IZAYOI:{izayoi:1},KG_KAGEMUSYA:{warrior:1},OB_ZANGETSU:{crescent:1},
 KO_KAHU_ENTEN:{fireCharm:1},KO_HYOUHU_HUBUKI:{waterCharm:1},KO_KAZEHU_SEIRAN:{windCharm:1},KO_DOHU_KOUKAI:{earthCharm:1},SS_FOUR_CHARM:{fourCharm:1},

 KO_LEFT:{ninjaLeft:1},KO_RIGHT:{ninjaRight:1},
 TR_KVASIR_SONATA:{kvasir:1},TR_MYSTIC_SYMPHONY:{mystic:1},TR_PRON_MARCH:{march:1},TR_MUSICAL_INTERLUDE:{interlude:1},TR_JAWAII_SERENADE:{jawaii:1},
 WM_FRIGG_SONG:{frigg:1},WM_DANCE_WITH_WUG:{wargDance:1},WM_LERADS_DEW:{lerad:1},
 HN_OVERCOMING_CRISIS:{overcomingCrisis:1},HN_BREAKINGLIMIT:{breakingLimit:1},HN_RULEBREAK:{ruleBreak:1},
 NV_BREAKTHROUGH:{breakthrough:1},NV_TRANSCENDENCE:{transcendence:1},
 WM_LESSON:{lesson:1},WA_SWING_DANCE:{swingDance:1},WA_SYMPHONY_OF_LOVER:{symphony:1},WA_MOONLIT_SERENADE:{serenade:1},
 HN_SELFSTUDY_TATICS:{study:1},HN_SELFSTUDY_SOCERY:{study:1},TR_STAGE_MANNER:{study:1},
 WL_RECOGNIZEDSPELL:{recognizedSpell:1},AG_CLIMAX:{climax:1},WL_RADIUS:{radiusMastery:1},WL_TELEKINESIS_INTENSE:{telekinesis:1},AG_TWOHANDSTAFF:{staffMastery:1},
 SR_CRESCENTELBOW:{elbow:1},SR_LIGHTNINGWALK:{lightningWalk:1},SR_GENTLETOUCH_CURE:{},
 IQ_POWERFUL_FAITH:{powerfulFaith:1},IQ_FIRM_FAITH:{firmFaith:1},IQ_SINCERE_FAITH:{sincereFaith:1},
 IQ_WILL_OF_FAITH:{willFaith:1},SR_RAISINGDRAGON:{raisingDragon:1},
 SR_GENTLETOUCH_CHANGE:{gtChange:1},SR_GENTLETOUCH_REVITALIZE:{gtVital:1},
 DK_CHARGINGPIERCE:{chargingPierce:1},ALL_FULL_THROTTLE:{fullThrottle:1},
 LG_FORCEOFVANGUARD:{vanguard:1},LG_PRESTIGE:{prestige:1},LG_PIETY:{piety:1},
 BO_RESEARCHREPORT:{},
 RK_ENCHANTBLADE:{blade:1},RK_DRAGONTRAINING:{dragon:1},RK_RUNEMASTERY:{},LG_SHIELDSPELL:{shieldSpell:1},LG_EXEEDBREAK:{next:100},
 LG_INSPIRATION:{inspiration:1},LG_KINGS_GRACE:{grace:1},RA_FEARBREEZE:{breeze:1},RA_RANGERMAIN:{ranger:5},
 RA_TOOTHOFWUG:{fang:30},RA_RESEARCHTRAP:{int:1},RA_UNLIMIT:{ranged:upperUnlimitRates},
 GC_RESEARCHNEWPOISON:{},GC_CREATENEWPOISON:{},GC_POISONINGWEAPON:{},
 SHC_POTENT_VENOM:{potentVenom:2},SHC_ENCHANTING_SHADOW:{enchantingShadow:1},
 GC_WEAPONBLOCKING:{blocking:1},GC_HALLUCINATIONWALK:{flee:50,magicDodge:10},
 SC_REPRODUCE:{reproduceRank:1},SC_AUTOSHADOWSPELL:{shadowRank:1},
 DK_SERVANTWEAPON:{servant:1},DK_TWOHANDDEF:{twoHand:1},DK_VIGOR:{vigor:1},
 IG_GUARD_STANCE:{guardStance:1},IG_GUARDIAN_SHIELD:{barrier:25},IG_SHIELD_MASTERY:{shield:3},
 IG_SPEAR_SWORD_M:{spear:3},IG_ATTACK_STANCE:{attackStance:1},IG_HOLY_SHIELD:{holy:1},
 WH_ADVANCED_TRAP:{advancedTrap:20},WH_NATUREFRIENDLY:{hawkNature:1},WH_CALAMITYGALE:{gale:1},
 SHC_SHADOW_EXCEED:{exceed:1},SHC_SHADOW_SENSE:{sense:1,flee:10},
 ABC_DAGGER_AND_BOW_M:{dagger:1},ABC_MAGIC_SWORD_M:{sword:1},ABC_FROM_THE_ABYSS:{abyss:1},ABC_ABYSS_SLAYER:{slayer:1},
 SKE_WAR_BOOK_MASTERY:{book:1},SKE_SKY_MASTERY:{mastery:1},SKE_ENCHANTING_SKY:{sky:1}
};
const upperControl={
 SU_NYANGGRASS:{mark:true},SU_CN_POWDERING:{},SU_SV_ROOTTWIST:{root:true},
 SP_SOULCURSE:{mark:true},
 MI_HARMONIZE:{},
 PF_MINDBREAKER:{},
 PF_SPIDERWEB:{},
 SO_VACUUM_EXTREME:{},
 SO_ARRULLO:{},
 SO_FIRE_INSIGNIA:{mark:true},
 SO_WATER_INSIGNIA:{mark:true},
 SO_WIND_INSIGNIA:{mark:true},
 SO_EARTH_INSIGNIA:{mark:true},
 NC_INFRAREDSCAN:{},
 NC_ANALYZE:{},
 NC_MAGNETICFIELD:{},
 RL_B_TRAP:{mark:true},
 RL_FLICKER:{mark:true},
 RL_FALLEN_ANGEL:{mark:true},
NC_SELFDESTRUCTION:{},RL_C_MARKER:{mark:true},
 AB_ORATIO:{mark:true},AB_SILENTIUM:{},AB_VITUPERATUM:{mark:true},AB_CLEARANCE:{},
 CG_TAROTCARD:{},KO_HAPPOKUNAI:{mark:true},KG_KYOMU:{},SS_SHINKIROU:{mark:true},TR_GEF_NOCTURN:{},TR_AIN_RHAPSODY:{},TR_ROKI_CAPRICCIO:{},TR_NIPELHEIM_REQUIEM:{},
 WM_POEMOFNETHERWORLD:{root:1},WM_VOICEOFSIREN:{},WM_LULLABY_DEEPSLEEP:{},WM_GLOOMYDAY:{},
 KO_MUCHANAGE:{mark:true},KO_ZENKAI:{},KO_MAKIBISHI:{mark:true},KO_GENWAKU:{},OB_AKAITSUKI:{},SS_AKUMUKESU:{mark:true},

 WL_MARSHOFABYSS:{},
 GC_POISONSMOKE:{},RA_ELECTRICSHOCKER:{root:1},
 RA_MAGENTATRAP:{element:"Fire"},RA_COBALTTRAP:{element:"Water"},RA_MAIZETRAP:{element:"Earth"},RA_VERDURETRAP:{element:"Wind"},
 GC_VENOMIMPRESS:{venom:10}
};
const upperLabels={defenseDevice:"啟動防禦裝置",doubleBolt:"雙倍投擲",spellFist:'魔力拳',fragment:'榴彈碎片',launcher:'自動射擊發射器',windmill:"朝風車突擊",echoSong:"回音之歌",spellEnchant:"咒力賦予",magicBook:"魔法書精熟",integration:"元素整合",madoLicense:"魔導機甲執照",axeTraining:"斧頭鍛鍊",mainframe:"主體改造",twoAxe:"雙手斧防禦",abrWarrior:"決戰勇士",abrDual:"雙子加農砲",abrInfinity:"無限戰火",pfi:"槍械精熟",aimCount:"瞄準層數",hiddenCard:"王牌出手",study:"技能公式等級",advancedTrap:"風鷹陷阱增傷%",mastery:"天帝技能公式精熟等級",next:"下次普攻基礎增傷%",
 ranger:"對動物、植物、魚貝攻擊與耐性 +",fang:"狼攻擊追加傷害 +",int:"陷阱公式強化，INT +",ranged:"遠距物理增傷%",
 reproduceRank:"複製等級上限",shadowRank:"自動魅影唸咒等級",servant:"死侍武器等級",abyss:"深淵法球等級",
 root:"定身，魔物無 SP，技能等級",venom:"目標毒屬性耐性降低（百分點）",shield:"裝備盾牌時 RES +",spear:"單手劍或長矛 HIT +",barrier:"進場防護罩耐久比例%"};
function upperEffectText(k,r){
 const description={
  SU_HISS:"完全迴避 +50，移動延遲 −50%",
  SU_GROOMING:"FLEE +100，與咕嚕咕嚕不疊加。可施法時以輔助技能解除中毒、出血等異常",
  SU_PURRING:"FLEE +100，與舔毛不疊加。可施法時以輔助技能解除中毒、出血等異常",
  SU_FRESHSHRIMP:"每 "+(11-r)+" 秒回復 HP，依基礎魔攻、武器魔攻與海洋系技能計算",
  SU_SHRIMPARTY:"依已學活蝦等級回復自身，與活蝦不疊加。單人無 SP",
  SU_SPIRITOFSEA:"活蝦治療、鮪魚派對護盾加倍",
  SP_SOULUNITY:"每 3 秒回復 "+150*r+" HP",
  SU_STOOP:"受到傷害 −90%，擊退解除尚未支援",
  SU_SPIRITOFLIFE:"小雞啄擊、白鼠創傷、瘋兔胡蘿蔔重擊與野豬之魂依剩餘 HP 比例增傷，滿血 +100%",
  SU_SPIRITOFLAND:"植物技能各觸發 3 秒增益。喵喵草、獼猴桃根莖纏繞使 MATK 增加 Base 等級。獼猴桃梗槍使移動延遲 −50%，貓薄荷灑粉增加完全迴避（Base 等級 ÷ 12），貓薄荷隕石期間受到遠距物理或魔法傷害會以獼猴桃梗槍反擊",
  SU_SOULATTACK:"普攻改為遠距離物理攻擊，射程增加 14 格",
  SU_NYANGGRASS:"區域內魔物 DEF、MDEF 減半，離開立即解除",
  SU_CN_POWDERING:"區域內一般魔物武器攻擊、魔法攻擊減半，移動延遲 +"+25*r+"%。自然回復與材料消耗尚未開放",
  SU_SV_ROOTTWIST:"束縛單一非首領目標，32 格內每秒 100 點無屬性傷害",
  SU_POWEROFSEA:"MHP +1000、治療量 +10%，海鮮系七招合計 20 點再加 MHP 3000、治療量 20%",
  SU_MEOWMEOW:"ATK、MATK +100，與喵喵不休不重複，移動延遲 −50%",
  SU_TUNAPARTY:"30 秒內最多吸收最大 HP 的 "+10*r+"% 傷害，耗盡後依冷卻補盾",
  SOA_TALISMAN_OF_PROTECTION:"每 3 秒回復 HP，基礎 "+500*r+" + 符咒研究每級 "+50*r+"，另計等級、INT 和 CRT",
  SOA_TOTEM_OF_TUTELARY:"每 2 秒回復範圍內的 HP，基礎 "+(500+500*r)+" + 符咒研究每級 "+50*r+"，另計等級和 CRT",
  SP_SOULGOLEM:"靈魂擇一，依裝配順序。DEF +"+60*r+"、MDEF +"+(15+5*r),
  SP_SOULSHADOW:"靈魂擇一，依裝配順序。CRI +"+(10+2*r)+"、ASPD +"+Math.ceil(r/2),
  SP_SOULFALCON:"靈魂擇一，依裝配順序。ATK +"+10*r+"、HIT +"+[0,10,10,13,13,15][r],
  SP_SOULFAIRY:"靈魂擇一，依裝配順序。MATK +"+10*r+"、變動詠唱 −"+[0,5,5,7,7,10][r]+"%",
  SU_ARCLOUSEDASH:"AGI +"+(15+5*r)+"、遠距離物理傷害 +10%，移動延遲 −25%",
  SU_CHATTERING:"ATK、MATK +100，移動延遲 −50%",
  SU_BUNCHOFSHRIMP:"ATK、MATK +10%。HP 低於 70% 時另以輔助技能恢復自身 HP",
  SU_TUNABELLY:"生命低於 70% 時回復最大 HP 的 "+(20*r-10)+"%",
  SU_SPRITEMABLE:"MHP +1000",SU_POWEROFLAND:"INT +20，植物系合計 20 點再加 MATK 20%",SU_POWEROFLIFE:"HIT、FLEE、CRI +20，動物系合計 20 點再加遠距離物理傷害 20%",
  SP_SOULENERGY:"靈魂能量上限 "+(5+3*r)+" 顆",
  SP_SOULCOLLECT:"每 "+(70-10*r)+" 秒獲得 1 顆靈魂能量",
  SP_SOULREAPER:"攻擊時有 "+(10+5*r)+"% 機率取得 1 顆靈魂能量",
  SP_SOULCURSE:"消耗 3 顆靈魂能量，"+20*r+"% 機率施加詛咒 20 秒，暗屬性抗性降低 100%（首領 20%）。",
  SOA_SOUL_GATHERING:"靈魂蓄積時補滿能量。",
  SH_COMMUNE_WITH_KI_SUL:"強化神龜灑水砲的回復量。",
  SH_KI_SUL_WATER_SPRAYING:"生命低於 70% 時回復自身 HP。基礎 "+500*r+"，交流時 "+750*r+"，另計靈物互動、INT、H.PLUS（含 CRT）及等級。",
  SH_BLESSING_OF_MYSTICAL_CREATURES:"P.ATK、S.MATK +"+10*r,
  SH_COLORS_OF_HYUN_ROK:"貓薄荷隕石、玄鹿葉風、玄鹿砲與玄鹿靈力發揮："+["水","風","地","火","暗","聖","解除"][r-1]+(r===7?"":"屬性"),
  SOA_TALISMAN_MASTERY:"S.MATK +"+r+"，提升符咒倍率",SOA_SOUL_MASTERY:"SPL +"+r+"，提升引魂技能倍率",
  SOA_TALISMAN_OF_MAGICIAN:"S.MATK +"+2*r,SOA_TALISMAN_OF_WARRIOR:"P.ATK +"+2*r,
  SOA_TALISMAN_OF_FIVE_ELEMENTS:"裝備武器時，對水風地火無屬性敵人物魔傷害 +"+4*r+"%。不消耗渡靈符。",
  SOA_SOUL_OF_HEAVEN_AND_EARTH:"近距、遠距物傷及全屬性魔傷 +"+(5+2*r)+"%",
  SH_MYSTICAL_CREATURE_MASTERY:"P.ATK、S.MATK +"+r+"，提升靈物技能倍率",
  SH_COMMUNE_WITH_CHUL_HO:"鐵虎空心爪可暴擊，鐵虎咆哮範圍半徑增加 1 格，兩招及虎高空亂打改用交流倍率",
  SH_COMMUNE_WITH_HYUN_ROK:"玄鹿葉風與玄鹿砲改用交流倍率",
  SH_KI_SUL_AND_CHUL_HO:"鐵虎空心爪、鐵虎亂舞 +50%，鐵虎咆哮 +30%，虎高空亂打 +60%",
  SH_KI_SUL_AND_HYUN_ROK:"玄鹿葉風 +50%，玄鹿砲 +30%，玄鹿靈力發揮 +60%",
  SH_TEMPORARY_COMMUNION:"須先學會至少一種靈物交流，開啟鐵虎、玄鹿及神龜交流，P.ATK、S.MATK、H.PLUS +"+3*r+"。",
  SH_MARINE_FESTIVAL_OF_KI_SUL:"POW、CRT、CON +"+2*r,SH_SANDY_FESTIVAL_OF_KI_SUL:"SPL、WIS、STA +"+2*r
 }[k];
 if(description)return description;
 if(k==="BO_RESEARCHREPORT")return "強化強酸禁地、爆炸炸藥、混亂的荊棘與星塵炸裂。爆炸炸藥從 3 段增至 5 段，混亂的荊棘從 3 段增至 4 段";
 if(upperSizes[k])return ({DK_TWOHANDDEF:"雙手劍、雙手矛或雙手斧減傷",ABC_DAGGER_AND_BOW_M:"短劍或弓物理增傷",ABC_MAGIC_SWORD_M:"短劍或單手劍魔法增傷"})[k]+"（小／中／大）"+upperSizes[k][r-1].join("%／")+"%";
 const element=upperControl[k]?.element;
 if(element)return "將一般魔物轉為"+({Fire:"火",Earth:"地",Wind:"風",Water:"水"})[element]+"屬性";
 return ({
 AG_CLIMAX:"入場前可在輔助設定選擇已學等級，入場後常駐。強化冰刃斬、巨石降臨、暴風加農砲及豔紅魔矢。"+[
  "","毀滅颶風追加一次 MATK 12500% 風屬性魔法攻擊，依 Base 等級調整。水晶波爆改為 DEF +300、MDEF +100、水屬性抗性及水屬性魔法傷害 +30%。震裂術每輪兩個落點，技能傷害 -50%。萬紫千紅落花間隔與持續時間減半。",
  "毀滅颶風擊退一般魔物 2 格。水晶波爆增至三擊，震裂術每次爆炸擴至 9×9 格，萬紫千紅每輪兩個落點。",
  "以下加成與裝備的同技能增傷相加。毀滅颶風 +150%、水晶波爆首擊 +50%、震裂術 +200%、萬紫千紅 +300%。",
  "毀滅颶風改為 MATK +100、風屬性魔法傷害 +30%。水晶波爆首擊 -50%、餘震 +150%。震裂術和萬紫千紅改為地、火易傷，持續 30 秒。",
  "毀滅颶風擴至 19×19 格，技能傷害 -20%。水晶波爆擴至 15×15 格，每個命中目標產生 5×5 格餘震。震裂術落點集中於 7×7 格。萬紫千紅結束時追加 MATK 85000% 火屬性魔法攻擊，依 Base 等級調整。"][r],
 WL_RADIUS:"指定咒術士魔法射程 +"+r+" 格。適用的三轉魔法固定詠唱減少 "+5*r+"% 加上 (INT + Base Lv) ÷ 15 取整數的百分比，與其他固定詠唱減免取較高值。",
 WL_TELEKINESIS_INTENSE:"念屬性魔法傷害 +"+40*r+"%，變動詠唱 -"+10*r+"%，未開放 SP 消耗",
 AG_TWOHANDSTAFF:"裝備雙手杖時 S.MATK +"+2*r,
 SR_CRESCENTELBOW:"受近距離物理攻擊時，觸發率 "+(50+5*r)+"% 加 Job Lv. 的一半。依敵人目前 HP、自身等級、ATK 與來襲傷害反擊一次，擊退 7 格，自身另受反擊傷害的 10%",
 SR_LIGHTNINGWALK:"受遠距離非魔法攻擊時，觸發率 "+(40+5*r)+"% 加 Job Lv. 的一半。迴避一次並移到攻擊者身前，受地形限制",
 SR_GENTLETOUCH_CURE:"恢復 "+120*r+" + 最大 HP 的 "+r+"%，依技能等級、DEX 與 Base Lv. 機率解除石化、冰凍、暈眩、中毒、沉默、黑暗與幻覺",
 IQ_POWERFUL_FAITH:"ATK +"+(5+5*r)+"，P.ATK +"+(5+2*r),
 IQ_FIRM_FAITH:"最大 HP +"+2*r+"%，RES +"+8*r,
 IQ_SINCERE_FAITH:"ASPD +"+Math.floor((1+r)/2)+"，必中率 +"+4*r+"%",
 IQ_WILL_OF_FAITH:"裝備拳套對惡魔與不死種族物理傷害 +"+(2+r)+"%，受到這兩種族的傷害 −"+r+"%",
 SR_RAISINGDRAGON:"最大 HP +"+r+"%，氣彈已按滿額計算，未開放 SP 效果",
 SR_GENTLETOUCH_CHANGE:"ATK +"+8*r+"，攻速增加 AGI × "+r+" ÷ 60 %（無條件捨去），爆氣散彈與修羅身彈倍率提高 30%。與點穴-活擇一",
 SR_GENTLETOUCH_REVITALIZE:"最大 HP +"+2*r+"%，HP 自然恢復量 +"+(50+30*r)+"%，素質 DEF +"+20*r+"，虎砲與羅剎破凰擊倍率提高 30%。與點穴-反擇一",
 RK_ENCHANTBLADE:"近戰普攻追加 MATK + INT + "+(100+r*20)+" × Base Lv ÷ 150，扣除魔物魔法防禦",
 CG_TAROTCARD:"成功率 "+8*r+"%，依原牌組抽取效果。無 SP、裝備破壞不生效，攻防減益持續 30 秒",
 CG_MOONLIT:"將周圍一般魔物推開兩格",KO_YAMIKUMO:"隱匿，攻擊後解除",KO_ZANZOU:"殘影 HP "+3000*(r+1)+"，吸引一般魔物普攻",
 KG_KYOMU:"魔物技能有 25% 機率失敗，魔物反射未開放",SS_SHINKIROU:"最多三個分身，跟隨指定忍術造成 30% 傷害",
 KO_HAPPOKUNAI:"物理追加 3 ×（前段 ATK × 2 + 右手武器 ATK）× "+(5+r)+" ÷ 5，無苦無彈藥加成",
 NV_HELPANGEL:"每秒回復 1000 HP，未開放 SP",WM_SIRCLEOFNATURE:"自然 HP 回復量 +"+50*r+"%，未開放 SP",
 WM_UNLIMITED_HUMMING_VOICE:"魔法傷害 +"+4*r+"%，另加課程每級 3%（最多 15%，推估）",
 WM_POEMOFNETHERWORLD:"使範圍內魔物定身",WM_VOICEOFSIREN:"魅惑魔物，受到傷害解除",
 WM_LULLABY_DEEPSLEEP:"深睡中首次受傷 +50%，受傷解除",WM_GLOOMYDAY:"迴避 -"+(20+5*r)+"%，攻速 -"+(15+5*r)+"%",
 TR_GEF_NOCTURN:upperSongText("降低 MRES ",5*r),TR_AIN_RHAPSODY:upperSongText("降低 RES ",5*r),
 TR_ROKI_CAPRICCIO:"混亂機率 "+4*r+"%，未開放不幸",TR_NIPELHEIM_REQUIEM:"詛咒機率 "+4*r+"%，未開放憂鬱",
 KO_IZAYOI:"MATK +"+25*r+"，免固定詠唱，變動詠唱減半",KO_MEIKYOUSISUI:"每秒回復 "+2*r+"% HP，40% 迴避（鎖版推估），未開放 SP",
 KG_KAGEMUSYA:"受傷 "+2*r+" 次解除。持武器時二刀連擊率 "+10*r+"%，八方飛刀追加部分 +20%",OB_ZANGETSU:"HP 偶數增加武器攻擊，奇數降低，未開放 SP",
 KO_KAHU_ENTEN:"火符",KO_HYOUHU_HUBUKI:"冰符",KO_KAZEHU_SEIRAN:"風符",KO_DOHU_KOUKAI:"地符",
 SS_FOUR_CHARM:"選配忍符時強化對應四轉忍術",KO_ZENKAI:"消耗 10 張符，設置 60 秒異常領域後立即補滿",
 KO_MUCHANAGE:"免消耗 Zeny，傷害 "+5000*r+"～"+10000*r+"，未學飛刀修練與首領各減半",
 KO_MAKIBISHI:"設置 "+(2+r)+" 個陷阱，物理 "+20*r+"%，暈眩率 "+10*r+"%",
 KO_GENWAKU:"與魔物換位，有機率混亂",OB_AKAITSUKI:"將目標治療轉為傷害",SS_AKUMUKESU:"消除範圍內敵人的惡夢",
 KO_LEFT:"雙持短劍時左手傷害 "+(50+10*r)+"%",
 KO_RIGHT:"雙持短劍時右手傷害 "+(70+10*r)+"%",
 TR_MYSTIC_SYMPHONY:"玫瑰箭矢、節奏射擊、混聲烙印技能增傷 +100%，與裝備技能增傷相加。對魚貝與人形的物理及魔法種族增傷 +50%。強化節奏戰波。",
 TR_KVASIR_SONATA:"攜帶時，普隆德拉進行曲、暮色小夜曲、音樂劇插曲的能力加成與葛帔尼亞夜曲、礦工狂想曲的減抗加倍。移速不加倍。",
 TR_PRON_MARCH:upperSongText("P.ATK +",3*r),
 TR_MUSICAL_INTERLUDE:upperSongText("RES +",5+5*r),
 TR_JAWAII_SERENADE:upperSongText("S.MATK +",3*r)+"，移速固定 +25%",
 WM_FRIGG_SONG:"最大 HP +"+5*r+"%，每秒回復 "+(80+20*r)+" HP",
 WM_DANCE_WITH_WUG:"攻速 +"+5*r+"%，固定詠唱時間 -"+(20+10*r)+"%",
 WM_LERADS_DEW:"最大 HP 增加 "+(2+3*r)+"%，另依課程每級 +3%，額外最多 +25%",
 HN_OVERCOMING_CRISIS:"最大 HP +"+15000*r+"，P.ATK、S.MATK 各 +"+3*r+"。進場時補滿 HP 一次。",
 HN_BREAKINGLIMIT:"雙重怪物互擊、連續盾擊衝撞、渦輪風刃 +120%，巨型音速投擲、高階怒爆 +100%，螺旋擊刺Max +100%。",
 HN_RULEBREAK:"隕石術猛擊與地面重力 +50%，雷鳴術風暴、新霜凍術與地獄毀滅 +70%，念力連擊攻擊 +40%。",
 NV_BREAKTHROUGH:"最大 HP +"+(350*r+(r>=5?250:0))+"，ATK +"+(15*r+(r>=5?25:0))+"。SP 未開放",
 NV_TRANSCENDENCE:"最大 HP +"+(350*r+(r>=5?250:0))+"，MATK +"+(15*r+(r>=5?25:0))+"。SP 未開放",
 WM_LESSON:"增加舞蹈加成，依習得等級計算。SP 未開放",
 WA_SWING_DANCE:"攻速與移速加成 "+3*r+"% 加課程等級%",
 WA_SYMPHONY_OF_LOVER:"MDEF +("+2*r+" + 課程等級 + Job Lv ÷ 4)%，聖、念屬性抗性 +"+3*r+"%",
 WA_MOONLIT_SERENADE:"MATK +"+(4+3*r)+" + 課程等級 + Job Lv ÷ 5",
 RK_DRAGONTRAINING:"龍息補正 "+(90+r*10)+"%，未開放坐騎負重",
 RA_FEARBREEZE:"弓普攻有 "+[0,12,12,21,27,30][r]+"% 機率連射，最多 "+Math.max(2,r)+" 擊",
 DK_CHARGINGPIERCE:"連刺攻擊、螺旋擊刺、百矛穿刺、狂暴粉碎每次施放命中累積 1 層。每層刷新 5 秒期限，滿 10 層後下次命中的指定技能倍率加倍並清空",
 ALL_FULL_THROTTLE:"立即恢復全部 HP，六項基本素質 +20%，移動延遲減少 25%。結束後反作用 10 秒，移動延遲增加 25% 並停止自然恢復。單人模式不消耗 SP",
 LG_FORCEOFVANGUARD:"最大 HP +"+3*r+"%，裝備 DEF +"+2*r+"%。單人模式不使用憤怒球",
 LG_PRESTIGE:"裝備 DEF 增加（"+15*r+" + 光之盾等級 × 10）× Base 等級 ÷ 100。魔法迴避率依 INT、LUK、Base 等級增加，基本值 "+r+"%",
 LG_PIETY:"自身鎧甲轉為聖屬性 Lv.1，不影響武器屬性",
 LG_INSPIRATION:"全素質 +"+6*r+"，HIT +"+12*r+"，最大 HP +"+4*r+"%，ATK、MATK +"+40*r+"，每 5 秒消耗 "+(3.5-.5*r)+"% HP。免疫中毒、黑暗、暈眩、沉默、混亂、石化、睡眠、出血、詛咒與冰凍。單人模式不消耗 SP",
 LG_SHIELDSPELL:["","每 3 秒恢復最大 HP 的 3%","SP 恢復未開放","ATK、MATK +150"][r],
 LG_KINGS_GRACE:"HP 低於 70% 或有可解除的異常時發動。解除異常，無敵並免疫異常，每秒恢復最大 HP 的 "+(3+r)+"%，期間無法移動、攻擊或施放技能",
 SHC_POTENT_VENOM:"致命塗毒生效時無視目標 "+2*r+"% 物理抗性（RES），與其他穿透合計上限 50%",
 SHC_ENCHANTING_SHADOW:"物理命中有 "+r+"% 機率賦予影子傷口，每層物理增傷 3%，上限 10 層，再次觸發刷新 15 秒",
 GC_WEAPONBLOCKING:"近距離武器攻擊格擋率 "+(10+2*r)+"%",
 GC_HALLUCINATIONWALK:"迴避 +"+50*r+"，魔法迴避 "+10*r+"%，未開放結束後懲罰",
 SHC_SHADOW_SENSE:"迴避 +"+10*r+"，短劍 CRI +"+(10+4*r)+"，拳刃 CRI +"+(5+2*r),
 SHC_SHADOW_EXCEED:"強化野蠻衝擊與永恆斬擊",SKE_ENCHANTING_SKY:"天氣地神生效時，天晨一陽與天陽可暴擊",
 SKE_WAR_BOOK_MASTERY:"裝備書本時 P.ATK +"+(2+r)+"，HIT +"+3*r,
 WH_NATUREFRIENDLY:"強化風鷹技能倍率，獵鷹奇襲的自動觸發機率提高 "+20*r+"%",
 RA_UNLIMIT:"遠距離物理傷害 +"+upperUnlimitRates[r]+"%，與裝備遠傷相加，與憤怒暴風取高、不重複",
 WH_CALAMITYGALE:"獲得菁英狙擊 Lv5（遠距離物理傷害 +"+upperUnlimitRates[5]+"%，與菁英狙擊不重複），毀滅風暴可暴擊，漸進狙擊傷害 +20%，漸進狙擊與毀滅風暴對動物、魚貝增傷 50%",
 IG_HOLY_SHIELD:"盾牌限定，暗與不死屬性耐性、聖屬性魔法傷害 +"+(5+2*r)+"%",
 IG_ATTACK_STANCE:"DEF -"+40*r+"，P.ATK、S.MATK +"+3*r,
 IG_GUARD_STANCE:"DEF +"+(50+50*r)+"，ATK -"+50*r,
 ABC_ABYSS_SLAYER:"P.ATK、S.MATK +"+(10+2*r)+"，HIT +"+(100+20*r),
 DK_VIGOR:"近戰普攻傷害 +"+(100+15*r)+"%，對人形、天使另 +"+10*r+"%，消耗 "+(110-10*r)+" HP"
 })[k]??Object.entries(upperBuff[k]??upperControl[k]).map(([a,b])=>upperLabels[a]+" "+b*r).join("、");
}
const upperId=key=>"ro_"+key.toLowerCase();
function survivorRegisterUpper(){
 // Quest skill 142 is available to every class through the two telescope sets.
 // Keep the grant out of job trees, random skill rolls and prerequisite points.
 const aid=survivorRenewal.ro_nv_firstaid={id:"ro_nv_firstaid",key:"NV_FIRSTAID",name:"緊急治療",rank:1,kind:"firstAid",target:"Self",equipment:true};
 we[aid.id]={...we.bash,id:aid.id,name:aid.name,rank:1,maxLevel:1,icon:re.icons.has("nv_firstaid")?"nv_firstaid":"al_heal",weapons:undefined,tags:["buff"]};
 for(const row of Object.values(survivorUpperData)){
  const {key,id,name,max}=row,attack=!!upperAttack[key]||key==="SR_FLASHCOMBO",control=!!upperControl[key];
  if(row.expanded&&!attack&&!control&&!upperBuff[key])upperPrerequisites[key]??="目前尚未支援此效果";
  if(!upperPrerequisites[key]&&!attack&&!control&&!upperBuff[key])throw Error("Missing upper skill "+key);
  const passive=key!=="SA_CASTCANCEL"&&!row.target&&!control&&!attack;
  const kind=upperPrerequisites[key]?"highUtility":key==="SHC_DANCING_KNIFE"?"highSupport":attack?"attack":passive?"upperPassive":"highSupport";
  const ranged=row.kro?!!row.ranged:!windhawkFields.has(key)&&(row.ranged||row.weapons?.includes("활")||key.startsWith("WH_")||key.includes("TRAP"));
  const icon=key.toLowerCase();
  const area=key==="SU_NYANGGRASS"?[2,2,3,3,4]:key==="SU_CN_POWDERING"?[1,1,2,2,3]:windhawkFields.has(key)?[1,1,2,2,3]:row.area??(row.target==="Ground"||row.target==="Self"&&attack?2:0);
  survivorRenewal[id]={...row,upper:true,rank:max,kind,area,ranged,control,
    ratio:upperAttack[key]?Array.from({length:max},(_,i)=>upperAttack[key][0]+upperAttack[key][1]*(i+1)):undefined};
  if(attack&&!row.magic)survivorWeaponAttackKeys.add(key);
  we[id]={...we.bash,id,name,icon:re.icons.has(icon)?icon:we.bash.icon,rank:max,maxLevel:max,
    weapons:row.weapons??(row.weaponTypes&&!row.weaponTypes.includes("Fist")?row.weaponTypes.map(t=>upperWeaponKinds[t]):undefined),needsShield:!!row.shield,tags:[ranged?"ranged":"melee",area?"aoe":"single",row.magic?"magic":"physical"]};
 }
}
const upperFixedLevel=new Set(["WL_TETRAVORTEX","RA_WUGBITE","RA_CLUSTERBOMB","RA_FIRINGTRAP","RA_ICEBOUNDTRAP","RA_WUGDASH","RA_WUGSTRIKE","RA_SENSITIVEKEEN","GC_VENOMPRESSURE","GC_DARKILLUSION","GC_DARKCROW","GC_PHANTOMMENACE"]);
function survivorUpperDescription(s,r){
 if(s.druid)return drDescription(s,r);
 if(s.key==="HN_OVERCOMING_CRISIS")return upperEffectText(s.key,r);
 switch(s.key){
  case "CD_LEX_EXPIATRIX":{
   const percent=([base,step])=>base+step*r;
   return "對單一目標造成 3 次聖屬性魔法傷害。攜帶安希拉時改為無屬性。"+
    "每擊 MATK "+percent(upperAttack[s.key])+"%，神聖權能生效時改為每擊 MATK "+percent(lexCompetentia)+"%。"+
    "兩者每擊皆另加靈魂忠誠等級 × 50 個百分點，再依 Base Lv 與 SPL 增傷。";
  }
  case "SR_FLASHCOMBO":return "3 秒內 ATK +"+(20+20*r)+"，依習得等級依序施放雙龍腳、大纏崩墜、虎砲。連擊 1.25 秒內無法移動或發動其他攻擊與技能，目標距離達 3 格或死亡時不追擊。";
  case "NW_GRENADE_MASTERY":return "被動。CON +"+r+"。以下為基礎倍率增加的百分點，另計 CON 與 Base 等級。初階手榴彈 +"+50*r+"、洞中急火 +"+20*r+"、落空手榴彈 +"+30*r+"。任務轟炸機主炸彈 +"+100*r+"、小型炸彈 +"+30*r+"。";
  case "TR_STAGE_MANNER":return "被動。裝備樂器、鞭子或弓時，P.ATK、S.MATK 各 +"+3*r+"。基礎倍率另加下列百分點。玫瑰箭矢兩段各加 CON × "+3*r+"。節奏射擊加 CON × "+5*r+"，混聲烙印時改為 × "+7*r+"。節奏戰波加 SPL × "+4*r+"，神秘交響曲時改為 × "+7*r+"。箭矢賦格曲學會後固定加 CON × 5。";
  case "MT_ABR_M":return "被動。超載協定基礎倍率增加 "+50*r+" 個百分點。單人模式的 ABR 只提供狀態，未開放召喚物獨立攻擊與防禦。";
  case "HN_SELFSTUDY_TATICS":return "被動。P.ATK +"+r+"。基礎倍率增加的百分點依施放技能等級計算。雙重怪物互擊、連續盾擊衝撞、螺旋擊刺Max 每級 +"+3*r+"，巨型音速投擲每級 +"+5*r+"。渦輪風刃、高階怒爆固定 +"+15*r+"。";
  case "HN_SELFSTUDY_SOCERY":return "被動。S.MATK +"+r+"。以下為施放技能每級增加的倍率百分點。隕石術猛擊 +"+5*r+"，雷鳴術風暴、新霜凍術 +"+3*r+"，地獄毀滅、念力連擊攻擊、地面重力首擊 +"+4*r+"，地面重力追擊 +"+2*r+"。";
  case "SKE_SKY_MASTERY":return "被動。以下為施放技能每級增加的倍率百分點。天地一陽、天晨一陽、天陽、天地一月、天晨一月、晨月、天命落星、天星、天星地行 +"+5*r+"。天地萬星 +"+3*r+"，天氣神陽 +"+7*r+"，天氣神月 +"+9*r+"。";
  case "GN_REMODELING_CART":return "被動。手推車龍捲風的基礎倍率提高 "+50*r+" 個百分點，另以滿載重量 "+(8000+500*r)+" ÷（150 − STR）取整數加成，STR 最高計 120。手推車加農砲固定按改良 Lv.5 計算，不隨本技能等級變動。";
  case "WM_LESSON":return "被動。重金屬音樂基礎倍率增加 "+60*r+" 個百分點，巨大共鳴每擊增加 "+50*r+" 個百分點（推估）。月光小夜曲 MATK、回音之歌 DEF 與朝風車突擊 ATK 各再 +"+r+"，戀人交響樂的 MDEF 加成再 +"+r+"%。塞壬之音、沉睡搖籃曲成功率各增加 "+2*r+" 個百分點。SP 回復未開放。";
 }
 const special={
  MI_RUSH_WINDMILL:"ATK +"+(4+3*r)+"，另加課程等級及 Job Lv ÷ 5。",
  MI_ECHOSONG:"DEF +"+6*r+"，另加課程等級及 Job Lv ÷ 4。",
  MT_D_MACHINE:"常駐。DEF +"+(200+50*r)+"、RES +"+(20*r)+"。",
  PF_DOUBLECASTING:"火箭術、冰箭術、雷擊術命中後有 "+(30+10*r)+"% 機率追加一次同等級攻擊，追擊不會再次觸發。",
  MT_OVERDRIVE_PROTOCAL:"每級 ABR 精熟 +50%，雙子加農砲期間改為 4 擊，無限戰火期間可暴擊。POW 係數暫定。",
  MT_SUMMON_ABR_DUAL_CANNON:"常駐。噴射飛拳、火神砲、加農砲各變為 2 擊，超載協定變為 4 擊。未開放獨立攻擊。",
  MT_SUMMON_ABR_INFINITY:"常駐。使超載協定可暴擊，未開放獨立攻擊。",
  MT_SUMMON_ABR_BATTLE_WARIOR:"常駐。揮斧重擊傷害加倍，未開放獨立攻擊。",
  NC_MADOLICENCE:"ATK +"+15*r+"。場內可切換魔導機甲並記憶。",
  NC_MAINFRAME:"搭乘魔導機甲時 DEF +"+(20+20*r)+"。",
  GN_TRAINING_SWORD:"被動。裝備單手劍或短劍時，熟練 ATK +"+10*r+"，命中 +"+3*r+"。",
  GN_CARTBOOST:"入場常駐。移動延遲 -"+Math.min(60,upperGeneticCartSpeed[r])+"%（與加速術取較高，最多減少 60%），熟練 ATK +"+10*r+"。視為已裝備手推車。",
  NC_TRAININGAXE:"斧頭 HIT +"+3*r+"，鈍器 HIT +"+2*r+"。",
  MT_TWOAXEDEF:"裝備雙手斧依敵人體型減少承受傷害。",
  EM_MAGIC_BOOK_M:"裝備書籍時，對火、水、風、地、毒屬性目標魔法傷害 +"+r+"%。",
  EM_SPELL_ENCHANTING:"S.MATK +"+4*r+"。",
  EM_ELEMENTAL_INTEGRATION:"普攻命中時有 25% 機會追加 3 段魔法。可在場內切換已學屬性，對應高階精靈每段另加 700%。",
  NW_P_F_I:"使用槍械時 P.ATK +"+(r+2)+"。",
  NW_INTENSIVE_AIM:"進場常駐 10 層。受瞄準加成的技能每次都以滿層計算，施放不消耗層數。",
  NC_SELFDESTRUCTION:"僅限手動。解除魔導機甲，造成當前 HP 加上（技能等級 + 1）×（主體改造等級 + 8）×（VIT + SP）的範圍傷害。後項於 Base 100 以上依等級調整，估算 SP "+survivorDamageSp.meister+"。",
  RL_RICHS_COIN:"立即補滿至 10 枚硬幣。",
  RL_C_MARKER:"單一目標迴避 -10，持續 30 秒，最多標記 3 個目標。強化天神憤怒。",
  RL_HAMMER_OF_GOD:"消耗全部硬幣。每枚增加 150 個百分點，主目標有血色烙印時每枚增加 400 個百分點，再依 Base 等級調整。",
  SO_SPELLFIST:"場內選擇已學的火箭術、冰箭術或雷擊術，無須另行攜帶箭術。武器普攻造成對應屬性的魔法傷害，可觸發二刀連擊及物理吸血，保留魔力迴響。倍率為箭術等級 × 100% + "+(50*r-50)+"%，對應高階精靈被動模式再加 400 個倍率百分點。",
  NW_GRENADE_FRAGMENT:"場內可選已學等級對應的榴彈屬性，依序為水、風、地、火、暗、聖，第 7 級可解除。",
  NW_AUTO_FIRING_LAUNCHER:"普攻獨立觸發已學榴彈。初階手榴彈 "+(5+r)+"%"+(r>=3?"、洞中急火 "+(2*r-3)+"%":"")+(r===5?"、落空手榴彈 3%":"")+"。",
  NW_HIDDEN_CARD:"P.ATK +"+3*r+"、遠距離物理傷害 +"+10*r+"%，強化狂野射擊和午夜殞落。",
  NW_TACTICAL_REPOSITIONING:"需專注瞄準。向目標方向移動最多 9 格，瞄準維持 10 層。",
  CD_PUNITIO:"可暴擊。每段另加鈍器與書籍精熟等級 × 35%，持鈍器為遠距。",
  BO_CREEPER:"入場常駐。狂暴藤蔓改為 5 擊，未開放召喚物獨立攻擊。",
  BO_BIONICS_M:"被動。狂暴藤蔓每擊基礎倍率增加 "+40*r+" 個百分點。",
  BO_WOODENWARRIOR:"入場常駐。手推車龍捲風每級基礎倍率由 200% 提高至 400%，手推車加農砲每次攻擊 2 擊。僅套用主人增益。",
  BO_WOODEN_FAIRY:"入場常駐。爆炸孢子每級基礎倍率由 200% 提高至 500%。僅套用主人增益。",
  BO_HELLTREE:"入場常駐。地獄樹粉使遠距離物理傷害 +20%，對無形與植物種族的物理傷害 +50%，各與同類裝備加成相加。僅套用主人增益。",
  IQ_FIRST_FAITH_POWER:"破天擊 3 擊，可暴擊。攜帶多章時採最高章。",
  IQ_JUDGE:"破天擊 4 擊，不暴擊。攜帶多章時採最高章。",
  IQ_THIRD_EXOR_FLAME:"破天擊 2 擊，不暴擊並吸血。攜帶多章時採最高章。",
  DK_SERVANT_W_SIGN:"近距離物理，可暴擊。每擊另計 POW × 5。命中後標記 "+upperDuration(s,r)+" 秒，供瞬幻與破滅使用。",
  DK_SERVANT_W_PHANTOM:"突進至目標，對目標周圍 7 × 7 格內的標記及各標記周圍 5 × 5 格造成傷害。重疊不重複計算。",
  DK_SERVANT_W_DEMOL:"僅攻擊自身周圍 13 × 13 格內已標記的敵人。",
  DK_SERVANT_W_CLEAVE:"需死侍武器。每擊另計 POW × 5（沿用現行係數，韓服未公布數值）。活力之源生效時改為基礎每擊 "+(150+1050*r)+"% × 4。",
  IG_SHIELD_SLAM:"防盾精熟每級 +300%。向目標突進，抗性聖盾生效時改為遠距物理傷害。",
  BO_RAMPANT_VINE:"仿生精熟每級 +40%。攜帶召喚爬行者時改為 5 擊。",
  SHC_VENOMIGNITION:"入場常駐。HIT +"+(50+20*r)+"，命中物理傷害 +"+(25+15*r)+"%。普攻與技能均不能暴擊。",
  ABC_PHANTOM_DAGGER:"每次有 "+15*r+"% 機率改為 4 擊。",
  AG_WRAITH_DASH:"念屬性。攻擊後朝目標移動最多 7 格。",
  IQ_BROKENHEAVEN:"首章 3 擊可暴擊，次章 4 擊，最終章 2 擊並吸血 "+3*r+"%（上限 50000）。需攜帶任一章。",
  WH_PRIMED_TRAP:"入場常駐。可使用地、暗、風、火四種強化陷阱。",
  TR_FUGUE_DES_FLECHES:"神秘交響曲下每擊 "+(200+350*r)+"%。學會舞台禮儀後依 CON 增傷。",
  SS_SHINKIROU_GUNSHU:"取代原有分身，在身邊一次召喚 3 個分身，持續 20 秒。",
  SS_NOBORU:"集滿 3 個分身後啟動。命中物傷與暴傷 +"+10*r+"%，近遠物傷 +"+30*r+"%。",
  SS_KAGEGEKIRYU:"詭影舞動每級 +120%。盈月時每擊基礎倍率 "+850*r+"%。",
  SKE_SEVENTH_KICK:"需天氣地神。衛星持續 10 秒，累積 7 次後下一擊強化為 "+7770*(r+1)+"%。",
  HN_HIGH_MAGNUM_BREAK:"自學策略每級 +15%。突破極限期間傷害 +100%。",HN_WIND_CUTTER_TURBO:"自學策略每級 +15%。突破極限期間傷害 +120%。"
 };
 if(s.key==="SOA_EXORCISM_OF_MALICIOUS_SOUL")return "消耗全部靈魂能量，每顆 MATK "+150*r+"%，詛咒目標 "+250*r+"%，另計引魂術研究 × 2、SPL 與 Base Lv。";
 if(s.key==="SOA_FIELD_OF_KIRIN")return "需北方或四方五行的保佑。自身周圍 9×9 格，MATK "+(850+1550*r)+"% × 3，四方五行時 "+(850+1950*r)+"% × 3。每段另加符咒研究等級 × 100%，依 Base Lv 與 SPL 增傷。預設無屬性，跟隨溫暖的風。不消耗渡靈符。";
 if(s.kro||special[s.key]){
  const p=upperAttack[s.key],a=survivorRenewalValue(s.area,r);
  const text=special[s.key]??(s.key==="WH_FRAGMENT_BOLT"?"":"需強化陷阱準備，高階陷阱每級 +50%。");
  if(!p)return text;
  return (s.magic?"MATK ":"ATK ")+(p[0]+p[1]*r)+"% × "+s.hits+(a?"，範圍 "+(2*a+1)+"×"+(2*a+1):"")+
   (p[2]?"，依 Base Lv 與 "+upperTrait(s.key,s)+" 增傷":"，依 Base Lv 增傷")+"。"+text;
 }
 if(s.key==="WL_RECOGNIZEDSPELL")return "入場常駐。武器 MATK 浮動取最大值，過度精煉隨機加成另計，與同效果裝備不重複。";
 if(s.key==="WL_MARSHOFABYSS")return "單體，AGI、DEX 各降低 "+6*r+"%，移動每格耗時增加 "+10*r+"%，持續 30 秒。首領與狀態免疫目標無效。";
 if(s.key==="GC_DARKCROW")return "近距離物理，每擊 "+(100*r)+"% × 3。命中後留下 20 秒傷口，後續近距離物理傷害對一般怪 ×"+((100+30*r)/100)+"、首領 ×"+((100+15*r)/100)+"。未實裝反射解除。";
 if(s.key==="SHC_FATAL_SHADOW_CROW")return "突進至目標身前，近距離物理 "+(1300*r)+"%，人形與龍族 "+(1450*r)+"%，另依 Base Lv、POW 增加。依已學致命爪痕等級留下 10 秒傷口。範圍 "+(2*s.area[r-1]+1)+" × "+(2*s.area[r-1]+1)+" 格。未實裝反射解除。";
 if(s.key==="GC_POISONSMOKE")return "需選配新毒。5 × 5 格內每 2 秒有 20% 機率施加新毒，持續 "+(8+2*r)+" 秒。";
 if(s.key==="GC_VENOMPRESSURE")return "近距離物理傷害 1000%，有 "+(70+5*r)+"% 機率施加所選新毒。";
 if(s.key==="RK_RUNEMASTERY")return "技能樹最多選四種已解鎖的盧恩石，整場生效。";
 if(s.key==="GC_RESEARCHNEWPOISON")return "依研究等級解鎖可選新毒。";
 if(s.key==="GC_CREATENEWPOISON")return "解鎖新毒選配，免耗材料。";
 if(s.key==="GC_POISONINGWEAPON")return "技能樹選一種新毒。近距離物傷 +10%，近戰命中有 "+(2+r*2)+"% 機率使一般魔物中毒。";
 const k=s.key,profile=upperAttack[k],parts=[];
 const cardinal={
  AB_ADORAMUS:"聖屬性魔法 "+(300+250*r)+"%，依 Base 等級調整，傷害分 10 段。命中時以 "+4*r+"% 加上 Job 等級每 2 級 1% 的機率使 AGI -"+(2+r)+"，持續 "+(10+5*r)+" 秒，並嘗試造成黑暗。首領與免疫目標不受異常影響。",
  PR_SLOWPOISON:"中毒期間暫停毒傷，不解除中毒。",
  HP_ASSUMPTIO:"DEF +"+50*r+"，治癒加成 +"+2*r+"%。",HP_BASILICA:"對暗、不死屬性物傷 +"+5*r+"%，聖屬性魔法傷害 +"+3*r+"%。",
  HP_MEDITATIO:"治癒量 +"+2*r+"%。本模式無 SP。",
  AB_ANCILLA:"預設不攜帶。勾選攜帶後，戒律贖罪者由聖屬性改為無屬性，其他技能的屬性不變。單人模式免製作與消耗道具。",
  AB_CLEMENTIA:"天使之賜福每學 1 級，STR、INT、DEX 各 +1，HIT +2。Job 每 10 級，STR、INT、DEX 再各 +1。無須另帶天使之賜福，同時攜帶不重複計算。",
  AB_CANTO:"AGI 增加已學加速術等級 + 2，攻速每級 +1%，移速固定 +25%。Job 每 10 級再增加 AGI 1。無須另帶加速術，同時攜帶不重複計算。",
  AB_CHEAL:"依習得的治癒術等級恢復自身 HP。",
  AB_EPICLESIS:"自身位置半徑 2 格，每 3 秒回復 "+(3+Math.floor((r-1)/2))+"% HP，最大 HP +"+5*r+"%。單人無復活對象。",
  AB_PRAEFATIO:"與霸邪之陣共用護盾，吸收最大 HP 的 "+(10+2*r)+"% + 2，最多 "+(6+r)+" 次。",
  AB_ORATIO:(40+5*r)+"% 機率使範圍內敵人受到聖屬性傷害 +"+2*r+"%，持續 30 秒。",
  AB_LAUDAAGNUS:"最大 HP +"+(2+2*r)+"%。施放時若有冰凍、石化或黑暗，改為嘗試解除。",
  AB_LAUDARAMUS:"暴擊傷害 +"+5*r+"%。施放時若有睡眠、暈眩或沉默，改為嘗試解除。",
  AB_RENOVATIO:"每 5 秒恢復最大 HP 的 "+(4+r)+"%。",
  AB_HIGHNESSHEAL:"高階治癒倍率 "+(170+30*r)+"%。",
  AB_CLEARANCE:(60+8*r)+"% 機率解除一般敵人的加速術與雙手劍攻擊速度增加。",
  AB_EXPIATIO:"無視 DEF、MDEF 各 "+5*r+"%。",
  AB_DUPLELIGHT:"近戰普攻物理與魔法各 "+(10+2*r)+"% 機率追擊。習得聖光打擊且持書或鈍器另有 20% 機率觸發。",
  AB_SILENTIUM:"範圍施放沉默之術，首領與免疫對象無效。",AB_SECRAMENT:"固定詠唱 -"+10*r+"%，同類取最高。",
  AB_OFFERTORIUM:"治癒加成 +"+30*r+"%。本模式無 SP。",AB_VITUPERATUM:"範圍施加天使之怒，下次攻擊傷害加倍。",
  CD_REPARATIO:"回復全部 HP。",CD_MEDIALE_VOTUM:"每 2 秒治癒自身，該次治癒加成 +"+2*r+"%。",
  CD_MACE_BOOK_M:"裝備書或鈍器時，對小、中、大型物理傷害分別 +"+upperSizes.CD_MACE_BOOK_M[r-1]?.join("%、+")+"%。",
  CD_ARGUTUS_VITA:"無視 MRES "+5*r+"%，合計上限 50%。",CD_ARGUTUS_TELUM:"無視 RES "+5*r+"%，合計上限 50%。",
  CD_PRESENS_ACIES:"C.RATE +"+2*r+"。",CD_FIDUS_ANIMUS:"聖屬性魔法傷害 +"+Math.floor(1.5*r)+"%。",
  CD_COMPETENTIA:"P.ATK、S.MATK 各 +"+10*r+"。",CD_DILECTIO_HEAL:"治癒倍率 "+(115+5*r)+"%。",
  CD_RELIGIO:"STA、WIS、SPL 各 +"+2*r+"。",CD_BENEDICTUM:"POW、CON、CRT 各 +"+2*r+"。",
  CD_ARBITRIUM:"聖屬性範圍魔法 2 段，每段 "+1200*r+"% + 靈魂忠誠 × 35 + SPL × 7，依 Base 等級調整。",
  CD_FRAMEN:"聖屬性魔法（1550 + 靈魂忠誠 × 5）× "+r+" + SPL × 3%，對惡魔與不死改為 1600、SPL × 5。依 Base 等級調整。",
  CD_DIVINUS_FLOS:"聖屬性魔法 "+4000*r+"% + SPL × 10 + 靈魂忠誠 × 70，依 Base 等級調整，總傷分 5 段。",
  CD_PETITIO:"持鈍器為遠距，書為近距。可暴擊。物理（1375 + 鈍器與書籍精熟 × 50）× "+r+" + POW × 5%，依 Base 等級調整。",
  CD_EFFLIGO:"物理 "+1800*r+"% + POW × 7 + 精熟 × 8，惡魔與不死改為 "+2000*r+"% + POW × 7 + 精熟 × 15。依 Base 等級調整，總傷分 7 段。",
  CD_PNEUMATICUS_PROCELLA:"每 3 秒一次，共 4 次。無屬性魔法 "+(150+2100*r)+"% + SPL × 10 + 靈魂忠誠 × 3，惡魔與不死改為 "+(200+2250*r)+"% + SPL × 10 + 靈魂忠誠 × 5。依 Base 等級調整。"
 };
 if(cardinal[k])return cardinal[k];
 if(k==="WM_GREAT_ECHO")return "遠距物理（"+(250+500*r)+" + 課程等級 × 50）% × 2 × Base 等級 ÷ 100。課程係數為推估，單人視為有搭檔。";
 if(k==="SS_SHIMIRU"||k==="SS_TOKEDASU")return (s.magic?"魔法":"物理")+"（"+700*r+" + CON × 5）% × Base 等級 ÷ 100，總傷分兩段。"+(s.magic?"後退三格":"移動至目標旁")+"並隱匿兩秒。";
 if(k==="KO_SETSUDAN")return "物理 "+r*100+"%，依 Base 等級調整。解除靈魂與追加傷害需有靈魂狀態的玩家目標。";
 if(k==="KO_KAIHOU")return "需選配忍符。消耗 10 張符造成對應屬性魔法 2000%，依 Base 等級調整，立即補滿。";
 if(k==="KO_DOHU_KOUKAI")return "四符擇一。入場與消耗後自動補滿 10 張，武器轉為地屬性。普攻時主手武器 ATK +150%（2.5 倍），只加成主手武器部分，副手與技能不套用此倍率。";
 if(upperBuff[k]&&Object.keys(upperBuff[k])[0]?.endsWith("Charm")&&k!=="SS_FOUR_CHARM")return upperEffectText(k,r)+"。四符擇一，入場與消耗後自動補滿 10 張，武器賦予對應屬性。";
 if(["SO_EL_CONTROL","RA_WUGMASTERY","WH_HAWK_M"].includes(k))return upperPrerequisites[k]+"。";
 if(k.startsWith("EM_SUMMON_ELEMENTAL_")){
  const bonus={ARDOR:"火箭術倍率 +400%",DILUVIO:"冰箭術倍率 +400%",PROCELLA:"雷擊術倍率 +400%",TERREMOTUS:"地震術倍率 +800%",SERPENS:"雲殺倍率 +1500%，自詠劇毒猛擊"}[k.slice(20)];
  return upperPrerequisites[k]+"。對應屬性魔法傷害 +10%。被動模式使超自然波轉屬、"+bonus+"，普攻有 7% 機率自詠。防禦模式改為同屬性抗性 +100%、弱點抗性 −30%。";
 }
 if(k.startsWith("SO_SUMMON_")){
  const info={AGNI:"ATK +"+60*r,AQUA:"MATK +"+40*r,VENTUS:"ASPD +5、固定詠唱 −1 秒",TERA:"最大 HP +"+5*r+"%"}[k.slice(10)];
  return upperPrerequisites[k]+"。被動模式 "+info+"，"+["","小型強化對應基礎法術","中型使超自然波轉屬並強化對應技能","大型普攻有 25% 機率自詠對應法術 Lv.5"][r]+"。";
 }
 if(fourNotes[k])return fourNotes[k](r);
 if(k.endsWith("_INSIGNIA"))return "場內分別選擇自身常駐與對敵紋章的屬性和等級。對敵 3×3 格持續 60 秒，已有相同紋章的目標不重放。相剋屬性傷害加深，每 5 秒依防禦屬性恢復或減少 1% HP。Lv.1 精靈實體加成未開放，Lv.2 武器賦予屬性，Lv.3 強化同屬魔法。";
 if(upperPrerequisites[k])return "僅作學習前置。"+upperPrerequisites[k]+"。";
 if(profile){
  const [fixed,step,scale]=profile;
  if(k==="IQ_THIRD_FLAME_BOMB")parts.push("每段物理（最大 HP ÷ 5 無條件捨去 + "+650*r+" + POW × 10）% × Base 等級 ÷ 100，可直接施放");
  else if(k==="SR_TIGERCANNON")parts.push("物理（最大 HP × "+(10+2*r)+"% + 最大 SP × "+(5+r)+"%）÷ 4，依 Base 等級調整。估算 SP "+survivorDamageSp.inquisitor);
  else if(k==="SR_WINDMILL")parts.push("物理（Base 等級 + DEX）%，依 Base 等級調整");
  else if(k==="SR_RIDEINLIGHTNING")parts.push("每段物理 "+40*r+"%，拳套改為 "+90*r+"%，依 Base 等級調整");
  else if(k==="GN_CART_TORNADO")parts.push("基礎 "+200*r+"%（神木戰士期間 "+400*r+"%）+ 手推車改良每級 50%，另依滿載重量與 STR 加成，STR 最高計 120");
  else if(k==="GN_CARTCANNON")parts.push("每擊（"+350*r+" + INT × 2）% × Base 等級 ÷ 100，按改良 Lv.5 計，神木戰士期間改為 2 擊");
  else if(k==="GN_CRAZYWEED")parts.push("目標周圍隨機 "+(3+Math.floor(r/2))+" 個落點，間隔 0.15 秒，每處物理 "+(700+100*r)+"% × Base 等級 ÷ 100，不消耗道具");
  else if(k==="GN_HELLS_PLANT")parts.push("跟隨自身 "+upperDuration(s,r)+" 秒，每 0.333 秒物理（"+100*r+" + INT × 5）% × Base 等級 ÷ 100，命中有 "+(20+10*r)+"% 機率暈眩、"+(5+5*r)+"% 機率出血，每次施放獨立攻擊，不消耗道具");
  else if(k==="GN_SPORE_EXPLOSION")parts.push("（"+(400+200*r)+" + INT）% × Base 等級 ÷ 100，神木妖精期間改為（"+(400+500*r)+" + INT）% × Base 等級 ÷ 100");
  else if(k==="WL_HELLINFERNO")parts.push("火屬性 "+400*r+"% 和暗屬性 "+600*r+"% 分別計算，依 Base 等級調整");
  else if(k==="AG_CRIMSON_ARROW")parts.push("火屬性 "+400*r+"% + SPL × 3，爆炸 "+750*r+"% + SPL × 5，依 Base 等級調整");
  else if(k==="SC_FATALMENACE")parts.push("短劍每擊 "+120*r+"% × 2 ＝ "+240*r+"%，其他武器 "+120*r+"% × 1。每擊另加 AGI × 2，深淵匕首期間改為每擊 "+150*r+"% + AGI × 3，再依 Base 等級調整");
  else if(k==="RK_WINDCUTTER")parts.push("雙手劍每擊 "+250*r+"% × 2，矛為遠距 "+400*r+"% × 1，其他武器 "+300*r+"% × 1，依 Base 等級調整");
  else if(k==="RK_DRAGONBREATH"||k==="RK_DRAGONBREATH_WATER")parts.push("依目前 HP、技能等級、Base 等級與龍駕馭計算，估算 SP "+survivorDamageSp.dragon);
  else if(k==="SC_FEINTBOMB")parts.push("依技能等級、DEX、Job 等級與 Base 等級計算");
  else if(k==="DK_DRAGONIC_BREATH")parts.push("遠距離物理，半無視防禦（後 DEF 改為直接扣除）。韓服基礎 "+(250+400*r)+"% + POW × 7。ROCalc V10 另加最大 HP × "+(625*r/1000)+"% 與最大 SP × "+(125*r/100)+"%，天龍光環期間改為 "+(875*r/1000)+"% 與 "+(175*r/100)+"%，再依 Base 等級調整。估算最大 SP "+survivorDamageSp.dragon);
  else if(k==="TR_ROSEBLOSSOM")parts.push("首擊 "+(200+2000*r)+"%，0.5 秒後範圍傷害 "+(550+3850*r)+"%。混聲烙印期間兩段各增加 "+200*r+" 個百分點。依 CON、舞台禮儀與 Base 等級調整");
  else if(k==="TR_SOUNDBLEND")parts.push("標記敵人 "+upperDuration(s,r)+" 秒，期間強化指定樂舞技能，每次施放各自在標記期滿時造成（"+120*r+" + SPL × 5）% 魔法傷害，依 Base 等級調整");
  else if(k==="KO_BAKURETSU")parts.push("依 DEX、投擲修練、Base 與 Job 等級計算");
  else if(k==="LG_RAGEBURST")parts.push("3000% + 已損失 HP × 1%，依 Base 等級調整");
  else parts.push((s.magic?"魔法":"物理")+"攻擊，基礎 "+(fixed+r*step)+"%"+(scale?" + "+upperTrait(k,s)+" × "+scale:"")+(upperFixedLevel.has(k)?"":"，依 Base 等級調整"));
  if(k==="TR_RHYTHMSHOOTING")parts.push("混聲烙印時基礎倍率改為 "+(850+1050*r)+"%。舞台禮儀每級另加 CON × 5 個百分點，烙印時改為 CON × 7");
  if(k==="TR_RHYTHMICAL_WAVE")parts.push("神秘交響曲時基礎倍率改為 "+(450+4650*r)+"%。舞台禮儀每級另加 SPL × 4 個百分點，神秘交響曲時改為 SPL × 7");
  if(["SU_BITE","SU_SCRATCH","SU_PICKYPECK","SU_SCAROFTAROU","SU_SV_STEMSPEAR"].includes(k))parts.push("Base Lv.30 起，每 3 級有 1% 機率追加一次攻擊");
  if(k==="SU_SCAROFTAROU")parts.push("對首領傷害加倍，創傷持續扣血尚未開放");
  if(k==="SU_PICKYPECK")parts.push("目標 HP 低於一半時傷害加倍");
  if(k==="SU_CN_METEOR")parts.push("每顆隨機落點，各影響 5×5 格");
  if(k==="SH_HOWLING_OF_CHUL_HO")parts.push("鐵虎交流時範圍半徑增加 1 格");
  if(k==="SU_SCRATCH"||k==="SU_SV_STEMSPEAR")parts.push("出血機率 "+(k==="SU_SCRATCH"?70+10*r:10)+"%");
  if(k==="SP_SHA")parts.push("移動速度減半 "+upperDuration(s,r)+" 秒");
  if(s.pulses)parts.push("每 "+s.tickMs/1000+" 秒一次，共 "+survivorRenewalValue(s.pulses,r)+" 次");
  if(k==="HN_MEGA_SONIC_BLOW")parts.push("近距離單體物理，自學策略每級另加 "+5*r+" 個百分點。目標 HP 低於 50% 時傷害加倍。基礎 "+(10+2*r)+"% 機率擊暈 "+s.duration2/1000+" 秒，機率與時間受目標抗性影響");
  if(k==="HN_SHIELD_CHAIN_RUSH")parts.push("自學策略每級另加 "+3*r+" 個百分點，再依 Base 等級調整");
  const grenadeBonus={NW_BASIC_GRENADE:50,NW_HASTY_FIRE_IN_THE_HOLE:20,NW_GRENADES_DROPPING:30,NW_MISSION_BOMBARD:100}[k];
  if(grenadeBonus)parts.push("榴彈精通每級另加 "+grenadeBonus+" 個百分點"+(k==="NW_MISSION_BOMBARD"?"（主炸彈）":""));
  if(k==="NW_MISSION_BOMBARD")parts.push("主炸彈 9 × 9 格，之後 10 秒每 0.25 秒轟炸 5 × 5 格。小型炸彈每次 "+(800+200*r)+"% + 榴彈精通 × 30 + CON × 5，再依 Base 等級調整");
  if(k==="HN_GROUND_GRAVITATION")parts.push("首擊後每 0.5 秒追擊一次，共 10 次，依自學魔法等級加成");
  if(k==="HN_METEOR_STORM_BUSTER")parts.push("共 "+(r===10?7:1+Math.floor(upperDuration(s,r)*2))+" 顆，分別計算落下與爆炸，依自學魔法等級加成");
  if(k==="HN_JACK_FROST_NOVA")parts.push("首擊後爆炸 "+Math.min(10,r+2)+" 次，依自學魔法等級加成");
  if(k==="WL_COMET")parts.push("繁殖可選，僅能主動施放，無法由自動魅影唸咒觸發。命中後魔法中毒 20 秒，屬性傷害 +50%");
  if(k==="WL_SOULEXPANSION"||k==="WL_DRAINLIFE")parts.push("等級調整前另加 INT");
  if(k==="WL_DRAINLIFE")parts.push((70+5*r)+"% 機率吸收實際扣血的 "+(5+5*r)+"%");
  if(k==="WL_CHAINLIGHTNING")parts.push("風屬性，首擊於等級調整後 +800%，每次跳躍減少 100 個百分點。每 0.65 秒於 7 × 7 格內跳躍，單一存活目標 4 擊，最多 "+(4+r)+" 擊");
  if(archFields[k])parts.push("地面持續 "+archFieldSeconds(s,r,0)+" 秒，依每次命中時的位置判定");
  if(k==="AG_ASTRAL_STRIKE")parts.push("不死型、龍族首擊（"+(700+2750*r)+" + SPL × 3）%，另有 12 次地面追擊，每次（"+(650*r)+" + SPL × 3）%，依 Base 等級調整");
  if(k==="WL_TETRAVORTEX")parts.push("直接施放，火、水、風、地依序各一擊，不消耗屬性球，未附加異常");
  if(k==="WL_FROSTMISTY")parts.push("命中後 10 秒內強化凍僵術");
  if(k==="WL_JACKFROST")parts.push("寒冰濃霧標記期間改為 "+(1200+600*r)+"%，依 Base 等級調整");
  if(k==="SR_TIGERCANNON")parts.push("另加 "+240*r+" + 目標等級 × 40");
  if(k==="SR_GATEOFHELL")parts.push("另加已損失 HP 與 Base 等級 × 10，另加估算 SP "+survivorDamageSp.inquisitor+" × "+(1+Math.floor(r/5)));
  if(k==="SR_GENTLETOUCH_QUIET")parts.push("另加 DEX，未開放沉默");
  if(k==="SR_SKYNETBLOW")parts.push("另加 AGI ÷ 6 無條件捨去");
  if(k==="SR_EARTHSHAKER")parts.push("等級調整後另加 STR × 2");
  if(k==="SR_FALLENEMPIRE")parts.push("Base 等級倍率除數為 150");
  if(k==="IQ_OLEUM_SANCTUM")parts.push("命中後 "+(2+r)+" 秒，目標承受遠距離物理傷害 +"+3*r+"%");
  if(k==="IQ_EXPOSION_BLASTER")parts.push("對沾有聖油的目標改為（"+(450+3550*r)+" + POW × 15）%，再依 Base 等級調整");
  if(k==="IQ_MASSIVE_F_BLASTER")parts.push("對惡魔與動物種族每段改為（"+2650*r+" + POW × 30）%，再依 Base 等級調整。強化烈焰爆彈 "+upperDuration(s,r)+" 秒");
  if(k==="IQ_BLAZING_FLAME_BLAST")parts.push("焰魔散彈期間改為（"+(3500+4200*r)+" + POW × 8）%，再依 Base 等級調整");
  if(/^IQ_(FIRST|SECOND|THIRD)_/.test(k))parts.push("無須接技，未套用烙印的額外效果");
  if(k.startsWith("SR_")||k.startsWith("IQ_"))parts.push("滿氣彈計算，不消耗氣彈");
  if(["IQ_THIRD_FLAME_BOMB","SR_GATEOFHELL","SR_TIGERCANNON","RK_DRAGONBREATH","RK_DRAGONBREATH_WATER","LG_RAGEBURST","DK_DRAGONIC_BREATH"].includes(k))
   parts.push("傷害計算排除本局升級與寶箱增加的 HP");
  const hits=survivorRenewalValue(s.hits,r,1);
  if(k==="BO_EXPLOSIVE_POWDER")parts.push("研究報告期間改為 5 段，每段（"+(500+750*r)+" + POW × 10）% × Base 等級 ÷ 100");
  if(k==="BO_MAYHEMIC_THORNS")parts.push("研究報告期間改為 4 段，每段（"+(400+340*r)+" + POW × 10）% × Base 等級 ÷ 100");
  if(k==="BO_DUST_EXPLOSION")parts.push("研究報告期間每段（"+(550+830*r)+" + POW）% × Base 等級 ÷ 100");
  if(k.startsWith("BO_ACIDIFIED_ZONE_"))parts.push("研究報告期間每段（"+600*r+" + POW × 9）% × Base 等級 ÷ 100，對無形與植物改為 POW × 13.5");
  if(k==="GN_CARTCANNON")parts.push("未開放砲彈屬性與改良命中修正");
  if(k==="GN_SPORE_EXPLOSION")parts.push("未開放孢子附加狀態");
  if(k.startsWith("BO_ACIDIFIED_ZONE_"))parts.push("僅計直接攻擊，未開放地面殘留效果");
  if(k==="BO_MYSTERY_POWDER")parts.push("未開放粉末附加狀態");
  if(archRandomField(k))parts.push("未啟用巔峰時 "+hits+" 段。啟用巔峰後依落點判定，基礎每 0.3 秒一輪，共 "+archDropRounds(s,r)+" 輪，每個落點基礎範圍 7×7 格");
  else if(k!=="SHC_IMPACT_CRATER"&&Math.abs(hits)>1)parts.push(hits>0?hits+" 段獨立計傷，每段套用上述倍率":"總傷分 "+(-hits)+" 段顯示");
  if(s.area)parts.push("範圍 "+survivorRenewalValue(s.area,r)+" m");
 }else{
  parts.push(upperEffectText(k,r));
  const entryBuff=upperBuff[k]&&!["SU_STOOP","KO_ZANZOU","KO_YAMIKUMO","KG_KAGEMUSYA","LG_KINGS_GRACE","LG_EXEEDBREAK","SR_GENTLETOUCH_CURE","SR_CRESCENTELBOW","SR_LIGHTNINGWALK"].includes(k)&&s.expanded;
  if(!entryBuff&&!["KO_HAPPOKUNAI","CG_TAROTCARD","KO_MUCHANAGE","SS_AKUMUKESU","KO_ZENKAI"].includes(k)&&s.kind!=="upperPassive"&&k!=="SR_GENTLETOUCH_CURE"&&!upperControl[k]?.element)parts.push("持續 "+upperDuration(s,r)+" 秒");
 }
 if(k==="KO_HUUMARANKA")parts.push("另加 STR 與投擲風魔飛鏢每級 100%");
 if(k==="MT_RUSH_QUAKE")parts.push("施放後自身近、遠物傷 +"+5*r+"%，命中目標 30 秒內受到物理傷害 +50%");
 if(k==="SR_EARTHSHAKER")parts.push("命中後 5 秒內，爆氣散彈倍率提高至每級 550%");
 if(k==="WM_METALICSOUND")parts.push("課程每級另加 60%");
 if(k==="SHC_SAVAGE_IMPACT")parts.push("固定 3 擊，偽裝強化未開放");
 if(k==="SHC_ETERNAL_SLASH")parts.push("可直接施放，首次 1 擊，3 秒內連用每次增加 1 擊，最多 5 擊，每擊獨立計傷");
 if(k==="ABC_FRENZY_SHOT")parts.push("每次施放有 "+5*r+"% 機率追加第 3 擊");
 if(k==="ABC_CHASING_BREAK"||k==="ABC_CHASING_SHOT")parts.push("追擊中改為 "+(k==="ABC_CHASING_BREAK"?7:3)+" 次");
 if(k==="RA_WUGBITE"&&r===5)parts.push("滿級額外 +100%");
 if(k==="RA_WUGSTRIKE")parts.push("開啟此招後，普攻命中依 LUK 自動觸發，同時開啟獵鷹追擊時機率降為三分之一");
 if(k==="WH_HAWKRUSH")parts.push("開啟此招後，弓普攻命中依 CON 自動觸發，熱愛自然提高觸發率");
 if(k==="SO_PSYCHIC_WAVE")parts.push("中型或高階精靈被動模式轉為對應屬性，中型每擊另加 20 個倍率百分點");
 if(["NC_BOOSTKNUCKLE","NC_VULCANARM","NC_ARMSCANNON"].includes(k))parts.push("ABR 雙子加農砲期間改為 2 擊");
 if(k==="RA_CLUSTERBOMB"||k==="RA_FIRINGTRAP"||k==="RA_ICEBOUNDTRAP")parts.push("另加 DEX、INT、Base 等級及陷阱研究計算的傷害");
 if(k==="WH_ADVANCED_TRAP")parts.push("風鷹陷阱持續時間增加 "+r+" 秒");
 if(windhawkFields.has(k))parts.push("每 0.5 秒攻擊範圍內敵人，基礎持續 "+upperDuration(s,r)+" 秒");
 else if(upperTrapKeys.has(k))parts.push("設置於目標腳下，敵人靠近時觸發，可用雷管引爆");
 if(k==="RA_DETONATOR")parts.push("立即引爆範圍內的遊俠與風鷹攻擊陷阱");
 if(k==="ABC_FROM_THE_ABYSS")parts.push("自詠與追擊沿用普攻的傷害、範圍強化，觸發頻率隨普攻速度提升");
 if(k==="SC_AUTOSHADOWSPELL")parts.push("限抄襲、繁殖可選的一、二轉指定法術。自詠沿用普攻的傷害與範圍強化，主動施放使用法術本身的強化");
 if(k==="SC_AUTOSHADOWSPELL")parts.push("普攻命中 "+(r===10?15:30-2*r)+"% 機率施放選定複製法術，上限 Lv."+Math.floor((r+5)/2)+" 且不超過複製等級");
 if(k==="SC_REPRODUCE")parts.push("可另選一項允許繁殖的技能，不含轉生、四轉及魔物專用技能。記憶等級取繁殖與原技能等級上限的較低者，最高 Lv.10，仍需符合裝備限制");
 if(k==="ABC_HIT_AND_SLIDING")parts.push("後退 "+r+" 格，持弓改為遠距離，基礎 "+3500*r+"% + POW × 3");
 if(k==="WH_HAWKBOOMERANG")parts.push("對動物及魚貝額外 +50%");
 if(k==="SKE_MIDNIGHT_KICK")parts.push("天氣地神期間套用午夜倍率");
 if(k==="WH_CRESCIVE_BOLT")parts.push("連用每層 +20%，最多 3 層，持續 3 秒");
 if(attackStanceSkills.has(k))parts.push("需攻擊架式");
 if(k==="IG_GUARDIAN_SHIELD")parts.push("需防禦架式");
 if(skyStanceSkills.has(k))parts.push("需天氣地神");
 if(chapterSkills[k])parts.push("需"+chapterSkills[k].map(key=>survivorUpperData[key].name).join("或")+"，免前招");
 if(k==="SR_TIGERCANNON"||k==="SR_GATEOFHELL")parts.push("點穴-活期間倍率提高 30%");
 if(k==="SR_KNUCKLEARROW"||k==="SR_RAMPAGEBLASTER")parts.push("點穴-反期間倍率提高 30%");
 if(k==="SR_TIGERCANNON"||k==="SR_RAMPAGEBLASTER")parts.push(k==="SR_TIGERCANNON"?"需爆氣":"需爆氣或焰魔散彈效果");
 if(upperDashKeys.has(k))parts.push(k==="SS_SHIMIRU"?"移至目標對面，無法抵達時不能施放":"突進至目標身前");
 if(k==="SHC_SHADOW_STAB")parts.push("無視目標物理防禦力");
 if(k==="SHC_CROSS_SLASH"||k==="SHC_IMPACT_CRATER")parts.push("施放後獲得 10 秒武器抵禦反擊狀態，接技仍可直接施放");
 if(k==="SHC_DANCING_KNIFE")parts.push("短劍限定，入場常駐，每 0.3 秒攻擊自身周圍 5 × 5 格，換下短劍即解除");
 if(k==="GC_DARKILLUSION")parts.push("有 "+4*r+"% 機率同時發動同級十字斬");
 if(k==="SHC_IMPACT_CRATER")parts.push("可直接攻擊 1 次，迴旋刀刃累積時依次數攻擊，最多 10 次");
 if(k==="ABC_CHAIN_REACTION_SHOT")parts.push("第二擊 950 + 2650 × 技能等級 + 15 × CON，依 Base 等級調整");
 if(k==="IG_CROSS_RAIN"||k==="IG_IMPERIAL_PRESSURE")parts.push("矛與劍精熟增加倍率");
 if(k==="IG_SHIELD_SHOOTING")parts.push("盾牌精熟、盾重及精煉增加倍率");
 if(k==="WH_WILD_WALK")parts.push("熱愛自然與鋼製喙增加倍率");
 if(k==="SKE_RISING_SUN")parts.push("每次施放依序進入日出、正午、日落，持續 "+upperDuration(s,r)+" 秒");
 if(k==="SKE_ALL_IN_THE_SKY")parts.push("對人形及惡魔攻擊 3 次");
 if(k==="ABC_ABYSS_FLAME")parts.push("主目標 5 次，周圍目標另計 3 次");
 if(k==="ABC_ABYSS_SQUARE")parts.push("無屬性，持續 3 秒，每 0.3 秒攻擊 1 次。自身在法陣內時每次攻擊 2 段，最多 20 段");
 if(k==="ABC_FROM_THE_ABYSS")parts.push("普攻命中有 25% 機率消耗 1 顆深淵球，造成 5 次無屬性範圍魔法傷害。起始與上限 5 顆，每 "+(3-.5*r)+" 秒補 1 顆。另有 20% 機率自詠已學等級的深淵墳場，不消耗球。兩項依 rAthena 獨立判定，20% 尚未經官方證實");
 if(k==="DK_SERVANTWEAPON")parts.push("普攻觸發 "+s.hits+" 次追擊");
 if(s.shield)parts.push("需盾牌");
 if(s.weapons)parts.push(s.weapons.map(w=>({"채찍":"鞭子","수리검":"風魔飛鏢","검":"單手劍","단검":"短劍","활":"弓","양손검":"雙手劍","창":"矛","양손창":"雙手矛","카타르":"拳刃","양손도끼":"雙手斧"})[w]).join("／"));
 return parts.join(" · ");
}
// Field lifetime and footprint come from Renewal Unit/Duration1. Keep the
// TW calculator's per-target count except where individual drops are resolved.
const archFields={
 AG_RAIN_OF_CRYSTAL:"str_ag_rain_of_crystal_0",AG_MYSTERY_ILLUSION:"str_ag_mystery_illusion_0",
 AG_TORNADO_STORM:"str_ag_tornado_storm_0",AG_STRANTUM_TREMOR:"str_ag_strantum_tremor_0",
 AG_FLORAL_FLARE_ROAD:"str_firewall1",AG_ASTRAL_STRIKE:"str_ag_astral_strike_0",
 AG_VIOLENT_QUAKE:"str_ag_violent_quake_0",AG_ALL_BLOOM:"str_ag_all_bloom_0"
};
// Renewal 1c330583, skills/mage. Climax adds skill-damage points after
// MDEF, alongside gear. Crystal Impact and its aftershock have separate rates.
function archClimaxSkillBonus(k,level,index){
 switch(k){
  case "AG_DESTRUCTIVE_HURRICANE":return level===3?150:level===5?-20:0;
  case "AG_CRYSTAL_IMPACT":return level===4?(index?150:-50):level===3&&!index?50:0;
  case "AG_VIOLENT_QUAKE":return level===1?-50:level===3?200:0;
  case "AG_ALL_BLOOM":return level===3?300:0;
  default:return 0;
 }
}
function archRandomField(k){return k==="AG_ALL_BLOOM"||k==="AG_VIOLENT_QUAKE"}
function archDropRounds(s,r){return survivorRenewalValue(s.duration,r)/300}
function archDoubleDrop(k,level){return k==="AG_ALL_BLOOM"&&level===2||k==="AG_VIOLENT_QUAKE"&&level===1}
function archClimaxArea(k,level){
 if(level!==5)return;
 if(k==="AG_DESTRUCTIVE_HURRICANE")return 9;
 if(k==="AG_CRYSTAL_IMPACT")return 7;
 if(k==="AG_VIOLENT_QUAKE")return 3;
}
function archKnockBack(g,e,hit){
 if(e.removed||e.coffeeDummy||e.stopped?.(g.time)||survivorOriginalMonster(e)?.Class==="Boss")return;
 const dx=e.x-hit.fromX,dy=e.y-hit.fromY,length=Math.hypot(dx,dy);
 if(!length)return;
 const x=e.x+64*dx/length,y=e.y+64*dy/length;
 if(!g.walk?.resolveSwept&&g.walk?.lineClear&&!g.walk.lineClear(e.x,e.y,x,y))return;
 const [nx,ny]=g.walk?.resolveSwept?.(e.x,e.y,x,y)??[x,y];
 if(!g.spawnable||g.spawnable(nx,ny)){e.x=nx;e.y=ny}
}
function archFieldSeconds(s,r,climax){
 if(!archFields[s.key])return 0;
 if(climax===4&&archRandomField(s.key))return 3;
 return survivorRenewalValue(s.duration,r)/1000*(s.key==="AG_ALL_BLOOM"&&climax===1?.5:1);
}
// Cache playable frames once per STR. For example, Abyss Square has no
// layers until frame 33. Never loop through that empty lead-in or tail.
// Resolve only companion layers from the same skill. Multiple client versions
// may share a filename, so prefer the sibling folder of the selected STR.
const survivorBottomCache=new WeakMap();
function survivorBottomArt(id){
 if(id?.startsWith("str_drfx_")&&re.strs?.has(id+"_bottom"))return id+"_bottom";
 const jobs=re.manifest?.advancedJobs;
 if(!jobs||!id)return;
 let pairs=survivorBottomCache.get(jobs);
 if(!pairs){
  pairs=new Map();
  for(const job of Object.values(jobs))for(const {effects=[]} of Object.values(job.skills)){
   const bottoms=effects.filter(f=>f.source.endsWith("_bottom.str"));
   if(!bottoms.length)continue;
   for(const fx of effects){
    const name=fx.source.split("/").pop().slice(0,-4);
    const matches=bottoms.filter(f=>f.source.endsWith("/"+name+"_bottom.str"));
    const path=fx.source.replace(/[^/]+\/[^/]+$/,name+"_bottom/"+name+"_bottom.str");
    const bottom=matches.length===1?matches[0]:matches.find(f=>f.source===path);
    if(bottom)pairs.set(fx.id,bottom.id);
   }
  }
  survivorBottomCache.set(jobs,pairs);
 }
 return pairs.get(id);
}
function survivorPlaceBottom(main,bottom){
 if(!bottom)return;
 bottom.upright=false;
 const parent=main.view.parent;
 if(parent&&bottom.view.parent===parent)parent.setChildIndex(bottom.view,parent.getChildIndex(main.view));
}
function survivorUpperImpact(g,target,id,ground){
 const count=g.fx?.length;
 coffeePlayImpact(g,target,id);
 // Reserve the main animation first, including on low quality and at the FX cap.
 if(count===undefined||g.fx.length!==count+1||!g.fxRoom(true))return;
 const layer=ground??survivorBottomArt(id);
 if(!layer||!re.strs?.get(layer)?.data.ready)return;
 const bottom=xt(layer,target.x,target.y,1);
 if(!bottom)return;
 const main=g.fx[count];
 g.addFx(bottom);
 survivorPlaceBottom(main,bottom);
}
// Direction and counter variants are authored STRs from the same skill row.
const survivorVariantPatterns={
 DK_STORMSLASH:/^dragon_knight\/.*\/stormslash_([1-5])\.str$/,
 DK_DRAGONIC_AURA:/_ora_(buff)\.str$/,
 DK_SERVANT_W_SIGN:/_sign_(down)\.str$/,
 DK_SERVANTWEAPON:/^dragon_knight\/.*\/servantweapon_(hit)\.str$/,
 IG_GRAND_JUDGEMENT:/\/grand_judgement_(buff)\.str$/,
 IG_HOLY_SHIELD:/\/holy_shield_(loop)\.str$/,
 WH_CALAMITYGALE:/calumitygale_(loop)\.str$/,
 AG_FROZEN_SLASH:/_ice_(0[1-8])\.str$/,
 AG_DESTRUCTIVE_HURRICANE:/^destructive_hurricane\/destructive_hurricane_climax\/destructive_hurricane_(climax)\.str$/,
 SKE_TWINKLING_GALAXY:/_galaxy_(bottom)\.str$/,
 ABC_FROM_THE_ABYSS:/_shadowball_(create|die)\.str$/,
 ABC_CHAIN_REACTION_SHOT:/_(hitsub)\.str$/,
 ABC_CHASING_SHOT:/_(hitsub|single)\.str$/,
 ABC_ABYSS_STRIKE:/_(ground)\.str$/,
 ABC_ABYSS_SQUARE:/_(hit)\.str$/,
 IG_RADIANT_SPEAR:/_(rightdown|leftdown)\.str$/,
 AB_JUDEX:/_(cast_loop)\.str$/,
 SHC_DANCING_KNIFE:/_skill_(begin|loop|bottom_begin|bottom_loop)\.str$/,
 RK_WINDCUTTER:/_bottom_(01|05)clock\.str$/,
 LG_BANISHINGPOINT:/_banishingpoint_(01|05|07|11)\.str$/,
 WL_COMET:/_(cast_magicrune|sub_explosion)\.str$/,
 WL_HELLINFERNO:/_(cast_bottom|sub)\.str$/,
 WL_CHAINLIGHTNING:/_(lockon)\.str$/,
 GC_CROSSRIPPERSLASHER:/_clock_(\d\d)\.str$/,
 RA_AIMEDBOLT:/_(?:(\d\d)clock|(target_loop|end|cast_bottom))\.str$/,
 SC_TRIANGLESHOT:/_(arrow)\.str$/,WH_GALESTORM:/_(arrow)\.str$/,
 GC_ROLLINGCUTTER:/_count_(\d\d)\.str$/,SHC_ETERNAL_SLASH:/_count_(\d\d)\.str$/,
 LG_CANNONSPEAR:/_(?:(\d\d)_clock|(bottom))\.str$/,LG_OVERBRAND:/_(\d\d)_clock\.str$/,
 RK_DRAGONBREATH:/_(\d\d)_clock\.str$/,RK_DRAGONBREATH_WATER:/_(\d\d)_clock\.str$/,
 GN_CARTCANNON:/_(fire|explosion)\.str$/
};
const survivorVariants=new WeakMap();
function survivorVariantArt(key){
 const pattern=survivorVariantPatterns[key];
 if(!pattern)return;
 const row=survivorUpperData[key];
 const effects=re.manifest?.advancedJobs?.[row.owner]?.skills[key.toLowerCase()]?.effects;
 if(!effects)return;
 if(!survivorVariants.has(effects)){
  const byName={};
  for(const f of effects){
   const match=f.source.match(pattern),suffix=match?.[1]??match?.[2];
   if(suffix)byName[suffix==="00"?12:Number(suffix)||suffix]=f.id;
  }
  survivorVariants.set(effects,byName);
 }
 return survivorVariants.get(effects);
}
// A loop follows one particular buff entry. Replacing the entry must
// release the old effect even when the new buff has the same skill ID.
function survivorBuffLoop(g,s,main,loop){
 const entry=g.survivorRenewalBuffs?.get(s.id);
 const data=main&&re.strs.get(main)?.data;
 if(!entry||!loop||!data?.ready||!g.fxRoom?.(true))return;
 const active=()=>!g.player.dead&&entry.until>g.time&&g.survivorRenewalBuffs?.get(s.id)===entry;
 const start=()=>{
  if(active()&&g.fxRoom(true))survivorFieldLoop(g,g.player,loop,entry.until-g.time,active,true);
 };
 if(data.maxKey>0)g.schedule(data.maxKey/data.fps,start);
}
function survivorOptionalImpact(g,point,id){
 if(id&&g.fxLayer&&g.fxRoom?.(true)&&re.strs.get(id)?.data.ready)survivorUpperImpact(g,point,id);
}
function survivorRadiantArt(g,target){
 const p=g.player,a=g.world3d?.project?.(p.x,p.y),b=g.world3d?.project?.(target.x,target.y);
 const dx=b?.x-a?.x||target.x-p.x;
 const art=survivorVariantArt("IG_RADIANT_SPEAR");
 return dx<0?art?.leftdown:art?.rightdown;
}
function survivorClockArt(g,key,from,to){
 if(!from||!to)return;
 const variants=survivorVariantArt(key);
 if(!variants)return;
 const a=g.world3d?.project?.(from.x,from.y),b=g.world3d?.project?.(to.x,to.y);
 const dx=b?.x-a?.x,dy=b?.y-a?.y;
 // No projected displacement (e.g. headless simulation): use map axes.
 const angle=dx||dy?Math.atan2(dy,dx):Math.atan2(to.y-from.y,to.x-from.x);
 if(!dx&&!dy&&to.x===from.x&&to.y===from.y)return;
 // These sets contain only diagonals. The two wind rings each cover
 // an axis through the caster, so opposite directions share a ring.
 if(key==="RK_WINDCUTTER"||key==="LG_BANISHINGPOINT"){
  const east=Math.cos(angle)>=0,north=angle<0;
  if(key==="RK_WINDCUTTER")return variants[east===north?1:5];
  return variants[east?(north?1:5):(north?11:7)];
 }
 const hour=[3,5,6,7,9,11,12,1][(Math.round(angle*4/Math.PI)+8)%8];
 return variants[hour];
}
// Both arrow STRs are drawn pointing right. Follow the same flight clock as
// ordinary arrows, sampling the STR across the flight even at close range.
function survivorDirectedArrow(g,target,id){
 const p=g.player;
 if(!target||!id||!re.strs?.get(id)?.data.ready)return;
 const x=p.x,y=p.y,dx=target.x-x,dy=target.y-y,dist=Math.hypot(dx,dy);
 if(!dist)return;
 const fx=xt(id,x,y,1);
 if(!fx)return;
 const start=g.world3d?.project?.(x,y),end=g.world3d?.project?.(target.x,target.y);
 const sx=end?.x-start?.x,sy=end?.y-start?.y;
 fx.view.rotation=sx||sy?Math.atan2(sy,sx):Math.atan2(dy,dx);
 fx.anchor={x,y};
 fx.lift=40;
 const pose=fx.update.bind(fx);
 let elapsed=0;
 fx.update=ms=>{
  elapsed+=ms;
  const t=Math.min(1,elapsed*survivorArrowSpeed/dist);
  fx.anchor.x=x+t*dx;fx.anchor.y=y+t*dy;
  fx.t=t*fx.end*1000/fx.data.fps;
  pose(0);
  return t>=1;
 };
 g.addFx(fx);
}
function survivorStackCue(g,key,stack,value){
 if(!g.fxLayer||!g.fxRoom?.(true))return;
 const id=survivorVariantArt(key)?.[value];
 if(!id||!re.strs?.get(id)?.data.ready)return;
 const state=g.upperStacks[stack],p=g.player,fx=xt(id,p.x,p.y,1);
 if(!fx)return;
 const update=fx.update.bind(fx);
 fx.anchor=p;
 fx.update=ms=>g.upperStacks[stack]!==state||g.time>=state.until||p.dead||update(ms);
 g.addFx(fx);
}
// Only verified attack rows. Entry buffs have no cast phase.
const survivorCastSkills=new Set([
 "AG_DESTRUCTIVE_HURRICANE","IG_CROSS_RAIN","IG_GRAND_JUDGEMENT","IG_JUDGEMENT_CROSS",
 "IG_OVERSLASH","LG_OVERBRAND","WH_CRESCIVE_BOLT",
 "ABC_ABYSS_FLAME","ABC_ABYSS_STRIKE","ABC_CHAIN_REACTION_SHOT","ABC_CHASING_SHOT",
 "AB_JUDEX","AG_ALL_BLOOM","AG_ASTRAL_STRIKE","AG_CRIMSON_ARROW",
 "AG_DEADLY_PROJECTION","AG_FROZEN_SLASH","AG_MYSTERY_ILLUSION","AG_RAIN_OF_CRYSTAL",
 "AG_ROCK_DOWN","BO_ACIDIFIED_ZONE_FIRE","BO_ACIDIFIED_ZONE_GROUND","BO_ACIDIFIED_ZONE_WATER",
 "BO_ACIDIFIED_ZONE_WIND","CD_ARBITRIUM","CD_DIVINUS_FLOS","CD_PNEUMATICUS_PROCELLA",
 "DK_DRAGONIC_PIERCE","GN_CARTCANNON","IG_IMPERIAL_PRESSURE","IG_RADIANT_SPEAR",
 "IG_SHIELD_SHOOTING","IQ_BLAZING_FLAME_BLAST","LG_RAYOFGENESIS","RK_IGNITIONBREAK",
 "SKE_SKY_MOON","SR_GATEOFHELL","SR_HOWLINGOFLION","WH_DEEPBLINDTRAP",
 "WH_FLAMETRAP","WH_GALESTORM","WH_HAWKBOOMERANG","WH_SOLIDTRAP",
 "WH_SWIFTTRAP","WH_WILD_WALK","WL_CHAINLIGHTNING","WL_COMET",
 "WL_JACKFROST","WL_SOULEXPANSION"
]);
function survivorCastArt(s){
 if(s?.upper&&s.key==="WL_HELLINFERNO")return survivorVariantArt(s.key)?.cast_bottom;
 if(!s?.upper||!survivorCastSkills.has(s.key))return;
 const effects=re.manifest?.advancedJobs?.[s.owner]?.skills[s.key.toLowerCase()]?.effects??[];
 const casts=effects.filter(f=>/_cast(ing)?[.]str$/.test(f.source));
 if(casts.length===1)return casts[0].id;
 // Some jobs ship multiple versions. Use only the cast beside the active main STR.
 if(casts.length>1){
  const main=effects.find(f=>f.id===survivorUpperArt(s));
  const folder=f=>f.source.split("/").slice(0,-2).join("/");
  const siblings=main&&casts.filter(f=>folder(f)===folder(main));
  if(siblings?.length===1)return siblings[0].id;
 }
}
function survivorStartCastArt(g,w){
 const cast=w.casting;
 if(!(cast?.left>0)||cast.st.done||!g.fxRoom?.(true))return false;
 const skill=survivorRenewal[w.id];
 const aimed=skill?.key==="RA_AIMEDBOLT"&&survivorVariantArt(skill.key);
 const art=aimed?.target_loop??survivorCastArt(skill);
 if(!art)return false;
 const loop=skill.key==="AB_JUDEX"&&survivorVariantArt(skill.key)?.cast_loop;
 const opening=loop&&re.strs?.get(art)?.data,repeat=loop&&re.strs?.get(loop)?.data;
 let split=opening?.ready&&repeat?.ready&&cast.total>opening.maxKey/opening.fps?opening.maxKey/opening.fps:0;
 const layer=(id,lock=false,tail=false)=>{
  if(!id||!g.fxRoom(true)||!re.strs?.get(id)?.data.ready)return;
  const fx=xt(id,g.player.x,g.player.y,1);
  if(!fx)return;
  const frames=survivorVisibleFrames(fx.data,fx.end);
  if(!frames.length)return;
  fx.anchor=g.player;
  const pose=fx.update.bind(fx);
  // Cast progress already accounts for haste, pause and simulation speed.
  // Sample the visible sequence once, even for a shortened cast.
  fx.update=()=>{
   if(w.casting!==cast||cast.st.done||cast.left<=0||g.player.dead)return true;
   if(lock){
    const e=cast.st.aim?.e;
    fx.anchor=e??g.player;
    fx.view.alpha=e&&!e.dead&&!e.removed?1:0;
   }
   const elapsed=cast.st.progress*cast.total;
   if(split)fx.view.visible=tail?elapsed>=split:elapsed<split;
   const index=tail?Math.floor(Math.max(0,elapsed-split)*fx.data.fps)%frames.length:
    split?Math.min(frames.length-1,Math.floor(elapsed/split*frames.length)):
    lock?Math.floor(elapsed*fx.data.fps)%frames.length:
    Math.min(frames.length-1,Math.floor(cast.st.progress*frames.length));
   fx.t=(frames[index]+.001)*1000/fx.data.fps;
   return pose(0);
  };
  fx.update();
  g.addFx(fx);
  return fx;
 };
 const main=layer(art,!!aimed);
 if(!main)return false;
 survivorPlaceBottom(main,layer(aimed?.cast_bottom??survivorBottomArt(art)));
 if(split){
  const next=layer(loop,false,true);
  if(next)survivorPlaceBottom(next,layer(survivorBottomArt(loop),false,true));
  else split=0;
 }
 if(skill.key==="WL_HELLINFERNO")main.upright=false;
 if(skill.key==="WL_COMET")layer(survivorVariantArt(skill.key)?.cast_magicrune);
 if(skill.key==="WL_CHAINLIGHTNING")layer(survivorVariantArt(skill.key)?.lockon,true);
 return true;
}
const survivorFieldFrames=new WeakMap();
function survivorVisibleFrames(data,lastFrame){
 if(survivorFieldFrames.has(data))return survivorFieldFrames.get(data);
 const visible=new Set();
 for(const {keys,tex} of data.layers){
  if(!tex.length)continue;
  for(let i=0;i<keys.length;i++){
   const base=keys[i];
   if(base.t!==0)continue;
   const step=keys[i+1]?.t===1&&keys[i+1].f===base.f?keys[i+1]:null;
   const end=step?keys[i+2]?.f??base.f+1:base.f+1;
   for(let f=base.f;f<end;f++){
    if(base.c[3]+(step?.c[3]??0)*(f-base.f)>3)visible.add(f);
   }
  }
 }
 // Sampling past the final key resets the native STR to frame zero.
 const frames=[...visible].filter(f=>f<lastFrame).sort((a,b)=>a-b);
 survivorFieldFrames.set(data,frames);
 return frames;
}
// Visual lifetime only. Do not change hit timing, targets or damage.
function survivorFieldLoop(g,point,fx,seconds,active,follow=false,scale=1){
 if(!(seconds>0)||!g.fxRoom?.()||!re.strs?.get(fx)?.data.ready)return;
 const effect=xt(fx,point.x,point.y,scale,0,seconds*1000);
 if(!effect)return;
 const start=g.time,end=start+seconds,update=effect.update.bind(effect);
 if(follow)effect.anchor=point;
 const data=effect.data,frames=data?.layers&&survivorVisibleFrames(data,effect.end);
 let lastFrame=-1;
 effect.update=ms=>{
  if(g.time>=end||(active&&!active()))return true;
  if(!frames?.length)return update(ms);
  // Use simulated time for speed changes and pause. Sample an actual visible
  // frame, avoiding a second real-time expiry or fade before the final hit.
  const index=Math.floor(Math.max(0,g.time-start)*data.fps)%frames.length;
  // Native STR update(0) poses every layer. Reuse a built pose until
  // the sampled key changes. Always check lifetime and cancellation above.
  const frame=frames[index];
  if(effect.built&&frame===lastFrame)return false;
  effect.t=(frame+.001)*1000/data.fps;
  lastFrame=frame;
  return update(0);
 };
 if(frames?.length)effect.update(0);
 g.addFx(effect);
 return effect;
}
function upperVisualSeconds(g,s,r){
 const k=s.key;
 if(k==="ABC_ABYSS_SQUARE"||k==="IG_CROSS_RAIN")return upperDuration(s,r);
 if(windhawkFields.has(k))return upperDuration(s,r)+windhawkMastery(g);
 if(k==="GC_POISONSMOKE")return 2*(4+r);
 if(k==="GN_HELLS_PLANT")return upperDuration(s,r);
 if(k==="SHC_DANCING_KNIFE")return .3;
 if(k==="GN_CRAZYWEED")return (3+Math.floor(r/2))*.15;
 if(k==="SR_RIDEINLIGHTNING"||k==="WL_FROSTMISTY")return .3*survivorRenewalValue(s.hits,r);
 return archFieldSeconds(s,r,g.stats.ext?.upper?.climax);
}
function archFieldEffect(g,point,s,r,fx,scale=1){
 const follow=s.key==="SHC_DANCING_KNIFE"||s.key==="GN_HELLS_PLANT";
 const at=follow?g.player:point,seconds=upperVisualSeconds(g,s,r);
 const active=s.key==="GN_HELLS_PLANT"?()=>!g.player.dead:undefined;
 const main=survivorFieldLoop(g,at,fx,seconds,active,follow,scale);
 if(!main||!g.fxRoom(true))return;
 const layer=survivorBottomArt(fx);
 if(layer)survivorPlaceBottom(main,survivorFieldLoop(g,at,layer,seconds,active,follow,scale));
}
// Pair the main animation with the matching hit segment in the same job row.
// Abyss Square has its own pulse cadence. Trap attack IDs already use the hit as main art.
function survivorUpperHitArt(s){
 if(s?.druid)return drHitFx[s.druid];
 if(s.kind!=="attack"||s.key==="ABC_ABYSS_SQUARE"||s.key.endsWith("_ATK"))return;
 const effects=re.manifest?.advancedJobs?.[s.owner]?.skills?.[s.key.toLowerCase()]?.effects;
 if(!effects?.length||effects[0].source.endsWith("_hit.str"))return;
 // The wide volley plays once. The compact impact follows confirmed hits.
 if(s.key==="RA_ARROWSTORM")return effects.find(f=>f.source.endsWith("/new_arrowstorm_01.str"))?.id;
 const hits=effects.filter(f=>f.source.endsWith("_hit.str"));
 // Some attacks label their impact as "target". Keep authored hits first,
 // and never replay a target animation already used as the main effect.
 if(!hits.length){
  const targets=effects.filter(f=>f.source.endsWith("_target.str"));
  if(targets.length===1&&targets[0].id!==survivorUpperArt(s))return targets[0].id;
 }
 if(hits.length===1)return hits[0].id;
 if(hits.length>1){
  const main=effects[0].source;
  const hit=main.replace(/([^/]+)\/\1\.str$/,"$1_hit/$1_hit.str");
  return hits.find(f=>f.source===hit)?.id;
 }
}
function survivorUpperArt(s,g,rank){
 if(s.druid)return drEffect(s);
 const key=s.key.toLowerCase(),art=re.manifest?.advancedJobs?.[s.owner]?.skills[key];
 if(s.key==="WL_CHAINLIGHTNING")return "str_wl_chainlightning_1";
 // Attack IDs share the placed trap's catalog, but use its hit segment.
 if(/^wh_(deepblind|flame|solid|swift)trap_atk$/.test(key)){
   const hit=re.manifest?.advancedJobs?.windhawk?.skills[key.slice(0,-4)]?.effects.find(f=>f.source.endsWith("_hit.str"));
   if(hit)return hit.id;
 }
 if(g&&art?.effects?.length){
   // The matching series contains 4 layers per slash, from 4 to 20.
   if(s.key==="DK_STORMSLASH"&&rank)return survivorVariantArt(s.key)?.[rank];
   let index;
   if(key==="sh_colors_of_hyun_rok")index=(rank??g.stats.ext.upper?.deerColor??1)-1;
   if(key==="nw_grenade_fragment")index=["water","wind","earth","fire","dark","holy","clear"].indexOf(g.survivorFragment??"water");
   if(key==="so_spellfist"){
     const choices=survivorElementOptions(g,"fist");
     index=["firebolt","coldbolt","lightning"].indexOf(choices.includes(g.survivorFist)?g.survivorFist:choices[0]);
   }
   if(key==="ss_four_charm")index=["fire","water","earth","wind"].indexOf(upperCharm(g.stats.ext.upper));
   if(index!==undefined)return art.effects[index]?.id??"str_concentration";
 }
 if(art?.effects?.[0]?.id)return art.effects[0].id;
 if(s.kro&&upperAttack[s.key])return ({Ghost:"str_abc_abyss_square_0",Fire:"str_wl_comet_1",Wind:"str_thunderstorm",Dark:"str_abc_abyss_square_0"})[s.element]??"str_dust";
 if(archFields[s.key])return archFields[s.key];
 const shared={ABC_ABYSS_SQUARE:"str_abc_abyss_square_0",GN_HELLS_PLANT:"str_invenom",GN_CRAZYWEED:"str_dust",
  WL_FROSTMISTY:"str_new_diamonddust",SR_RIDEINLIGHTNING:"str_thunderstorm"};
 if(shared[s.key])return shared[s.key];
 if(s.key==="WL_COMET")return "str_wl_comet_0";
 const configured=art&&survivorVisualOptions(key,art)[0]?.id;
 if(configured)return configured;
 // The same shared cues as the art preview for active casts missing a job row.
 if(s.kind==="attack")return "str_dkhit";
 if(s.kind==="highSupport")return "str_concentration";
 return null;
}
function upperDuration(s,r){
 const ms=survivorRenewalValue(s.duration,r);
 return ms>0?ms/1000:s.control?5:30;
}
function upperTrait(k,s){return k.startsWith("NW_")||k==="AT_PLUME_PIERCER"?"CON":["SS_SHIMIRU","SS_TOKEDASU"].includes(k)?"CON": s.magic?"SPL":k.startsWith("WH_")||k.startsWith("ABC_")&&k.endsWith("SHOT")?"CON":"POW"}
// rAthena db/re @ 1c330583, status.cpp and acolyte/*.cpp.
function cardinalDerived(stats,ctx,x,d){
 const load=stats.ext.renewalLoadout;
 if(x.assumptio)d.hardDef+=50*x.assumptio;
 if(x.benedictum||x.religio){
  const values={...ctx.traitValues},before=traitBonuses(null,values);
  for(const key of ["POW","CON","CRT","STA","WIS","SPL"])values[key]+=2*((["POW","CON","CRT"].includes(key)?x.benedictum:x.religio)??0);
  const after=traitBonuses(null,values);
  for(const k in after)load.traits[k]=(load.traits[k]??0)+after[k]-before[k];
  load.traitValues=values;
  d.hit+=after.accuracy-before.accuracy;d.flee+=after.accuracy-before.accuracy;
 }
 load.traits.crate=(load.traits.crate??0)+2*(x.acies??0);
 load.traits.patk+=10*(x.competentia??0);
 load.traits.smatk+=10*(x.competentia??0);
 load.shadowResPierce=(ctx.shadowResPierce??0)+5*(x.telum??0);
 load.shadowMresPierce=(ctx.shadowMresPierce??0)+5*(x.vita??0);
 if(x.expiatio){
  const pen=load.defensePenetration={...ctx.defensePenetration};
  for(const k of ["defRace","mdefRace"])pen[k]={...pen[k],all:(pen[k]?.all??0)+5*x.expiatio};
 }
 if(x.ramus)load.damageRates={...ctx.damageRates,criticalDamage:(ctx.damageRates?.criticalDamage??0)+5*x.ramus};
 const cast=load.castHeal={...ctx.castHeal};
 cast.fixedCastRate=Math.min(cast.fixedCastRate??1,1-.1*(x.secrament??0));
 cast.healRate=((cast.healRate??1)/(1+(ctx.traits?.hplus??0)/100)+.02*((x.meditation??0)+(x.assumptio??0))+.3*(x.offertorium??0))*(1+(load.traits.hplus??0)/100);
}
// db/re AB_ADORAMUS Duration2 and SC_ADORAMUS in status.cpp.
// Repeated procs recheck blindness without extending the AGI penalty.
function cardinalAdoramus(g,e,r,roll=ge){
 if(e.dead||survivorEnemyStatusImmune(e))return;
 const job=g.charExp?.jobLevel??g.stats.ext.renewalLoadout.jobLevel;
 if(roll()*100>=4*r+Math.floor((job??1)/2))return;
 const blind=survivorMonsterStatus(g,e,"blind",10,7+r);
 if(roll()<blind.chance)e.blindUntil=Math.max(e.blindUntil??0,g.time+blind.duration);
 if(!(e.adoramusUntil>g.time)){
  e.adoramusUntil=g.time+10+5*r;
  e.adoramusAgi=2+r;
 }
}
function upperRuneHeal(g,id,amount){
 if(g.runes)runeHeal(g,id,amount);else g.healPlayer(amount);
}
function cardinalHeal(g,k,r){
 const ctx=g.stats.ext.renewalLoadout,heal=ctx.castHeal??{};
 const factor=k==="AB_HIGHNESSHEAL"?2+.3*(r-1):k==="CD_DILECTIO_HEAL"?1.15+.05*r:
  k==="AB_CHEAL"?(ctx.upperRanks?.heal??ctx.upperRanks?.ro_al_heal??0)/10:1;
 const base=Math.floor((upperLevel(g)+g.stats.int)/5)*30+g.stats.matk;
 const amount=(k==="CD_REPARATIO"?g.stats.maxHp:Math.floor(base*factor*((heal.healRate??1)+(k==="CD_MEDIALE_VOTUM"?.02*r:0))*(1+(heal.receivedHeal??0)/100)));
 if(k==="CD_DILECTIO_HEAL")upperRuneHeal(g,53,amount);else g.healPlayer(amount);
}
// Renewal 1c330583 pc_checkskill_summoner counts all seven branch skills,
// including utility ranks even when their automatic use is switched off.
const doramBranches={
 seaPower:["TUNABELLY","TUNAPARTY","BUNCHOFSHRIMP","FRESHSHRIMP","GROOMING","PURRING","SHRIMPARTY"],
 landPower:["SV_STEMSPEAR","CN_POWDERING","CN_METEOR","SV_ROOTTWIST","CHATTERING","MEOWMEOW","NYANGGRASS"],
 doramLife:["SCAROFTAROU","PICKYPECK","ARCLOUSEDASH","LUNATICCARROTBEAT","HISS","POWEROFFLOCK","SVG_SPIRIT"]
};
function doramBranchFull(key,ranks){
 return doramBranches[key].reduce((sum,k)=>sum+(ranks?.[upperId("SU_"+k)]??0),0)>=20;
}
function survivorUpperApply(stats,s,r){
 if(s.druid)return drApply(stats,s,r);
 const ext=stats.ext,x=ext.upper??={};
 if(["SP_SOULGOLEM","SP_SOULSHADOW","SP_SOULFALCON","SP_SOULFAIRY"].includes(s.key)){
  if(x.selectedSoul)return;
  x.selectedSoul=s.key;
 }
 if(s.key==="SU_ARCLOUSEDASH")stats.agi+=15+5*r;
 for(const [key,value] of Object.entries(upperBuff[s.key])){
  const n=key==="aimCount"?10:Array.isArray(value)?value[r]:value*r;
  x[key]=key==="assumptio"?Math.max(x[key]??0,n):(x[key]??0)+n;
  if(key==="overcomingCrisis")survivorModifyHp(stats,hp=>hp+15000*n);
  if(key==="agnus")survivorModifyHp(stats,hp=>Math.floor(hp*(102+2*r)/100));
  if(key==="epiclesis")survivorModifyHp(stats,hp=>Math.floor(hp*(100+5*r)/100));
  if((key==="clementia"||key==="canto")&&x[key]===n){
   const bless=key==="clementia",ctx=ext.renewalLoadout;
   const rank=ctx?.upperRanks?.[bless?"blessing":"increase_agi"];
   if(rank>0)survivorAcolyteBuff(stats,bless?"blessing":"increaseAgi",rank);
   const bonus=Math.floor((ctx?.jobLevel??1)/10);
   for(const field of bless?["str","dex","int"]:["agi"])stats[field]+=bonus;
  }
  if(key==="firmFaith"||key==="gtVital"||key==="raisingDragon")
   survivorModifyHp(stats,hp=>Math.floor(hp*(key==="raisingDragon"?100+r:100+2*r)/100));
  if(key==="breakthrough"||key==="transcendence")survivorModifyHp(stats,hp=>hp+350*r+(r>=5?250:0));
  if(key==="frigg")survivorModifyHp(stats,hp=>Math.floor(hp*(100+5*r)/100));
  // Solo rule: the A-grade cape follows Hidden Card for its full lifetime.
  if(key==="hiddenCard"&&n>0&&ext.renewalLoadout?.capsuleProcs?.blackmist){
   const ctx=ext.renewalLoadout,sw=ctx.skillWeapons,cd={...sw?.cooldowns};
   capsuleMerge(cd,{NW_MAGAZINE_FOR_ONE:-150,NW_SPIRAL_SHOOTING:-150,NW_ONLY_ONE_BULLET:-100});
   stats.dex+=100;
   ext.renewalLoadout={...ctx,skillWeapons:{...sw,cooldowns:cd}};
  }
  if(key==="seaPower"){
   const ranks=ext.renewalLoadout?.upperRanks??{};
   const full=doramBranchFull(key,ranks);
   survivorModifyHp(stats,hp=>hp+(full?4000:1000));x.seaHeal=full?.3:.1;
  }
  if(key==="doramHealth")survivorModifyHp(stats,hp=>hp+n);
  if(key==="int")stats.int+=n;
  if(key==="flee")ext.highFlee=(ext.highFlee??0)+n;
  if(key==="vanguard")survivorModifyHp(stats,hp=>Math.floor(hp*(100+3*r)/100));
  if(key==="piety"){ext.renewalArmorEndowElement="Holy";ext.renewalArmorEndowLevel=1}
  if(key==="fullThrottle")for(const stat of ["str","agi","vit","int","dex","luk"])stats[stat]+=Math.floor(stats[stat]/5);
  if(key==="inspiration"){
   for(const stat of ["agi","vit","dex","luk","str","int"])stats[stat]+=6*r;
   survivorModifyHp(stats,hp=>Math.floor(hp*(1+.04*r)));
  }
 }
}
function survivorUpperDerived(stats,ctx){
 const ext=stats.ext,d=ext.renewalDerived,w=ctx.weaponType,x=ext.upper;
 if(x?.venomIgnition)d.hit+=50+20*x.venomIgnition;
 if(ext.sight)d.hit+=Math.floor(d.hit*.03*ext.sight);
 // Renewal status.cpp SC_INCREASEAGI / SC_WINDWALK / SC_CARTBOOST:
 // strongest walk-delay reduction wins. Keep AGI, FLEE and ASPD independent.
 const wind=x?.elemental,windGuard=wind?.guard&&wind.size===1&&wind.element==="wind";
 if(ext.renewalIncreaseAgi||ext.windWalk||x?.geneticCart||x?.wsBoost||x?.fullThrottle||x?.throttleRebound||windGuard){
  // Increase AGI is +25% movement speed, equivalent to 20% less walk delay.
  const agi=ext.renewalIncreaseAgi?20:0;
  const boost=Math.max(agi,ext.windWalk??0,x?.wsBoost?20:0,upperGeneticCartSpeed[x?.geneticCart??0],x?.fullThrottle?25:0,windGuard?50:0)-(x?.throttleRebound?25:0);
  const delay=Math.max(60,Math.floor(150*(100-boost)/100));
  stats.speedMult=stats.speedMult/(agi?1.25:1)*(ext.madoActive&&!windGuard?1:150/delay);
 }
 if(!x)return;
 if(x.catGroom)d.flee+=100;
 if(x.catHiss)d.perfectFleeTenths+=500;
 if(x.landDodge)d.perfectFleeTenths+=x.landDodge;
 if(x.chattering||x.catHiss||x.landHaste)stats.speedMult*=2;
 else if(x.arclouse)stats.speedMult/=.75;
 if(x.doramLife){d.hit+=x.doramLife;d.flee+=x.doramLife}
 if(x.golemSoul){d.hardDef+=60*x.golemSoul;d.hardMdef+=15+5*x.golemSoul}
 if(x.falconSoul)d.hit+=[0,10,10,13,13,15][x.falconSoul];
 const extraCrit=10*((x.doramLife??0)+(x.shadowSoul?10+2*x.shadowSoul:0));
 if(extraCrit){d.criticalTenths+=extraCrit;ext.additionalCri=(ext.additionalCri??0)+extraCrit}
 const book=w==="Book"?x.book??0:0,guard=x.guardStance??0,attack=x.attackStance??0;
 const pfi=x.pfi&&["Revolver","Rifle","Shotgun","Gatling","Grenade"].includes(w)?x.pfi+2:0;
 const power=3*attack+(x.slayer?10+2*x.slayer:0);
 const traits=ext.upperBaseTraits??=ctx.traits??{};
 const values=ext.spiritBaseValues??={POW:0,CRT:0,CON:0,SPL:0,WIS:0,STA:0,...ctx.traitValues};
 const traitValues={...values};
 for(const name of ["POW","CRT","CON"])traitValues[name]=(values[name]??0)+(x.turtlePhysical??0);
 for(const name of ["SPL","WIS","STA"])traitValues[name]=(values[name]??0)+(x.turtleMagic??0);
 traitValues.SPL+=x.spiritSpl??0;
 ext.renewalLoadout={...ctx,traitValues,traits:{...traits,patk:(traits.patk??0)+3*(x.overcomingCrisis??0)+(x.spiritPhysical??0)+pfi+3*(x.hiddenCard??0)+upperSongBonus(x,3*(x.march??0))+power+(x.powerfulFaith?5+2*x.powerfulFaith:0)+(book?2+book:0),
  smatk:(traits.smatk??0)+3*(x.overcomingCrisis??0)+(x.spiritMagic??0)+4*(x.spellEnchant??0)+upperSongBonus(x,3*(x.jawaii??0))+power+(w==="2hStaff"?2*(x.staffMastery??0):0),res:(traits.res??0)+20*(x.defenseDevice??0)+(x.interlude?upperSongBonus(x,5+5*x.interlude):0)+8*(x.firmFaith??0)+(ctx.shieldGear?x.shield??0:0)}};
 const spiritLoad=ext.renewalLoadout;
 if(x.turtlePhysical||x.turtleMagic||x.spiritSpl){
  const before=traitBonuses(null,values),after=traitBonuses(null,traitValues);
  for(const key of Object.keys(after))spiritLoad.traits[key]=(spiritLoad.traits[key]??0)+after[key]-before[key];
  d.hit+=after.accuracy-before.accuracy;
  d.flee+=after.accuracy-before.accuracy;
 }
 // twRO BO_HELLTREE #5348. Keep range and race in separate equipment pools.
 if(x.arclouse||x.shrimp||x.hellTree||x.landPower||x.doramLife){
  const rates=spiritLoad.damageRates={...(ext.upperBaseDamageRates??={...ctx.damageRates})};
  if(x.landPower&&doramBranchFull("landPower",ctx.upperRanks))rates.matkRate=(rates.matkRate??0)+20;
  if(x.doramLife&&doramBranchFull("doramLife",ctx.upperRanks))rates.rangedDamage=(rates.rangedDamage??0)+20;
  if(x.arclouse)rates.rangedDamage=(rates.rangedDamage??0)+10;
  if(x.hellTree)rates.rangedDamage=(rates.rangedDamage??0)+20;
  if(x.shrimp)for(const key of ["atkRate","matkRate"])rates[key]=(rates[key]??0)+10;
 }
 if(x.spiritHeal)spiritLoad.traits.hplus=(spiritLoad.traits.hplus??0)+x.spiritHeal;
 if(x.seaHeal||x.turtlePhysical||x.spiritHeal){
  const cast=ext.upperBaseCastHeal??={...ctx.castHeal};
  const base=(cast.healRate??1)/(1+(traits.hplus??0)/100);
  spiritLoad.castHeal={...cast,healRate:(base+(x.seaHeal??0))*(1+(spiritLoad.traits.hplus??0)/100)};
 }
 if(x.spiritEarth){
  const rate=5+2*x.spiritEarth,rates=spiritLoad.damageRates??{};
  spiritLoad.damageRates={...rates,meleeDamage:(rates.meleeDamage??0)+rate,rangedDamage:(rates.rangedDamage??0)+rate};
 }
 // Pinned Renewal status.cpp SC_SWINGDANCE, SC_SYMPHONYOFLOVER, SC_MOONLITSERENADE.
 const lesson=x.lesson??0,job=ctx.jobLevel??1;
 if(x.hiddenCard){const load=ext.renewalLoadout;load.damageRates={...load.damageRates,rangedDamage:(load.damageRates?.rangedDamage??0)+10*x.hiddenCard}}
 if(x.defenseDevice)d.hardDef+=200+50*x.defenseDevice;
 if(x.echoSong)d.hardDef+=6*x.echoSong+lesson+Math.floor(job/4);
 if(x.heatBarrel)d.hit-=25+5*x.heatBarrel;
 if(ext.madoActive){
  if(x.accelMado||x.hoverMado)stats.speedMult/=x.accelMado?.75:.9;
  if(x.neutralBarrier)for(const key of ["hardDef","hardMdef"])d[key]+=Math.floor(d[key]*(10+5*x.neutralBarrier)/100);
 }
 if(x.crest==="earth2"){d.hardDef+=50;survivorModifyHp(stats,hp=>hp+500)}
 if(x.crest==="earth3")d.hardMdef+=50;
 if(x.overMax)ext.renewalOverthrust=20*x.overMax;
 if(x.mainframe&&ext.madoActive)d.hardDef+=20+20*x.mainframe;
 if(x.axeTraining)d.hit+=x.axeTraining*(["1hAxe","2hAxe"].includes(w)?3:["Mace","2hMace"].includes(w)?2:0);
 if(x.nature)stats.regen*=1+.5*x.nature;
 if(x.lerad)survivorModifyHp(stats,hp=>Math.floor(hp*(102+3*x.lerad+Math.min(25,3*lesson))/100));
 if(x.jawaii&&!x.swingDance)stats.speedMult*=1.25;
 if(x.swingDance){
  const bonus=3*x.swingDance+lesson;
  ext.songAspd=Math.max(ext.songAspd??0,bonus);
  stats.speedMult*=1+Math.max(x.jawaii?25:0,bonus)/100;
 }
 if(x.symphony)d.hardMdef+=Math.floor(d.hardMdef*(2*x.symphony+lesson+Math.floor(job/4))/100);
 if(x.assumptio||ctx.job==="priest"||ctx.upperJob==="arch_bishop"||ctx.upperJob==="cardinal")cardinalDerived(stats,ctx,x,d);
 const elemental=x.elemental;
 if(elemental?.high||elemental?.guard&&elemental.size===2||x.spiritEarth||x.fiveElements||x.mystic||x.magicBook||x.crystalAura||x.windAura||x.symphony||x.fidus||x.basilica||x.hellTree){
  const load=ext.renewalLoadout,aff={...load.affinityRates};
  const boost=(type,element,amount=30)=>{aff[type]={...aff[type],[element]:(aff[type]?.[element]??0)+amount}};
  // status.cpp 1c330583, SC_SUMMON_ELEMENTAL_* survives a switch to assist.
  if(elemental?.high)boost("magicAttackElement",elemental.element,10);
  if(elemental?.guard&&(elemental.high||elemental.size===2)){
   boost("resistElement",elemental.element,100);
   boost("resistElement",({fire:"water",water:"wind",wind:"earth",earth:"fire",poison:"holy"})[elemental.element],elemental.high?-30:-100);
  }
  if(x.spiritEarth)boost("magicAttackElement","all",5+2*x.spiritEarth);
  if(x.fiveElements&&ctx.mainWeapon)for(const element of ["water","wind","earth","fire","neutral"]){
   boost("damageElement",element,x.fiveElements);boost("magicDamageElement",element,x.fiveElements);
  }
  if(x.mystic)for(const race of ["fish","demihuman"]){boost("damageRace",race,50);boost("magicDamageRace",race,50)}
  if(x.hellTree)for(const race of ["formless","plant"])boost("damageRace",race,50);
  if(x.magicBook&&w==="Book")for(const element of spiritElements)boost("magicDamageElement",element,x.magicBook);
  if(x.fidus||x.basilica)boost("magicAttackElement","holy",Math.floor((x.fidus??0)*1.5)+3*(x.basilica??0));
  if(x.basilica)for(const e of ["dark","undead"])boost("damageElement",e,5*x.basilica);
  if(x.crystalAura){d.hardDef+=300;d.hardMdef+=100;boost("resistElement","water");boost("magicAttackElement","water")}
  if(x.symphony)for(const element of ["holy","ghost"])boost("resistElement",element,3*x.symphony);
  if(x.windAura)boost("magicAttackElement","wind");
  load.affinityRates=load.rightAffinityRates=aff;
  if(load.dualWield)load.leftAffinityRates=aff;
 }
 d.hit+=3*book+(x.slayer?100+20*x.slayer:0)+12*(x.inspiration??0)+(["1hSword","1hSpear","2hSpear"].includes(w)?x.spear??0:0);
 d.hardDef+=(guard?50+50*guard:0)-40*attack;
 // Pinned Renewal 1c330583 status.cpp SC_PRESTIGE, SC_GT_REVITALIZE and battle.cpp.
 if(x.prestige){
  const level=ctx.level,r=x.prestige;
  d.hardDef+=Math.floor((15*r+10*(ctx.upperRanks?.ro_cr_defender??0))*level/100);
  x.prestigeDodge=r+Math.floor(Math.floor((stats.int+stats.luk)*r/20)*level/200);
 }
 if(x.vanguard)d.hardDef=Math.floor(d.hardDef*(100+2*x.vanguard)/100);
 if(x.gtVital)d.softDef=(d.softDef??0)+20*x.gtVital;
 if(x.flashCombo)ext.renewalConditional.baseAtk+=20+20*x.flashCombo;
 if(x.sense){
  const sense=10*(w==="Dagger"?10+4*x.sense:w==="Katar"?5+2*x.sense:0);
  d.criticalTenths+=sense;
  ext.additionalCri=(ext.additionalCri??0)+sense;
 }
 const sharedAttack=40*(x.inspiration??0)+(x.shieldSpell===3?150:0);
 ext.upperMatk=sharedAttack+(x.landMatk??0);
 if(x.druid){drDerived(stats,d,spiritLoad,x.druid);if(x.druid[6548])ext.upperMatk+=20+5*x.druid[6548]}
 const novicePower=rank=>rank?15*rank+(rank>=5?25:0):0;
 ext.renewalConditional.baseAtk+=15*(x.madoLicense??0)+(x.windmill?4+3*x.windmill+lesson+Math.floor(job/5):0)+sharedAttack+novicePower(x.breakthrough)-50*guard+(x.powerfulFaith?5+5*x.powerfulFaith:0)+8*(x.gtChange??0);
 if(x.chattering){ext.upperMatk+=100;ext.renewalConditional.baseAtk+=100}
 if(x.windAura)ext.upperMatk+=100;
 if(x.fairySoul)ext.upperMatk+=10*x.fairySoul;
 if(x.falconSoul)ext.renewalConditional.baseAtk+=10*x.falconSoul;
 if(x.striking)ext.renewalConditional.baseAtk+=20*x.striking*(survivorOriginalEquipment[ctx.mainWeapon?.itemId]?.WeaponLevel??0);
 if(x.pAlter)ext.renewalConditional.baseAtk+=100;
 if(x.crest==="fire3")ext.upperMatk+=50;
 if(x.crest==="fire2")ext.renewalConditional.baseAtk+=50;
 if(elemental&&!elemental.high){
  const {element,size,guard}=elemental;
  if(!guard){
   if(element==="fire")ext.renewalConditional.baseAtk+=60*size;
   if(element==="water")ext.upperMatk+=40*size;
   if(element==="earth")survivorModifyHp(stats,hp=>Math.floor(hp*(100+5*size)/100));
  }else if(size===1){
   if(element==="wind")d.flee+=Math.floor(d.flee/2);
   if(element==="earth"){d.hardDef+=Math.floor(d.hardDef*.33);survivorModifyHp(stats,hp=>hp+2000)}
  }
 }
 ext.upperMatk+=25*(x.izayoi??0)+novicePower(x.transcendence)+(x.serenade?4+3*x.serenade+lesson+Math.floor(job/5):0);
}
upperSizes.CD_MACE_BOOK_M=upperSizes.DK_TWOHANDDEF;
function upperSizeRate(k,r,m){
 return upperSizes[k][r-1]?.[["Small","Medium","Large"].indexOf(m?.Size)]??0;
}
function upperActive(g,key){return g.survivorRenewalBuffs?.get(upperId(key))?.until>g.time}
function upperStacks(g,key){const v=g.upperStacks?.[key];return v?.until>g.time?v.count:0}
function upperPush(g,key,count,seconds){(g.upperStacks??={})[key]={count,until:g.time+seconds}}
function archAuraMode(key,climax){
 return climax===1&&key==="AG_CRYSTAL_IMPACT"||climax===4&&key==="AG_DESTRUCTIVE_HURRICANE";
}
// Buff requirements survive the single-player exemption for prior attacks.
const skyStanceSkills=new Set(["SKE_SKY_SUN","SKE_SKY_MOON","SKE_STAR_LIGHT_KICK"]);
const attackStanceSkills=new Set(["IG_GRAND_JUDGEMENT","IG_SHIELD_SHOOTING","IG_OVERSLASH","IG_IMPERIAL_CROSS","IG_RADIANT_SPEAR"]);
const faithChapters=["IQ_FIRST_FAITH_POWER","IQ_JUDGE","IQ_THIRD_EXOR_FLAME"];
const chapterSkills={IQ_SECOND_FAITH:faithChapters,IQ_THIRD_PUNISH:faithChapters,
 IQ_SECOND_JUDGEMENT:faithChapters.slice(1),IQ_THIRD_CONSECRATION:faithChapters.slice(1),
 IQ_SECOND_FLAME:faithChapters.slice(2),IQ_THIRD_FLAME_BOMB:faithChapters.slice(2)};
function upperSpiritEnergy(g){
 const x=g.stats.ext?.upper,cap=5+(x?.soulCapacity??0),period=70-10*(x?.soulCollect??0);
 const pool=g.spiritEnergy??={count:0,at:0};
 if(x?.soulCollect){
  const ticks=Math.floor((g.time-pool.at)/period);
  if(ticks>0){pool.count=Math.min(cap,pool.count+ticks);pool.at+=period*ticks}
 }
 return pool;
}
function upperSpiritCost(k,r){
 if(k==="SP_SHA")return 1;
 if(k==="SP_SPA")return r===10?0:1;
 if(k==="SP_SWHOO")return r===10?1:2;
 return k==="SP_SOULCURSE"?3:0;
}
function spiritLinked(g,type){
 const ext=g.stats.ext;
 return !!(ext.renewalLoadout?.upperRanks?.[upperId("SH_COMMUNE_WITH_"+type)]||
  g.loadout?.survivorPassiveRanks?.[upperId("SH_COMMUNE_WITH_"+type)]||
  ext.upper?.[type==="CHUL_HO"?"tigerLink":type==="KI_SUL"?"turtleLink":"deerLink"]||
  upperActive(g,"SH_TEMPORARY_COMMUNION"));
}
// Grooming's FLEE and the shrimp ATK/MATK buff are permanent. Only
// the dispel / instant heal use the timed support channel after entry.
const doramCures=["stun","freeze","stone","sleep","silence","bleeding","poison","fear","mandragora","crystalize","freezing","deepSleep"];
function doramSupportNeeded(g,id){
 if(id==="ro_su_bunchofshrimp")return survivorNeedsHealing(g);
 return (id==="ro_su_grooming"||id==="ro_su_purring")&&doramCures.some(k=>g.survivorPlayerStatuses?.[k]>g.time);
}
function survivorUpperReady(g,s,r){
 if(g.survivorPermanentSkills?.has(s.id)&&upperActive(g,s.key))return doramSupportNeeded(g,s.id);
 if(s.key==="SH_TEMPORARY_COMMUNION"&&!["CHUL_HO","KI_SUL","HYUN_ROK"].some(type=>spiritLinked(g,type)))return false;
 if(s.druid)return drReady(g,s);
 if(s.key==="SOA_SOUL_GATHERING")return !!g.stats.ext?.upper?.soulCollect&&upperSpiritEnergy(g).count<5+(g.stats.ext.upper.soulCapacity??0);
 if(s.key==="SU_TUNAPARTY")return !(g.tunaShield?.hp>0&&g.tunaShield.until>g.time);
 if(s.key==="SOA_TOTEM_OF_TUTELARY")return survivorNeedsHealing(g)&&!(g.spiritTotem?.until>g.time);
 if(s.key==="SU_TUNABELLY"||s.key==="SH_KI_SUL_WATER_SPRAYING")return survivorNeedsHealing(g);
 const need=upperSpiritCost(s.key,r);
 if((need||s.key==="SOA_EXORCISM_OF_MALICIOUS_SOUL")&&upperSpiritEnergy(g).count<(need||1))return false;
 if(["SOA_FIELD_OF_KIRIN","SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS"].includes(s.key)&&!upperStacks(g,"directionsCircle")&&!upperStacks(g,"northBlessing"))return false;
 const key=s.key;
 if(s.mado&&g.survivorMado!=="on"&&!["NC_ACCELERATION","NC_HOVERING","NC_SHAPESHIFT","NC_NEUTRALBARRIER"].includes(key))return false;
 if((key==="MT_RUSH_STRIKE"||key==="MT_POWERFUL_SWING")&&g.survivorMado==="on")return false;
 if(skyStanceSkills.has(key)&&!upperActive(g,"SKE_ENCHANTING_SKY"))return false;
 if(attackStanceSkills.has(key)&&!upperActive(g,"IG_ATTACK_STANCE"))return false;
 if(key==="IG_GUARDIAN_SHIELD"&&!upperActive(g,"IG_GUARD_STANCE"))return false;
 if((key==="SR_TIGERCANNON"||key==="SR_RAMPAGEBLASTER")&&!g.stats.ext?.renewalFury&&!(g.massiveFlameUntil>g.time&&key==="SR_RAMPAGEBLASTER"))return false;
 if(chapterSkills[key]&&!chapterSkills[key].some(status=>upperActive(g,status)))return false;
 if(key==="LG_KINGS_GRACE"&&!survivorNeedsHealing(g)&&!upperGraceStatuses.some(k=>g.survivorPlayerStatuses?.[k]>g.time))return false;
 if(key==="DK_CHARGINGPIERCE"&&!["1hSpear","2hSpear","2hSword"].includes(g.stats.ext?.renewalLoadout?.weaponType))return false;
 if(key==="SR_FLASHCOMBO"&&!upperFlashSteps.every(([k])=>g.stats.ext?.renewalLoadout?.upperRanks?.[upperId(k)]>0))return false;
 if(key==="SA_CASTCANCEL")return false;
 if(key.endsWith("_SIDESLIDE"))return g.fourSlide?.key===key&&g.fourSlide.until>g.time;
 if(key==="NC_REPAIR")return survivorNeedsHealing(g);
 if(key==="PF_MEMORIZE")return !(g.fourMemory>0);
 if(key==="PF_FOGWALL"||key==="SO_WARMER")return !(g[key]?.until>g.time);
 if(key==="SO_ELEMENTAL_SHIELD")return !!g.survivorElementalSpirit&&g.survivorElementalSpirit!=="none"&&!(g.fourWall?.until>g.time);
 if(key==="WS_CARTTERMINATION"&&!g.stats.ext?.upper?.wsBoost)return false;
 if(key==="RL_QD_SHOT"&&!(g.quickDraw?.until>g.time))return false;
 if(key.endsWith("_INSIGNIA")&&!g.survivorEnemyCrest?.startsWith(key.split("_")[1].toLowerCase()))return false;
 if(s.weaponTypes&&!s.weaponTypes.includes(g.stats.ext?.renewalLoadout?.weaponType??"Fist"))return false;
 if(s.key==="EM_ELEMENTAL_BUSTER"&&!g.survivorElementalSpirit?.startsWith("high_"))return false;
 if(s.key==="RL_RICHS_COIN"&&g.survivorCoins>=10)return false;
 if(s.key==="NW_TACTICAL_REPOSITIONING"&&!upperActive(g,"NW_INTENSIVE_AIM"))return false;
 if(["AB_HIGHNESSHEAL","AB_CHEAL","CD_REPARATIO","CD_DILECTIO_HEAL"].includes(s.key))return survivorNeedsHealing(g);
 if(s.key==="AB_PRAEFATIO")return !survivorKyrieActive(g);
 if(s.kro>=6626&&s.kro<=6629&&!upperActive(g,"WH_PRIMED_TRAP"))return false;
 if(s.key==="DK_SERVANT_W_CLEAVE"&&!upperActive(g,"DK_SERVANTWEAPON"))return false;
 if(s.key==="SKE_SEVENTH_KICK"&&!upperActive(g,"SKE_ENCHANTING_SKY"))return false;
 if(s.key==="IQ_BROKENHEAVEN"&&!["IQ_FIRST_FAITH_POWER","IQ_JUDGE","IQ_THIRD_EXOR_FLAME"].some(k=>upperActive(g,k)))return false;
 if(s.key==="SS_NOBORU"&&!(g.mirages?.filter(m=>m.until>g.time).length>=3))return false;
 if(s.key==="SS_SHINKIROU_GUNSHU"&&g.mirages?.filter(m=>m.until>g.time).length>=3)return false;
 if(s.key==="SS_AKUMUKESU"&&!g.enemiesInRadius(g.player.x,g.player.y,224).some(e=>e.nightmareUntil>g.time&&!e.dead&&!e.removed))return false;
 if(s.key==="KO_YAMIKUMO"&&(g.hiddenUntil>g.time||!g.priorityEnemies(1,192).length))return false;
 if(s.key==="KO_ZANZOU"&&g.lure)return false;
 if(s.key==="SS_SHINKIROU"&&g.mirages?.filter(m=>m.until>g.time).length>=3)return false;
 if(["KO_KAIHOU","KO_ZENKAI"].includes(s.key)&&!upperCharm(g.stats.ext.upper))return false;
 if(s.key==="KO_ZENKAI"&&g.zenkaiEnd>g.time)return false;
 if(s.key==="KG_KAGEMUSYA"&&g.shadowBlocks>0&&upperActive(g,s.key))return false;
 if(archAuraMode(s.key,g.stats?.ext?.upper?.climax)&&upperActive(g,s.key))return false;
 if((s.key==="SR_CRESCENTELBOW"||s.key==="SR_LIGHTNINGWALK")&&upperActive(g,s.key))return false;
 if(s.key==="SR_GENTLETOUCH_CURE"&&g.hp>=g.stats.maxHp&&!upperCureStatuses.some(k=>g.survivorPlayerStatuses?.[k]>g.time))return false;
 // Guardian Shield is granted once at entry. Absorbed damage still depletes it.
 if(s.kind==="highUtility"||s.key==="LG_SHIELDSPELL"&&r===2)return false;
 if(["GC_VENOMPRESSURE","GC_POISONSMOKE"].includes(s.key)&&!g.survivorPermanentSkills?.has("ro_gc_poisoningweapon"))return false;
 if(s.key==="GC_POISONINGWEAPON"&&!g.loadout?.survivorConsumables?.poison)return false;

 if(s.kind==="highSupport"&&!s.control&&survivorBuffBlocksRefresh(g,s.id))return false;
 if(key==="IG_ATTACK_STANCE"||key==="IG_GUARD_STANCE")
   return !upperActive(g,key==="IG_GUARD_STANCE"?"IG_ATTACK_STANCE":"IG_GUARD_STANCE");
 return true;
}
const upperBlendProfiles={TR_ROSEBLOSSOM:[200,2200],TR_RHYTHMSHOOTING:[850,1050],TR_METALIC_FURY:[0,4650],WM_METALICSOUND:[0,156],WM_REVERBERATION:[700,390]};
const upperSetups=new Map();
function upperSetup(attacks,providers,active){
 for(const key of attacks)upperSetups.set(key,{ids:providers.map(upperId),active});
}
upperSetup(Object.keys(upperBlendProfiles),["TR_SOUNDBLEND"],(g,e)=>e.upperSoundBlendUntil>g.time);
upperSetup(["WL_JACKFROST"],["WL_FROSTMISTY"],(g,e)=>e.mistyFrostUntil>g.time);
upperSetup(["IQ_EXPOSION_BLASTER"],["IQ_OLEUM_SANCTUM"],(g,e)=>e.upperOil?.until>g.time);
upperSetup(["IQ_BLAZING_FLAME_BLAST"],["IQ_MASSIVE_F_BLASTER"],g=>g.massiveFlameUntil>g.time);
upperSetup(["SS_HITOUAKUMU","SS_KAGEAKUMU","SS_ANKOKURYUUAKUMU"],
 ["SS_KAGEGARI","SS_FUUMASHOUAKU","SS_KUNAIWAIKYOKU","SS_ANTENPOU"],(g,e)=>e.nightmareUntil>g.time);
upperSetup(["GC_CROSSRIPPERSLASHER","SHC_IMPACT_CRATER"],["GC_ROLLINGCUTTER"],g=>upperStacks(g,"spin")>0);
for(const [provider,attacks] of [
 ["IG_GRAND_JUDGEMENT",["LG_CANNONSPEAR","LG_BANISHINGPOINT","IG_RADIANT_SPEAR","IG_IMPERIAL_CROSS"]],
 ["LG_MOONSLASHER",["LG_OVERBRAND"]],["ABC_ABYSS_DAGGER",["SC_FATALMENACE"]],
 ["ABC_HIT_AND_SLIDING",["ABC_UNLUCKY_RUSH","ABC_CHASING_BREAK","ABC_CHASING_SHOT"]]
])upperSetup(attacks,[provider],g=>upperActive(g,provider)||upperStacks(g,provider)>0);
// Yield only at cast selection, never interrupt a cast or wait for a cooldown.
// Providers are direct attacks, never consumers. One yield avoids starving on misses.
const upperYielded=new WeakMap();
function upperPreferSetup(g,w,key,e){
 const rule=upperSetups.get(key);
 if(!rule||w.casting||!g.weapons)return false;
 const last=upperYielded.get(w);
 upperYielded.delete(w);
 if(last===e||rule.active(g,e))return false;
 for(const other of g.weapons){
  if(!rule.ids.includes(other.id)||other.casting||other.timer>0||!g.survivorCanAttack?.(other))continue;
  if(other.aim(g)?.e!==e)continue;
  upperYielded.set(w,e);
  return true;
 }
 return false;
}
const upperDashKeys=new Set(["LG_PINPOINTATTACK","GC_CROSSIMPACT","GC_DARKILLUSION","DK_SERVANT_W_PHANTOM",
 "SHC_SAVAGE_IMPACT","SHC_FATAL_SHADOW_CROW","ABC_UNLUCKY_RUSH","SKE_STAR_LIGHT_KICK","SKE_ALL_IN_THE_SKY",
 "MT_RUSH_QUAKE","MT_RUSH_STRIKE","IG_SHIELD_SLAM","SS_SHIMIRU","SR_KNUCKLEARROW"]);
// kRO 5203–5205. Resolve the marks again on release, then snapshot the union for all hits.
function upperSquare(g,center,range){
 return g.enemiesInRadius(center.x,center.y,range*Math.SQRT2+1).filter(t=>
  !t.dead&&!t.removed&&!(t.hiddenUntil>g.time)&&Math.max(Math.abs(t.x-center.x),Math.abs(t.y-center.y))<=range);
}
function servantMarked(g,e){return fourRank(g,e,"DK_SERVANT_W_SIGN")>0}
function servantTargets(g,w,k,center){
 const scale=32*survivorAreaScale(g,w),phantom=k==="DK_SERVANT_W_PHANTOM";
 const marks=upperSquare(g,center,(phantom?3:6)*scale).filter(t=>servantMarked(g,t));
 return phantom?marks.flatMap(t=>upperSquare(g,t,2*scale)):marks;
}
function upperCastArea(g,s,r){
 if(s.key==="SH_HOWLING_OF_CHUL_HO")return survivorRenewalValue(s.area,r)+(spiritLinked(g,"CHUL_HO")?1:0);
 return archClimaxArea(s.key,g.stats.ext?.upper?.climax);
}
// Close a gap only for a matching pair of cores. Preserve the normal priority of targets in reach.
const footwork=Object.freeze({"ABC_DEFT_STAB": ["69,254", 106, 0.8], "DK_STORMSLASH": ["4,232", 40, 0.5], "SS_KAGEGEKIRYU": ["197,200", 100, 0.65], "AT_ALPHA_CLAW": ["134,143", 115, 0.65], "HN_MEGA_SONIC_BLOW": ["96,99", 18, 1]});
const branchRule={"69,254": 1, "4,232": 1, "197,200": 1, "134,143": 0, "96,99": 3};
function chainAim(g,w,s){
 const entry=footwork[s.key];
 if(s.key==="SS_KAGEGEKIRYU"&&!g.runes?.singleShadow)return null;
 if(!entry||!g.runes?.styleOn||moveStyle(g)!==entry[0])return null;
 const [key,extra,pause]=entry,p=g.player,reach=w.reach(g);
 const mark=g.runes.lastChainStrike;
 if(mark?.key===key&&g.time-mark.time<pause)return null;
 const e=g.priorityEnemies(32,reach+extra).find(e=>{
  const dist=Math.hypot(e.x-p.x,e.y-p.y);
  if(!runeLive(e)||!g.survivorCanHit(e)||e.hiddenUntil>g.time||dist<=reach||dist>reach+extra)return false;
  if(g.walk?.lineClear&&!g.walk.lineClear(p.x,p.y,e.x,e.y))return false;
  const rule=branchRule[key],a=g.runes.styleCache?.get(e);
  if(!a||a.other!==g.runes.second)return false;
  if(rule===1&&!(a.linkUntil>=g.time))return false;
  if(rule===3&&!(a.round>=1))return false;
  if(s.key==="AT_ALPHA_CLAW"&&dist<=96)return false;
  return true;
 });
 return e?{kind:"enemy",e,chain:key}:null;
}

// Rotate only the designated setup strike after the current enemy's combo resolves.
const relayAim={"104,266": "ro_ske_seventh_kick", "4,232": "ro_dk_hackandslasher", "96,99": "ro_hn_mega_sonic_blow", "64,66/Dagger/0": "ro_shc_fatal_shadow_crow", "64,66/dual/0": "ro_shc_fatal_shadow_crow"};
function relayPriority(g,w,list){
 if(list.length<2||!g.runes?.styleOn||!g.runes.styleCache)return list;
 const key=moveStyle(g);
 if(relayAim[key]!==w.id)return list;
 const rounds=e=>g.runes.styleCache.get(e)?.round||0;
 const first=list[0];
 if(!rounds(first))return list;
 return [...list].sort((a,b)=>rounds(a)-rounds(b));
}
function survivorUpperAim(g,w,s){
 const r=survivorBaseSkillRank(g,w);
 if(!survivorUpperReady(g,s,r))return null;
 if(g.survivorManualCrow?.[s.key]&&!w.casting&&!(g.crowOrders?.[s.key]>g.time))return null;
 // Select a forward placement only while a live formation is in sight.
 if(g.runes?.styleOn&&g.enemies.length>1&&(windhawkFields.has(s.key)||s.key==="AG_DESTRUCTIVE_HURRICANE")){
  const key=moveStyle(g);
  if((key==="243,244"&&windhawkFields.has(s.key)||key==="16,216"&&s.key==="AG_DESTRUCTIVE_HURRICANE")&&styleBook[key][2].includes(s.id)){
   const e=g.priorityEnemies(32,448).find(o=>runeLive(o)&&!(o.hiddenUntil>g.time)&&g.survivorCanHit(o)&&adjacent24(g,o,key)&&(!g.walk?.lineClear||g.walk.lineClear(g.player.x,g.player.y,o.x,o.y)));
   if(e&&(key!=="243,244"||!g.runes.mines26?.some(m=>m.owner===g.runes.second&&m.armed>g.time&&Math.hypot(e.x-m.pad.x,e.y-m.pad.y)<=160)))return {kind:"enemy",e,zone26:key};
  }
 }
 if(s.key==="NC_SELFDESTRUCTION")return g.manualDestructUntil>g.time?{kind:"self",e:g.player}:null;
 if(s.key==="NW_TACTICAL_REPOSITIONING"){
  const e=g.priorityEnemies(1,288)[0];
  return e&&Math.hypot(e.x-g.player.x,e.y-g.player.y)>64?{kind:"enemy",e}:null;
 }
 if(s.key==="RL_QD_SHOT"){
  const e=g.quickDraw.e;
  return e&&!e.dead&&!e.removed&&Math.hypot(e.x-g.player.x,e.y-g.player.y)<=320?{kind:"enemy",e}:null;
 }
 if(s.key==="RL_FLICKER")return fourExplosives(g).length?{kind:"self",e:g.player}:null;
 if(s.key==="NC_INFRAREDSCAN")return g.enemiesInRadius(g.player.x,g.player.y,224).some(t=>!t.dead&&!t.removed&&(t.hiddenUntil>g.time||!fourRank(g,t,s.key)&&!survivorEnemyStatusImmune(t)))?{kind:"self",e:g.player}:null;
 if(s.key==="SHC_DANCING_KNIFE"||upperBuff[s.key])return {kind:"self",e:g.player};
 const area=s.target==="Self"?upperCastArea(g,s,r):null;
 if(area){
  const range=area*32*survivorAreaScale(g,w),p=g.player;
  const e=relayPriority(g,w,g.priorityEnemies(Infinity,range*Math.SQRT2+1)).find(t=>!t.dead&&!t.removed&&!(t.hiddenUntil>g.time)&&
   (s.key==="SH_HOWLING_OF_CHUL_HO"?Math.hypot(t.x-p.x,t.y-p.y):Math.max(Math.abs(t.x-p.x),Math.abs(t.y-p.y)))<=range&&(!g.walk?.lineClear||g.walk.lineClear(p.x,p.y,t.x,t.y)));
  return e?{kind:"enemy",e}:null;
 }
 const pickup=g.runes?.actionBeat;
 const carry=pickup&&pickup.other===g.runes.second&&pickupRange[pickup.key];
 const extend=carry&&s.key===carry[0]&&moveStyle(g)===pickup.key&&(!runeLive(pickup.target)&&Math.round(g.time*60)-pickup.last<=360||pickup.followUntil>=g.time)?carry[1]:0;
 const lastMirror=g.runes?.singleShadow&&s.key==="SS_KAGEGEKIRYU"&&runeBy(g,200)?.mirror;
 const reach=Math.max(w.reach(g)+extend,g.runes&&runeSkill(g,s.id)?.id===7?192:0,s.target==="Self"?(survivorRenewalValue(s.area,r)||2)*32*survivorAreaScale(g,w):0);
 if(s.key==="DK_SERVANT_W_DEMOL"){
  const e=servantTargets(g,w,s.key,g.player)[0];
  return e?{kind:"enemy",e}:null;
 }
 if(s.key==="DK_SERVANT_W_PHANTOM"){
  const marks=upperSquare(g,g.player,reach+3*32*survivorAreaScale(g,w)).filter(t=>servantMarked(g,t));
  if(!marks.length)return null;
  const radius=3*32*survivorAreaScale(g,w);
  const e=relayPriority(g,w,g.priorityEnemies(32,reach)).find(t=>!t.dead&&!t.removed&&!(t.hiddenUntil>g.time)&&
   marks.some(m=>Math.max(Math.abs(t.x-m.x),Math.abs(t.y-m.y))<=radius)&&survivorDashLanding(g,t,reach,false));
  return e?{kind:"enemy",e}:null;
 }
 if(s.key==="DK_SERVANT_W_SIGN"){
  const candidates=g.priorityEnemies(32,reach).filter(t=>!t.dead&&!t.removed&&!(t.hiddenUntil>g.time));
  const linked=g.weapons?.some(w=>w.id==="ro_dk_servant_w_phantom"||w.id==="ro_dk_servant_w_demol");
  const e=candidates.find(t=>!servantMarked(g,t))??(!linked&&candidates[0]);
  return e?{kind:"enemy",e}:null;
 }
 // The only live candidate can bypass sorting. Recheck identity and the original strict range.
 const lock=(s.key==="SS_KAGEGEKIRYU"||s.key==="SS_KAGEGISSEN")&&g.runes?.shadowFocus;
 let targets;
 if(lock&&g.enemies?.length===1&&g.enemies[0]===lock&&runeLive(lock)&&shadowStyle(g)){
  const dx=lock.x-g.player.x,dy=lock.y-g.player.y;
  targets=!(lock.hiddenUntil>g.time)&&dx*dx+dy*dy<reach*reach&&g.survivorCanHit(lock)?[lock]:[];
 }
 const e=relayPriority(g,w,targets??g.priorityEnemies(32,reach)).find(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>g.time)&&
   (s.key!=="AT_PRIMAL_CLAW"||!g.runes?.styleOn||moveStyle(g)!=="134,143"||survivorDashLanding(g,e,s.range*32))&&
   (s.druid!==6602||drTerraClear(g,e))&&
   (!upperDashKeys.has(s.key)||survivorDashLanding(g,e,reach,s.key==="SS_SHIMIRU"))&&
   (!s.key.endsWith("_INSIGNIA")||fourEnemyCrest(g,e)!==g.survivorEnemyCrest)&&
   (s.key!=="RL_B_TRAP"||!fourRank(g,e,s.key))&&
   (s.key!=="SU_SV_ROOTTWIST"||doramRootAllowed(e))&&
   (s.key!=="PF_MINDBREAKER"||survivorOriginalMonster(e)?.Race!=="Undead"&&survivorOriginalMonster(e)?.Element!=="Undead")&&
   (s.key!=="AB_SILENTIUM"||survivorLexDivinaTarget(g,e))&&
   (s.key!=="RL_C_MARKER"||!(e.upperEffects?.RL_C_MARKER?.until>g.time))&&
   (s.key!=="AB_ORATIO"||!(e.upperEffects?.AB_ORATIO?.until>g.time))&&
   (s.key!=="AB_VITUPERATUM"||!(e.survivorLexUntil>g.time))&&
   (s.key!=="AB_CLEARANCE"||e.survivorMvpAgiUntil>g.time||e.survivorMvpQuickenUntil>g.time)&&
   (s.key!=="SS_AKUMUKESU"||e.nightmareUntil>g.time)&&
   (!s.control||upperControl[s.key]?.mark||!(e.upperEffects?.[s.key]?.until>g.time)&&!survivorEnemyStatusImmune(e)));
 if(!e&&lastMirror?.relay&&moveStyle(g)==="197,200"&&g.time-lastMirror.last<1.5){
  const enemy=lastMirror.e;
  if(runeLive(enemy)&&g.survivorCanHit(enemy)&&!(enemy.hiddenUntil>g.time)&&
    Math.hypot(enemy.x-g.player.x,enemy.y-g.player.y)<=reach+100&&
    (!g.walk?.lineClear||g.walk.lineClear(g.player.x,g.player.y,enemy.x,enemy.y)))
    return {kind:"enemy",e:enemy};
 }
 return e?(upperPreferSetup(g,w,s.key,e)?null:{kind:"enemy",e}):chainAim(g,w,s);
}
// twRO SU_SPIRITOFLAND #5054. Each timer refreshes independently.
// The two MATK triggers share one state, never additive with each other.
function doramLandTrigger(g,key){
 if(!g.stats.ext?.renewalLoadout?.upperRanks?.ro_su_spiritofland)return;
 const level=upperLevel(g);
 const grant=(id,field,n)=>survivorSetRenewalBuff(g,id,3,stats=>{(stats.ext.upper??={})[field]=n});
 if(key==="SU_SV_ROOTTWIST"||key==="SU_NYANGGRASS")grant("ro_su_spiritofland","landMatk",level);
 else if(key==="SU_SV_STEMSPEAR")grant("ro_su_sv_stemspear","landHaste",1);
 else if(key==="SU_CN_POWDERING")grant("ro_su_cn_powdering","landDodge",Math.floor(level*10/12));
 else if(key==="SU_CN_METEOR")grant("ro_su_cn_meteor","landCounter",1);
}
function doramRootAllowed(e){
 return !e.def?.boss&&!e.def?.t3&&survivorOriginalMonster(e)?.Class!=="Boss"&&!survivorEnemyStatusImmune(e);
}
function upperDebuff(g,e,key,r,duration){
 if(key==="SU_SV_ROOTTWIST"&&!doramRootAllowed(e))return false;
 const data=upperControl[key];
 if(survivorEnemyStatusImmune(e)&&!data.mark)return false;
 if(key==="SP_SOULCURSE"&&ge()>=.2*r)return true;
 if(key==="NC_ANALYZE"&&ge()>=.3+.12*r||key==="PF_MINDBREAKER"&&ge()>=.55+.05*r)return true;
 if(key==="SO_ARRULLO"){
  const m=survivorOriginalMonster(e);
  if(ge()*100<15+5*r+g.stats.int/5+(g.charExp?.jobLevel??1)/5-(m?.Int??0)/6-(m?.Luk??0)/10)upperSleep(g,e,duration);
  else return true;
 }
 if(key==="MI_HARMONIZE")survivorSetRenewalBuff(g,upperId(key),duration,stats=>{
  for(const stat of ["str","agi","vit","int","dex","luk"])stats[stat]=Math.max(1,stats[stat]-5-5*r);
 });
 if(key==="SO_VACUUM_EXTREME"){
  duration=Math.max(0,duration-.05*(survivorOriginalMonster(e)?.Str??0));
  if(!duration)return true;
 }
 if(key==="RL_B_TRAP")duration=9+r;
 if(key==="AB_ORATIO"&&ge()>=.4+.05*r)return true;
 if(key==="AB_VITUPERATUM"){e.survivorLexUntil=g.time+duration;return true}
 if(key==="AB_SILENTIUM")return survivorLexDivina(g,e,r);
 if(key==="AB_CLEARANCE"){
  if(ge()<.6+.08*r){e.survivorMvpAgiUntil=0;e.survivorMvpQuickenUntil=0}
  return true;
 }
 if(key==="SS_AKUMUKESU"){e.nightmareUntil=0;return true;}
 if(/^(WM_|TR_|KO_GENWAKU)/.test(key)){
  duration=upperPerformance(g,e,key,r,duration);
  if(!duration)return true;
 }
 const until=g.time+duration;
 (e.upperEffects??={})[key]={until,r};
 if(key==="SU_SV_ROOTTWIST"){
  const root=e.upperEffects[key];
  for(let i=1;i<=duration;i++)g.schedule(i,()=>{
   if(e.dead||e.removed||e.upperEffects?.[key]!==root||Math.max(Math.abs(e.x-g.player.x),Math.abs(e.y-g.player.y))>32*32)return;
   g.damageEnemy(e,100,{src:upperId(key),part:"技能",element:"neutral",final:true,survivorSecondary:true});
  });
 }
 if(data.root||["NC_MAGNETICFIELD","SO_VACUUM_EXTREME"].includes(key))e.survivorAnkleUntil=Math.max(e.survivorAnkleUntil??0,until);
 if(data.element)e.survivorElementChange={element:data.element,until:Infinity};
 return true;
}
// db/re 1c330583: status.cpp SC_TALISMAN_OF_PROTECTION and skill.cpp UNT_TOTEM_OF_TUTELARY.
function upperSpiritHealing(g){
 if(g.survivorElementalSpirit==="water_guard"&&g.survivorWaterScreenAt!=null&&g.time>=g.survivorWaterScreenAt){
  g.survivorWaterScreenAt=g.time+10;
  g.healPlayer(1000);
 }
 if(g.runeAura)runeAuraTick(g);
 if(g.runeDefense)runeDefenseTick(g);
 if(g.runes)runeTick(g);
 const rank=g.stats?.ext?.upper?.protectionCharmRank,t=g.spiritTotem;
 const x=g.stats?.ext?.upper;
 if(x?.soulUnity&&g.time>=(g.nextUnityHeal??3)){
  g.nextUnityHeal=(g.nextUnityHeal??3)+3;g.healPlayer(150*x.soulUnity);
 }
 const shrimp=x?.freshShrimp||(x?.shrimpParty&&g.stats.ext.renewalLoadout?.upperRanks?.ro_su_freshshrimp);
 if(shrimp&&g.time>=(g.nextShrimpHeal??11-shrimp)){
  const ctx=g.stats.ext.renewalLoadout,w=ctx.mainWeapon;
  const gear=w&&renewalEquippedWeaponStats(survivorWeaponRecords.get(w.itemId),w);
  if(g.shrimpHeal==null){
   const matk=gear?.itemMatk??0,variance=Math.floor(matk*(gear?.weaponLevel??0)/10);
   const over=gear?.overrefine??0;
   const min=twStatusMatk(ctx.level,g.stats)+matk-variance+(over>0?1:0);
   let amount=178+min+Math.floor(ge()*Math.max(0,2*variance+(over>0?over-2:0)));
   if(x.seaPower)amount+=Math.floor(amount/10);
   if(x.seaHeal>.1)amount+=Math.floor(amount/5);
   g.shrimpHeal=amount*(x.seaSpirit?2:1);
  }
  g.nextShrimpHeal=(g.nextShrimpHeal??11-shrimp)+11-shrimp;g.healPlayer(g.shrimpHeal);
 }
 if(!rank&&!t)return;
 const ctx=g.stats.ext.renewalLoadout,mastery=ctx.upperRanks?.ro_soa_talisman_mastery??0;
 const crt=ctx.traitValues?.CRT??0,lv=upperLevel(g);
 if(rank&&g.time>=(g.nextProtectionHeal??.1)){
  g.nextProtectionHeal=(g.nextProtectionHeal??.1)+3;
  g.healPlayer(Math.floor((500+50*mastery)*rank*lv/100)+Math.floor(Math.floor((lv+g.stats.int)/5)*30*crt/100));
 }
 if(t&&g.time>=t.next&&t.next<=t.until){
  t.next+=2;
  const inside=Math.max(Math.abs(t.x-g.player.x),Math.abs(t.y-g.player.y))<16*[0,2,2,3,3,4][t.r];
  if(g.runes&&runeBy(g,114)){
   t.misses=inside?0:(t.misses??0)+1;
   if(t.misses===2){t.x=g.player.x;t.y=g.player.y;t.misses=0}
  }
  if(inside||t.x===g.player.x&&t.y===g.player.y)
   upperRuneHeal(g,114,(500+(500+50*mastery+5*crt)*t.r)*Math.floor(lv/100));
 }
 if(t&&g.time>=t.until)g.spiritTotem=null;
}
function upperIncoming(game,enemy,damage,magic,normal,ranged,weapon,element){
 if(magic&&game.stats.ext?.upper?.prestigeDodge&&ge()*100<game.stats.ext.upper.prestigeDodge)return 0;
 if(enemy?.runeKind===0&&game.runes){const ready=runeStates(game).find(r=>r.guard);if(ready){ready.guard=false;damage*=.75}}
 if(!magic&&weapon&&game.drStomp?.until>game.time)damage*=1-.03*game.drStomp.rank;
 if(game.stats.ext?.upper?.druid)damage=drDefend(game.stats.ext.upper.druid,damage,element);
 const buffs=game.stats.ext?.upper;
 if(weapon&&ranged&&buffs?.neutralBarrier&&game.stats.ext.madoActive)return 0;
 if(game.PF_FOGWALL&&fourInside(game,game.PF_FOGWALL,game.player,80,48))damage*=normal?(ranged&&weapon?.25:1):.75;
 if(weapon&&!ranged&&damage>0&&(game.fourWall||game.firstAidWall)){
  const wall=fourSafetyWallAtPlayer(game);
  if(wall){wall.hits--;wall.hp-=damage;return 0}
 }
 if(weapon&&buffs?.researchFE&&["Earth","Fire"].includes(survivorOriginalMonster(enemy)?.Element))damage=Math.max(0,damage-10*buffs.researchFE);
 const axe=game.stats.ext?.upper?.twoAxe;
 if(axe&&game.stats.ext.renewalLoadout?.weaponType==="2hAxe"){
  const size=survivorOriginalMonster(enemy)?.Size;
  const reduction=size==="Small"?axe:({Medium:[2,3,5,6,8,9,11,12,14,15],Large:[3,5,7,9,10,12,13,15,16,18]})[size]?.[axe-1]??0;
  damage=Math.floor(damage*(100-reduction)/100);
 }
 if(damage>0&&game.stats.ext?.upper?.calm&&ge()<.4)return 0;
 if(damage>0){
  const ctx=game.stats.ext?.renewalLoadout;
  // TW card 4363 casts Lv.1. Resolve both sources before applying a single buff.
  const cardLevel=(ctx?.cardIds?.includes(4363)&&ge()<.05||ctx?.cardSpecial?.sealedAssumptio&&ge()<ctx.cardSpecial.sealedAssumptio/1000)?1:0;
  const level=ctx?.capsuleProcs?.resonanceTarot&&ge()<.02?3:cardLevel;
  if(level&&!(game.stats.ext?.upper?.assumptio>=level)){
   const skill=survivorRenewal.ro_hp_assumptio;
   survivorSetRenewalBuff(game,"gear_assumptio",upperDuration(skill,level),stats=>{
    const x=stats.ext.upper??={};x.assumptio=Math.max(x.assumptio??0,level);
   });
  }
 }
 if(damage>0&&enemy&&!enemy.dead&&game.stats.ext?.renewalLoadout?.capsuleProcs?.resonanceTarot&&ge()<.02&&!survivorEnemyStatusImmune(enemy))
  game.schedule(.01,()=>{if(!enemy.dead&&!enemy.removed)upperTarot(game,enemy,5);});
 if(damage>0&&game.shadowBlocks>0&&upperActive(game,"KG_KAGEMUSYA")){
  if(--game.shadowBlocks===0){game.survivorRenewalBuffs.delete("ro_kg_kagemusya");game.recomputeStats();}
 }
 if(game.survivorRunes?.has(12728)&&!magic&&!ranged)damage*=.5;
 const x=game.stats.ext?.upper;
 if(!x)return damage;
 if(weapon&&!ranged&&x.blocking&&ge()<(10+2*x.blocking)/100){upperPush(game,"weaponCounter",1,10);return 0;}
 if(magic&&x.magicDodge&&ge()<x.magicDodge/100)return 0;
 if(!magic&&damage>0&&enemy&&!enemy.dead&&!enemy.removed&&(ranged?x.lightningWalk:weapon&&x.elbow)){
  const key=ranged?"SR_LIGHTNINGWALK":"SR_CRESCENTELBOW",id=upperId(key);
  const r=ranged?x.lightningWalk:x.elbow;
  if(upperActive(game,key)&&ge()*100<(ranged?40:50)+5*r+Math.floor((game.charExp?.jobLevel??1)/2)){
   game.survivorRenewalBuffs.delete(id);
   game.buffs?.delete("ro_"+id);
   game.recomputeStats();
   const p=game.player;
   if(ranged){
    const dx=p.x-enemy.x,dy=p.y-enemy.y,d=Math.hypot(dx,dy);
    if(d>32){
     const tx=enemy.x+dx*32/d,ty=enemy.y+dy*32/d,w=game.walk;
     if(!w||w.walkable(tx,ty)&&w.lineClear(p.x,p.y,enemy.x,enemy.y)){p.x=tx;p.y=ty}
    }
    return 0;
   }
   const ratio=Math.min(5000,Math.floor(Math.floor(enemy.hp/100)*r*upperLevel(game)/125));
   const counter=Math.floor(game.stats.atk*ratio/100)+Math.floor(damage*(10+2*r)/10);
   if(!survivorEnemyStatusImmune(enemy))game.applyStatus?.(enemy,{src:id,knock:224,fromX:p.x,fromY:p.y});
   game.damageEnemy(enemy,counter,{src:id,part:"反擊",final:true,survivorSecondary:true});
   game.hp=Math.max(1,game.hp-Math.floor(counter/10));
  }
 }
 let raw=damage;
 const m=enemy&&survivorOriginalMonster(enemy);
 if(x.willFaith&&game.stats.ext.renewalLoadout?.weaponType==="Knuckle"&&["Undead","Demon"].includes(m?.Race))raw*=1-x.willFaith/100;
 if(x.ranger&&["Brute","Fish","Plant"].includes(m?.Race))raw=Math.max(0,raw-x.ranger);
 if(x.twoHand&&["2hSword","2hSpear","2hAxe"].includes(game.stats.ext.renewalLoadout?.weaponType))raw*=1-upperSizeRate("DK_TWOHANDDEF",x.twoHand,m)/100;
 if(x.holy&&["dark","undead"].includes(element?.toLowerCase?.()))raw*=1-(5+2*x.holy)/100;
 if(game.foxtailGuardUntil>game.time&&enemy&&!enemy.def?.boss&&m?.Class!=="Boss"&&!m?.Modes?.Mvp)raw*=.85;
 if(x.stoop)raw=Math.floor(raw/10);
 if(game.tunaShield?.until>game.time&&game.tunaShield.hp>0&&raw>0){
  const used=Math.min(raw,game.tunaShield.hp);
  raw-=used;game.tunaShield.hp-=used;
 }
 if(game.platinumShield>0&&raw>0){
  const absorb=Math.min(game.platinumShield,raw);
  raw-=absorb;game.platinumShield-=absorb;
 }
 if(weapon&&game.upperBarrier>0&&upperActive(game,"IG_GUARDIAN_SHIELD")){
  const blocked=Math.min(raw,game.upperBarrier);
  const rune=game.runes&&runeBy(game,13);
  if(rune?.id===13&&rune.shield>0&&blocked>0){
   runeProtection(game,rune,blocked);
   const quarter=rune.shield/4;
   const count=Math.ceil(game.upperBarrier/quarter)-Math.ceil((game.upperBarrier-blocked)/quarter);
   const prev=rune.lastDirect;
   if(prev&&count)runeShockwaves(game,rune,enemy,prev.src,prev.raw,count);
   else rune.pending=(rune.pending??0)+count;
  }
  game.upperBarrier-=blocked;raw-=blocked;
 }
 if(raw>0&&x.landCounter&&(magic||ranged&&weapon)&&enemy&&!enemy.dead&&!enemy.removed){
  // Check the final target again after damage resolution. No recursive cast
  // through the action queue or interaction with the manually carried skill.
  const id="ro_su_sv_stemspear",r=game.stats.ext.renewalLoadout.upperRanks[id]||1;
  game.schedule(.01,()=>{
   if(game.player.dead||game.hp<=0||enemy.dead||enemy.removed)return;
   upperStrike(game,{id,mod:shadowBasicMod},survivorRenewal[id],r,[enemy],enemy,0,enemy);
   doramLandTrigger(game,"SU_SV_STEMSPEAR");
  });
 }
 return raw;
}
function upperScarPhysical(g,h){
 return !h.final&&(h.survivorAttackKind==="weapon"||h.src&&h.src===g.basicAttack&&!h.part);
}
function upperShadowScar(g,e,h,damage,random=ge){
 const chance=g.stats.ext?.upper?.enchantingShadow;
 if(!chance||damage<=0||e.dead||e.removed||!upperScarPhysical(g,h)||random()*100>=chance)return;
 const layers=e.shadowScar?.until>g.time?e.shadowScar.layers:0;
 e.shadowScar={layers:Math.min(10,layers+1),until:g.time+15};
}
function upperOutgoing(g,e,h,amount){
 const xSpirit=g.stats?.ext?.upper;
 if(xSpirit?.soulHarvest&&ge()<.1+.05*xSpirit.soulHarvest){
  const pool=upperSpiritEnergy(g);pool.count=Math.min(pool.count+1,5+(xSpirit.soulCapacity??0));
 }
 if(e.upperEffects?.SP_SOULCURSE?.until>g.time&&h.element?.toLowerCase()==="dark")amount*=e.def?.boss||survivorOriginalMonster(e)?.Class==="Boss"?1.2:2;
 if(e.rushQuakeUntil>g.time&&upperScarPhysical(g,h))amount+=Math.floor(amount*.5);
 if(e.shadowScar?.until>g.time&&upperScarPhysical(g,h))amount+=Math.floor(amount*3*e.shadowScar.layers/100);
 if(h.element?.toLowerCase()==="holy"&&e.upperEffects?.AB_ORATIO?.until>g.time)amount*=1+.02*e.upperEffects.AB_ORATIO.r;
 if(e.deepSleepUntil>g.time)amount*=1.5;
 if(h.src==="desperado"&&g.fallenUntil>g.time)amount*=2;
 if(e.upperEffects?.PF_SPIDERWEB?.until>g.time&&h.element?.toLowerCase()==="fire"){amount*=2;delete e.upperEffects.PF_SPIDERWEB}
 if(h.src&&h.src===g.basicAttack&&!h.part&&!h.survivorSecondary)amount*=1+survivorPhysicalRatioBonus(g.stats.ext)/100;
 if(g.stats.ext?.newPoison&&survivorCoatedMelee(g,h))amount+=Math.floor(amount*.1);
 if(g.survivorRunes&&h.src===g.basicAttack&&survivorCoatedMelee(g,h))amount=survivorRuneBasic(g,amount);
 if(h.survivorAttackKind==="magic"&&h.element?.toLowerCase()==="ghost")amount*=1+.4*survivorTelekinesis(g);
 const x=g.stats.ext?.upper,k=survivorRenewal[h.src]?.key??"";
 if(x){
  const w=g.stats.ext.renewalLoadout?.weaponType,m=survivorOriginalMonster(e);
  if(h.survivorAttackKind==="magic"){
   if(x.humming)amount*=1+(4*x.humming+Math.min(15,3*(x.lesson??0)))/100;

  }
  const basic=h.src===g.basicAttack&&!h.part&&!h.survivorSecondary,physical=h.survivorAttackKind==="weapon"||basic;
  if(physical){
   if(x.willFaith&&w==="Knuckle"&&["Undead","Demon"].includes(m?.Race))amount*=1+(2+x.willFaith)/100;
   if(x.ranger&&["Brute","Fish","Plant"].includes(m?.Race))amount+=x.ranger;
   if(x.fang&&["RA_WUGBITE","RA_WUGSTRIKE","RA_WUGDASH"].includes(k))amount+=x.fang;
   if(basic&&!survivorPhysicalRanged(h.src)){
    if(x.vigor)amount*=2+x.vigor*(["Angel","DemiHuman"].includes(m?.Race)?.25:.15);
    if(x.blade&&m){
     const def=survivorEffectiveMonsterStats(g,e,m);
     amount+=Math.max(0,Math.floor((100+20*x.blade)*upperLevel(g)/150)+g.stats.int+g.stats.matk-def.hardMdef-def.softMdef);
    }
   }
  }
  if(x.gale&&k==="WH_CRESCIVE_BOLT")amount*=1.2;
  if(x.gale&&["WH_GALESTORM","WH_CRESCIVE_BOLT"].includes(k)&&["Brute","Fish"].includes(m?.Race))amount*=1.5;
  if(h.src===g.basicAttack&&!h.part&&g.upperNext&&x.next)amount*=upperExceed(g,x.next/100);
 }
 if(e.upperOil?.until>g.time&&!h.final&&h.survivorAttackKind!=="magic"&&
    (h.survivorWeaponRange==="ranged"||h.src===g.basicAttack&&!h.part&&survivorPhysicalRanged(h.src)))
   amount+=Math.floor(amount*3*e.upperOil.rank/100);
 const wound=e.upperCrow;
 if(wound?.until>g.time&&!h.final&&h.survivorAttackKind!=="magic"&&
    (h.survivorWeaponRange==="melee"||h.src===g.basicAttack&&!h.part&&!survivorPhysicalRanged(h.src))){
  const mob=survivorOriginalMonster(e);
  const boss=e.def?.boss||mob?.Class==="Boss"||mob?.Modes?.Mvp;
  amount+=Math.floor(amount*wound.rank*(boss?15:30)/100);
 }
 return amount;
}
// rAthena SC_ABYSSFORCEWEAPON starts with five orbs. Regeneration
// runs independently of attack speed and never banks time at the cap.
// Trigger-only spells use the attack which drives them. No independent
// cast gate: ASPD already controls roll cadence. Never forward hit flags.
function shadowBasicMod(g){
 const m=g.weapons?.find(w=>w.id===g.basicAttack)?.mod?.(g)??{};
 return {dmg:m.dmg??0,area:m.area??0,cd:m.cd??0,hit:{}};
}
function upperSpendAbyssOrb(g,rank,random=ge){
 const interval=3-.5*rank;
 const pool=g.abyssPool??={count:5,next:g.time+interval};
 if(g.time>=pool.next){
  const ticks=1+Math.floor((g.time-pool.next)/interval);
  if(pool.count<5&&g.fxLayer)survivorOptionalImpact(g,g.player,survivorVariantArt("ABC_FROM_THE_ABYSS")?.create);
  pool.count=Math.min(5,pool.count+ticks);
  pool.next+=ticks*interval;
 }
 if(!pool.count||random()>=.25)return false;
 pool.count--;
 if(g.fxLayer)survivorOptionalImpact(g,g.player,survivorVariantArt("ABC_FROM_THE_ABYSS")?.die);
 return true;
}
function upperFrontierProc(g,e,gear,proc,random=ge){
 if(gear?.servantSword&&random()<.08)upperSummon(g,"DK_SERVANTWEAPON",5,proc,e);
 if(gear?.frontierDagger&&random()<.08){
  if(g.fxRoom?.())coffeePlayImpact(g,e,"str_abc_from_the_abyss_0");
  upperSummon(g,"ABC_FROM_THE_ABYSS",5,proc);
 }
 if(gear?.slayerBonus&&upperActive(g,"ABC_ABYSS_SLAYER")&&random()<.08){
  const id="ro_abc_abyss_flame",s=survivorRenewal[id];
  const w={id,mod:shadowBasicMod};
  const radius=survivorRenewalValue(s.area,5)*32*survivorAreaScale(g,w);
  if(g.fxRoom?.())coffeePlayImpact(g,e,"str_abc_abyss_flame_0");
  upperStrike(g,w,s,5,g.enemiesInRadius(e.x,e.y,radius),{x:e.x,y:e.y},radius,e);
 }
}
function upperFollowUp(g,e,h,damage,beforeReduction=damage){
 if(h.src==="ro_dr_hunger"&&damage>0)g.healPlayer(Math.floor(damage*Math.ceil((g.stats.ext.renewalLoadout?.upperRanks?.ro_dr_hunger??0)/2)/100));
 if(g.stats.ext?.upper?.enchantingShadow)upperShadowScar(g,e,h,damage);
 const melt=g.stats.ext?.upper?.meltdown;
 if(melt&&damage>0&&(h.survivorAttackKind==="weapon"||h.src===g.basicAttack)&&!survivorEnemyStatusImmune(e)){
  if(ge()<melt/100)(e.upperEffects??={}).fourWeapon={r:1,until:g.time+75};
  if(ge()<.007*melt)(e.upperEffects??={}).fourArmor={r:1,until:g.time+75};
 }
 survivorDeadlyPoison(g,e,h,damage);
 if(g.loadout?.survivorConsumables)survivorItemHit(g,e,h,damage);
 const x=g.stats.ext?.upper??{};
 const gear=g.stats.ext?.renewalLoadout?.capsuleProcs;
 if((!g.stats.ext?.upper&&!gear?.frontierDagger&&!gear?.servantSword)||h.src!==g.basicAttack||h.part||h.final||h.survivorSecondary||!(damage>0))return;
 g.upperNext=false;
 const ranged=survivorPhysicalRanged(h.src);
 if(!ranged&&x.vigor){
  const hp=g.hp;
  g.hp=Math.max(1,hp-(110-10*x.vigor));
  if(g.runes)runeBloodShadow(g,e,g.hp<hp);
 }
 if(e.dead)return;
 const proc=(key,ratio,magic=false,element="neutral",numbers,orbCast)=>{
  if(!(ratio>0)||e.dead)return;
  const abyss=key==="ABC_FROM_THE_ABYSS", bonus=abyss?shadowBasicMod(g).dmg:0;
  const value=Math.max(1,Math.round((magic?g.stats.matk:g.stats.atk)*ratio/100*(1+bonus)));
  let targets=abyss?new Set([e,...g.enemiesInRadius(e.x,e.y,orbCast?.radius??144*survivorAreaScale(g,{mod:shadowBasicMod}))]):[e];
  if(orbCast)targets=runeTargets(g,orbCast,[...targets],++orbCast.index);
  let primaryDamage;
  for(const t of targets)if(!t.dead&&!t.removed&&(t===e||!g.walk?.lineClear||g.walk.lineClear(e.x,e.y,t.x,t.y))){
   const dealt=g.damageEnemy(t,value,{src:upperId(key),part:"技能追擊",survivorNumbers:numbers,survivorFollowNumbers:!!numbers,element,survivorAttackKind:magic?"magic":"weapon",survivorSecondary:true,
    ...(orbCast?{runeCast:orbCast,runeIndex:orbCast.index,runeOrb:true}:{}),
    ...(key==="ABC_FROM_THE_ABYSS"?survivorMagicComponents(ratio/100,bonus):{})});
   if(t===e)primaryDamage=dealt;
  }
  return primaryDamage;
 };
 if(x.launcher){
  const n=x.launcher;
  for(const [key,chance] of [["NW_GRENADES_DROPPING",n===5?3:0],["NW_HASTY_FIRE_IN_THE_HOLE",n>=3?2*n-3:0],["NW_BASIC_GRENADE",5+n]]){
   const id=upperId(key),rank=g.stats.ext.renewalLoadout?.upperRanks?.[id];
   if(!chance||!rank||e.dead||ge()*100>=chance)continue;
   const skill=survivorRenewal[id],w={id,mod:shadowBasicMod};
   const radius=survivorRenewalValue(skill.area,rank)*32*survivorAreaScale(g,w);
   upperStrike(g,w,skill,rank,g.enemiesInRadius(e.x,e.y,radius),e,radius,e);
  }
 }
 if(x.integration&&(g.runes?runeRoll(g,28,.25):ge()<.25)){
  if(g.runes&&runeBy(g,28))runeBy(g,28).integration=true;
  const selected=spiritElements.indexOf(g.survivorIntegration),index=selected>=0&&selected<x.integration?selected:0;
  bioElementalBolt(g,e,index,x.integration);
  if(gear?.bio?.id===540153&&x.integration>=5){
   if((index===0||index===2)&&ge()<.4)bioElementalBolt(g,e,index+1,5);
   if(index===4&&g.stats.ext.renewalLoadout.upperRanks?.ro_so_psychic_wave>=5&&ge()<.5){
    const s=survivorRenewal.ro_so_psychic_wave,w={id:"ro_so_psychic_wave",mod:shadowBasicMod};
    const radius=survivorRenewalValue(s.area,5)*32*survivorAreaScale(g,w);
    upperStrike(g,w,s,5,g.enemiesInRadius(e.x,e.y,radius),e,radius,e);
   }
  }
 }
 if(x.duple&&!ranged&&h.survivorRightLanded!==false){
  const rate=.10+.02*x.duple;
  if(g.runes&&runeBy(g,52)){
   if(ge()<.3)proc("AB_DUPLELIGHT",.6*(150+15*x.duple),false,h.element);
   if(ge()<.3)proc("AB_DUPLELIGHT",.6*(400+40*x.duple),true,"neutral");
  }
  if(g.runes?runeRoll(g,52,rate):ge()<rate)proc("AB_DUPLELIGHT",150+15*x.duple,false,h.element);
  if(ge()<rate)proc("AB_DUPLELIGHT",400+40*x.duple,true,"neutral");
  const ctx=g.stats.ext.renewalLoadout,book=ctx.capsuleProcs?.judgementBook,r=Math.max(ctx.upperRanks?.ro_cd_petitio??0,book?4:0);
  if(r&&["Mace","2hMace","Book"].includes(ctx.weaponType)&&ge()<(book?.5:.2)){
   const s=survivorRenewal.ro_cd_petitio,w={id:s.id,mod:shadowBasicMod},radius=survivorRenewalValue(s.area,r)*32*survivorAreaScale(g,w);
   upperStrike(g,w,s,r,g.enemiesInRadius(e.x,e.y,radius),e,radius,e);
  }
 }
 if(!(g.runes&&liftBlocked(g,h))&&!ranged&&h.survivorRightLanded!==false&&!h.survivorEquipmentProc&&!h.survivorFireExtra)upperFrontierProc(g,e,gear,proc);
 survivorShadowProc(g,e,h,damage);
 if(x.breeze&&g.stats.ext.renewalLoadout.weaponType==="Bow"){
  const n=ge()*100;
  let extra=0,threshold=0;
  for(let count=Math.max(2,x.breeze)-1;count>0;count--){
   threshold+=[0,12,9,6,3][count];
   if(n<threshold){extra=count;break}
  }
  if(g.runes&&runeBy(g,35)){
   const a=runeBy(g,35);
   if(a.p.includes("穩")&&!extra&&(a.misses=(a.misses??0)+1)>=5){
    a.misses=0;
    const roll=ge()*100;
    let cutoff=0;
    for(let j=Math.max(2,x.breeze)-1;j>0;j--)if(roll<(cutoff+=[0,12,9,6,3][j])){extra=j;break}
   }
   if(extra){a.misses=0;if(runeCollect(a,3))for(let arrow=0;arrow<3;arrow++)runeRepeat(g,a,e,upperId("RA_FEARBREEZE"),beforeReduction*.7,.01+arrow*.04)}
  }
  for(let i=0;i<extra;i++)g.schedule(.09*(i+1),()=>{if(!e.dead&&!e.removed)g.damageEnemy(e,beforeReduction,{src:upperId("RA_FEARBREEZE"),part:"連射",final:true,survivorSecondary:true})});
 }
 if(!ranged&&x.servant&&!(g.upperSwordAt>g.time)){
  g.upperSwordAt=g.time+3-.5*x.servant;upperSummon(g,"DK_SERVANTWEAPON",x.servant,proc,e);
 }
 if(x.abyss&&h.survivorRightLanded!==false&&!h.survivorEquipmentProc&&!h.survivorFireExtra){
  const orb=upperSpendAbyssOrb(g,x.abyss);
  // rAthena battle.cpp SC_ABYSSFORCEWEAPON. The two rolls are independent.
  upperAutoSquare(g,e);
  if(!orb)return;
  if(g.fxRoom?.())coffeePlayImpact(g,e,"str_abc_from_the_abyss_0");
  const weapon={id:"ro_abc_from_the_abyss",mod:shadowBasicMod};
  const orbCast=g.runes&&runeFor(g,weapon.id)?{weapon,primary:e,index:-1,total:5,rank:x.abyss,
   center:{x:e.x,y:e.y},radius:144*survivorAreaScale(g,weapon)}:null;
  upperSummon(g,"ABC_FROM_THE_ABYSS",x.abyss,(...args)=>proc(...args,orbCast));
 }
}
function upperAutoSquare(g,e,random=ge){
 const id="ro_abc_abyss_square";
 const rank=g.stats.ext.renewalLoadout?.upperRanks?.[id]??0;
 if(!rank||random()>=.20)return false;
 const skill=survivorRenewal[id],center={x:e.x,y:e.y};
 const w={id,mod:shadowBasicMod,reach:()=>skill.range*32};
 const scale=survivorAreaScale(g,w),radius=skill.area*32*scale;
 const targets=g.enemiesInRadius(center.x,center.y,radius);
 archFieldEffect(g,center,skill,rank,survivorUpperArt(skill),scale);
 // No cast gate or timer changes for the separately triggered field.
 upperStrike(g,w,skill,rank,targets,center,radius,e);
 return true;
}
function upperLevel(g){return g.charExp?.level??g.stats.ext.renewalLoadout?.level??1}
function upperSummon(g,key,r,proc,target){
 const ctx=g.stats.ext.renewalLoadout,magic=key==="ABC_FROM_THE_ABYSS";
 const ratio=((magic?150+650*r:600+850*r)+5*(ctx.traitValues?.[magic?"SPL":"POW"]??0))*upperLevel(g)/100;
 const numbers=new WeakMap();
 const strike=()=>{
  const dealt=proc(key,ratio,magic,magic?"neutral":survivorEndowedWeaponElement(g,"neutral"),numbers);
  if(target&&g.fxLayer&&dealt>0)
   survivorOptionalImpact(g,target,survivorVariantArt(key)?.hit);
 };
 strike();
 for(let i=1;i<survivorUpperData[key].hits;i++)g.schedule(.09*i,strike);
}
function upperExceed(g,r){
 const ctx=g.stats.ext.renewalLoadout,item=survivorOriginalEquipment[ctx.mainWeapon?.itemId];
 return 1+r+(g.charExp?.jobLevel??1)/10+(item?.WeaponLevel??0)*(item?.Weight??0)/10*upperLevel(g)/10000;
}
function upperBreath(g,r){
 const ctx=g.stats.ext.renewalLoadout;
 const training=g.loadout.survivorPassiveRanks?.ro_rk_dragontraining??0;
 // Solo has no consumable SP pool. Avoid applying P.ATK and Dragon Training twice.
 const patk=1+(ctx.traits?.patk??0)/100;
 return (Math.floor(survivorSkillCurrentHp(g)/50)+Math.floor(((g.sp??g.stats.maxSp??survivorDamageSp.dragon)+(g.stats.ext?.renewalLoadout?.formulaSp??0))/4))*r*upperLevel(g)/100*
  Math.floor((90+10*training+(ctx.traitValues?.POW??0)/5)*patk)/(100*patk);
}
function survivorGrandJudgement(g){return upperActive(g,"IG_GRAND_JUDGEMENT")||upperStacks(g,"IG_GRAND_JUDGEMENT")>0}
const nightAimSkills=new Set(["NW_MAGAZINE_FOR_ONE","NW_THE_VIGILANTE_AT_NIGHT","NW_ONLY_ONE_BULLET","NW_SPIRAL_SHOOTING","NW_WILD_FIRE"]);
function nightAimCount(g){
 return upperActive(g,"NW_INTENSIVE_AIM")?10:0;
}
function upperProfile(g,s,r,race="",near=false,second=false,splash=false){
 if(s.druid)return drProfile(g,s,r);
 const ctx=g.stats.ext.renewalLoadout,wp=ctx.weaponType,k=s.key;
 const active=key=>upperActive(g,key)||upperStacks(g,key)>0;
 const aura=active("DK_DRAGONIC_AURA"),grand=survivorGrandJudgement(g),shadow=active("SHC_SHADOW_EXCEED"),chase=active("ABC_HIT_AND_SLIDING");
 const spirit=g.survivorElementalSpirit?.replace(/_guard$/,""),stomp=active("MT_AXE_STOMP"),aim=nightAimSkills.has(k)?nightAimCount(g):0;
 const hidden=active("NW_HIDDEN_CARD");
 const plant=race==="Plant"||race==="Insect",human=race==="DemiHuman",angel=race==="Angel";
 let hits=survivorRenewalValue(s.hits,r,1),profile=upperAttack[k]??upperFuture285[k],ranged=s.ranged;
 if(k==="SOA_TALISMAN_OF_FOUR_BEARING_GOD")hits=1+(upperStacks(g,"directionsCircle")?4:upperStacks(g,"directions"));
 if(k==="CD_PUNITIO"||k==="CD_PETITIO")ranged=wp==="Mace"||wp==="2hMace";
 const climax=g.stats.ext?.upper?.climax;
 if(climax){
  if(k==="AG_ROCK_DOWN"||k==="AG_STORM_CANNON")profile=[0,1850,5];
  if(k==="AG_FROZEN_SLASH")profile=[600,1300,5];
  if(k==="AG_CRYSTAL_IMPACT"&&climax===2)hits=3;
  if(archRandomField(k))hits=archDropRounds(s,r)*(archDoubleDrop(k,climax)?2:1);
 }
 switch(k){
  case "AG_ASTRAL_STRIKE":if(race==="Undead"||race==="Dragon")profile=[700,2750,3];break;
  case "IQ_MASSIVE_F_BLASTER":if(race==="Brute"||race==="Demon")profile=[0,2650,30];break;
  case "IQ_BLAZING_FLAME_BLAST":if(g.massiveFlameUntil>g.time)profile=[3500,4200,8];break;
  // twRO 5344/5345, forum.gamer.com.tw/Co.php?bsn=4212&sn=2911072.
  // Keep the original stat and cart terms. Only Cart Cannon adds a real hit.
  case "GN_CART_TORNADO":if(active("BO_WOODENWARRIOR"))profile=[0,400];break;
  case "GN_CARTCANNON":if(active("BO_WOODENWARRIOR"))hits=2;break;
  case "GN_SPORE_EXPLOSION":if(active("BO_WOODEN_FAIRY"))profile=[400,500];break;
  case "BO_EXPLOSIVE_POWDER":if(upperActive(g,"BO_RESEARCHREPORT")){hits=5;profile=[500,750,10]}break;
  case "BO_MAYHEMIC_THORNS":if(upperActive(g,"BO_RESEARCHREPORT")){hits=4;profile=[400,340,10]}break;
  case "BO_DUST_EXPLOSION":if(upperActive(g,"BO_RESEARCHREPORT"))profile=[550,830,1];break;
  case "BO_ACIDIFIED_ZONE_FIRE":case "BO_ACIDIFIED_ZONE_GROUND":case "BO_ACIDIFIED_ZONE_WIND":case "BO_ACIDIFIED_ZONE_WATER":
   if(upperActive(g,"BO_RESEARCHREPORT"))profile=[0,600,race==="Formless"||race==="Plant"?13.5:9];
   break;
  case "RK_WINDCUTTER":hits=wp==="2hSword"?2:1;ranged=wp?.includes("Spear");break;
  case "RK_HUNDREDSPEAR":if(aura)profile=[700,350];break;
  case "DK_DRAGONIC_AURA":if(human||angel)profile=[0,3800,10];break;
  case "DK_DRAGONIC_PIERCE":if(aura)profile=[1100,780,10];break;
  case "DK_HACKANDSLASHER":ranged=wp?.includes("Spear");break;
  case "LG_CANNONSPEAR":if(grand)profile=[0,200];break;
  case "LG_BANISHINGPOINT":if(grand)profile=[0,180];break;
  case "LG_OVERBRAND":if(active("LG_MOONSLASHER"))profile=[0,500];break;
  case "IG_GRAND_JUDGEMENT":if(plant)profile=[350,1650,10];break;
  case "IG_JUDGEMENT_CROSS":if(plant)profile=[0,2100,10];break;
  case "IG_CROSS_RAIN":if(active("IG_HOLY_SHIELD"))profile=[0,650,7];break;
  case "IG_RADIANT_SPEAR":if(grand){profile=[3500,1400,7];hits=-3}break;
  case "IG_IMPERIAL_CROSS":if(grand)profile=[1750,1650,8];break;
  case "RA_ARROWSTORM":if(active("RA_FEARBREEZE"))profile=[200,250];break;
  case "RA_AIMEDBOLT":if(active("RA_FEARBREEZE"))profile=[550,60];break;
  case "SHC_SAVAGE_IMPACT":hits=3;if(shadow)profile=[0,160,7];break;
  case "SHC_ETERNAL_SLASH":hits=1+(g.runes&&runeBy(g,64)&&g.upperStacks?.slash?.until<=g.time&&g.upperStacks.slash.until+1>g.time?Math.min(3,g.upperStacks.slash.count):upperStacks(g,"slash"));if(shadow)profile=[0,420,3];break;
  case "SHC_FATAL_SHADOW_CROW":if(human||race==="Dragon")profile=[0,1450,10];break;
  case "SHC_CROSS_SLASH":if(shadow)profile=[0,360,7];break;
  case "SHC_IMPACT_CRATER":hits=Math.max(1,upperStacks(g,"spin"));break;
  case "SC_FATALMENACE":hits=wp==="Dagger"?2:1;if(active("ABC_ABYSS_DAGGER"))profile=[0,150];break;
  case "ABC_ABYSS_FLAME":if(splash){profile=[0,820,7];hits=3}break;
  case "ABC_ABYSS_SQUARE":if(near)hits=20;break;
  case "ABC_ABYSS_STRIKE":if(angel||race==="Demon")profile=[0,2850,10];break;
  case "ABC_UNLUCKY_RUSH":if(chase)profile=[100,2800,5];break;
  case "ABC_CHASING_BREAK":if(chase){profile=[1750,500,7];hits=7}break;
  case "ABC_CHASING_SHOT":if(chase){profile=[2000,850,10];hits=3}break;
  case "ABC_CHAIN_REACTION_SHOT":if(second)profile=[950,2650,15];break;
  case "ABC_HIT_AND_SLIDING":if(wp==="Bow"){profile=[0,3500,3];ranged=true}break;
  case "MT_RUSH_QUAKE":if(race==="Formless"||race==="Insect")profile=[0,3750,10];break;
  case "MT_AXE_STOMP":hits=wp==="2hAxe"?3:1;break;
  case "MT_RUSH_STRIKE":hits=1;break;
  case "MT_OVERDRIVE_PROTOCAL":hits=active("MT_SUMMON_ABR_DUAL_CANNON")?4:2;break;
  case "NC_BOOSTKNUCKLE":case "NC_VULCANARM":case "NC_ARMSCANNON":
   if(active("MT_SUMMON_ABR_DUAL_CANNON"))hits=2;
   break;
  case "MT_MIGHTY_SMASH":if(stomp){hits=7;profile=[100,240,10]}break;
  case "MT_POWERFUL_SWING":if(stomp)profile=[400,980,1];break;
  case "NC_AXETORNADO":if(stomp)profile=[230,250];break;
  case "SO_VARETYR_SPEAR":hits=-3;break;
  case "EM_PSYCHIC_STREAM":hits=-5;break;
  case "EM_ELEMENTAL_BUSTER":hits=-3;if(race==="Formless"||race==="Dragon")profile=[550,2800,10];break;
  case "EM_DIAMOND_STORM":case "EM_TERRA_DRIVE":if(spirit===(k==="EM_DIAMOND_STORM"?"high_water":"high_earth"))profile=[8100,2700,7];break;
  case "EM_CONFLAGRATION":case "EM_LIGHTNING_LAND":case "EM_VENOM_SWAMP":if(spirit==="high_"+({EM_CONFLAGRATION:"fire",EM_LIGHTNING_LAND:"wind",EM_VENOM_SWAMP:"poison"})[k])profile=[700,1300,7];break;
  case "NW_MAGAZINE_FOR_ONE":hits=wp==="Gatling"?10:6;profile=wp==="Gatling"?[250,500+100*aim,2]:[300,800+100*aim,2];break;
  case "NW_THE_VIGILANTE_AT_NIGHT":hits=wp==="Gatling"?7:4;profile=wp==="Gatling"?[0,350+100*aim,2]:[850,800+200*aim,3];break;
  case "NW_ONLY_ONE_BULLET":profile=[1200,(wp==="Rifle"?3000:3400)+350*aim,3];break;
  case "NW_SPIRAL_SHOOTING":hits=wp==="Grenade"?2:1;profile=wp==="Grenade"?[1200,1700+150*aim,3]:[1400,2800+150*aim,3];break;
  case "NW_WILD_FIRE":profile=[1500,(wp==="Grenade"?3450:3550)+500*aim,3];break;
  case "NW_WILD_SHOT":if(hidden)profile=[850,wp==="Rifle"?380:330,1];break;
  case "NW_MIDNIGHT_FALLEN":if(hidden)profile=wp==="Shotgun"?[2500,1250,10]:wp==="Gatling"?[2500,1050,7]:[2500,1190,8];break;
  case "CD_LEX_EXPIATRIX":if(active("CD_COMPETENTIA"))profile=lexCompetentia;break;
  case "SOA_FIELD_OF_KIRIN":if(upperStacks(g,"directionsCircle"))profile=[850,1950,7];break;
  case "DK_SERVANT_W_CLEAVE":if(active("DK_VIGOR")){profile=[150,1050,5];hits=4}break;
  case "IG_SHIELD_SLAM":ranged=active("IG_HOLY_SHIELD");break;
  case "BO_RAMPANT_VINE":if(active("BO_CREEPER"))hits=5;break;
  case "IQ_BROKENHEAVEN":hits=active("IQ_THIRD_EXOR_FLAME")?2:active("IQ_JUDGE")?4:3;break;
  case "TR_FUGUE_DES_FLECHES":if(active("TR_MYSTIC_SYMPHONY"))profile=[200,350];break;
  case "SS_KAGEGEKIRYU":if(active("SS_NOBORU"))profile=[0,850];break;
  case "SKE_SEVENTH_KICK":if(upperStacks(g,k)>=7)profile=[7770,7770,5];break;
  case "SKE_MIDNIGHT_KICK":if(active("SKE_ENCHANTING_SKY"))profile=[1800,2000,5];break;
  case "SKE_ALL_IN_THE_SKY":if(human||race==="Demon")hits=3;break;
 }
 return {hits,ranged,ratio:upperRatio(g,s,r,profile,race)};
}
function upperRatio(g,s,r,profile,race,marked=false){
 const k=s.key,[base,step,scale=0]=profile,stats=g.stats,ctx=stats.ext.renewalLoadout??{};
 const learned=key=>ctx.upperRanks?.[upperId(key)]??g.loadout?.survivorPassiveRanks?.[upperId(key)]??0;
 const level=upperLevel(g),job=g.charExp?.jobLevel??1;
 const item=survivorOriginalEquipment[ctx.mainWeapon?.itemId],shield=ctx.shieldGear;
 if(k==="WS_CARTTERMINATION")return Math.floor(8000/(16-r))/100;
 if(["GS_DISARM","RL_AM_BLAST","RL_SLUGSHOT","NC_MAGMA_ERUPTION","RL_QD_SHOT"].includes(k))return (base+step*r)/100;
 let value=base+step*r+scale*(ctx.traitValues?.[upperTrait(k,s)]??0),flat=0;
 // rAthena RE_LVL_DMOD only scales after Base 99. The calculator
 // entries below use its own BLV/100 convention, including at Base 99.
 if(upperFixedLevel.has(k))return (value+(k==="RA_WUGBITE"&&r===5?100:0))/100;
 // TW calculator uses the learned mastery, including zero when unlearned.
 if(k.startsWith("SU_")||k.startsWith("SP_")){
  if(["SU_PICKYPECK","SU_SCAROFTAROU","SU_LUNATICCARROTBEAT","SU_SVG_SPIRIT"].includes(k)&&learned("SU_SPIRITOFLIFE")&&stats.maxHp>0&&g.hp>0)value+=Math.floor(value*g.hp/stats.maxHp);
  if(level<=99||k==="SP_SHA")return value/100;
  if(k==="SU_LUNATICCARROTBEAT")value+=stats.str;
  else if(k==="SU_CN_METEOR")value+=5*stats.int;
  else if(k.startsWith("SU_"))return value/100;
  return Math.floor(value*level/100)/100;
 }
 if(k==="AB_JUDEX"||k==="AB_ADORAMUS")return Math.floor(value*level/100)/100;
 if(k.startsWith("CD_")&&!s.kro){
  const holy=learned("CD_FIDUS_ANIMUS"),book=learned("CD_MACE_BOOK_M");
  const evil=race==="Demon"||race==="Undead";
  if(k==="CD_PETITIO")value+=50*book*r;
  if(k==="CD_EFFLIGO")value+=evil?200*r+15*book:8*book;
  if(k==="CD_DIVINUS_FLOS")value+=70*holy;
  if(k==="CD_FRAMEN")value+=5*holy*r+(evil?50*r+2*(ctx.traitValues?.SPL??0):0);
  if(k==="CD_ARBITRIUM")value+=35*holy;
  if(k==="CD_PNEUMATICUS_PROCELLA")value+=evil?50+150*r+5*holy:3*holy;
  return Math.floor(value*level/100)/100;
 }
 if(k.startsWith("SH_")){
  const mastery=learned("SH_MYSTICAL_CREATURE_MASTERY"),link=spiritCommunion[k],deer=k.startsWith("SH_HYUN");
  const connected=spiritLinked(g,deer?"HYUN_ROK":"CHUL_HO");
  if(link){
   if(connected)value+=link[0]+link[1]*r-base-step*r;
   value+=mastery*link[connected?3:2];
  }else value+=mastery*(deer?30:70);
  const bonus=upperActive(g,deer?"SH_KI_SUL_AND_HYUN_ROK":"SH_KI_SUL_AND_CHUL_HO")?spiritResonance[k]??0:0;
  return Math.floor(value*level/100)*(100+bonus)/10000;
 }
 if(k==="SOA_EXORCISM_OF_MALICIOUS_SOUL"){
  value+=2*learned("SOA_SOUL_MASTERY");
  return Math.floor(value*(g.spiritCastCount??0)*level/100)/100;
 }
 if(k.startsWith("SOA_")&&k!=="SOA_FIELD_OF_KIRIN"){
  const i=directionTalismans.indexOf(k),mastery=learned("SOA_TALISMAN_MASTERY"),soul=learned("SOA_SOUL_MASTERY");
  if(i>=0&&upperStacks(g,"directionsCircle"))value+=directionEnhanced[i][0]+directionEnhanced[i][1]*r-base-step*r;
  if(k==="SOA_TALISMAN_OF_SOUL_STEALING")value+=7*r*(mastery+soul);
  else value+=15*r*(mastery+(k==="SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS"?soul:0));
  return Math.floor(value*level/100)/100;
 }
 const renewal=(percent,divisor=100)=>(level>99?Math.floor(percent*level/divisor):percent)/100;
 if(s.kro){
  if(elementalBolts.includes(k)&&g.survivorElementalSpirit?.replace(/_guard$/,"")==="high_"+spiritElements[elementalBolts.indexOf(k)])value+=700;
  // Solo 285 also scales Wraith Dash, Shadow Torrent and Nature Rage.
  if(k==="SS_KAGEGEKIRYU")value+=120*learned("SS_KAGENOMAI");
  if(k==="MT_OVERDRIVE_PROTOCAL")value+=50*learned("MT_ABR_M");
  if(k==="CD_PUNITIO")value+=35*learned("CD_MACE_BOOK_M");
  if(k==="CD_LEX_EXPIATRIX")value+=50*learned("CD_FIDUS_ANIMUS");
  if(k==="SOA_FIELD_OF_KIRIN")value+=100*learned("SOA_TALISMAN_MASTERY");
  if(k==="IG_SHIELD_SLAM")value+=300*learned("IG_SHIELD_MASTERY");
  if(k==="BO_RAMPANT_VINE")value+=40*(stats.ext.upper?.bionics??learned("BO_BIONICS_M"));
  if(k==="TR_FUGUE_DES_FLECHES"&&learned("TR_STAGE_MANNER"))value+=5*(ctx.traitValues?.CON??0);
  if(s.kro>=6626&&s.kro<=6629)value+=50*learned("WH_ADVANCED_TRAP");
  if(k.startsWith("HN_"))value+=15*learned("HN_SELFSTUDY_TATICS");
  return renewal(value);
 }
 switch(k){
  case "SO_PSYCHIC_WAVE":{
   const spirit=stats.ext.upper?.elemental;
   const repeats=["Book","Staff","2hStaff"].includes(ctx.weaponType)?2:1;
   value=(value+stats.int*3)*repeats;
   if(spirit?.size===2&&!spirit.guard)flat=20*repeats;
   break;
  }
  case "SO_EARTHGRAVE":case "SO_DIAMONDDUST":value+=200*learned(k==="SO_EARTHGRAVE"?"SA_SEISMICWEAPON":"SA_FROSTWEAPON")+(r+2)*stats.int;break;
  case "SO_VARETYR_SPEAR":value+=150*(learned("SA_LIGHTNINGLOADER")+learned("SO_STRIKING"))+(r/2+2)*stats.int;break;
  case "SO_CLOUD_KILL":value+=3*stats.int;break;
  case "SO_POISON_BUSTER":value+=stats.int;break;
  case "NC_AXETORNADO":value+=stats.vit*(upperStacks(g,"MT_AXE_STOMP")?2:1);break;
  case "NC_AXEBOOMERANG":value+=(item?.Weight??0)/10;break;
  case "NC_PILEBUNKER":value+=stats.str;break;
  case "NC_BOOSTKNUCKLE":case "NC_VULCANARM":value+=stats.dex;break;
  case "NC_POWERSWING":value=(value+Math.floor((stats.str+stats.dex)/2))*(upperActive(g,"MT_SUMMON_ABR_BATTLE_WARIOR")?2:1);break;
  case "NC_COLDSLOWER":case "NC_FLAMELAUNCHER":return renewal(value,150);
  case "RL_HAMMER_OF_GOD":return renewal(value+(marked?400:150)*(g.survivorCoins??0));
  case "RL_MASS_SPIRAL":case "RL_FIRE_RAIN":case "RL_H_MINE":case "RL_S_STORM":return value/100;
  case "RL_FIREDANCE":value+=20*learned("GS_DESPERADO");break;
  case "RL_BANISHING_BUSTER":return value*level/12000;
  case "NW_BASIC_GRENADE":case "NW_HASTY_FIRE_IN_THE_HOLE":case "NW_GRENADES_DROPPING":case "NW_MISSION_BOMBARD":
   value+=learned("NW_GRENADE_MASTERY")*({NW_BASIC_GRENADE:50,NW_HASTY_FIRE_IN_THE_HOLE:20,NW_GRENADES_DROPPING:30,NW_MISSION_BOMBARD:step===200?30:100})[k];break;
  case "WM_METALICSOUND":value+=60*learned("WM_LESSON");break;
  case "WM_GREAT_ECHO":value=2*(value+50*learned("WM_LESSON"));break;
  case "WM_SEVERE_RAINSTORM":value+=(stats.dex+stats.agi)/2+(ctx.weaponType==="Whip"?20*r:0);break;
  case "KO_HUUMARANKA":value+=stats.str+100*(ctx.upperRanks?.huuma??g.loadout?.survivorAttackRanks?.huuma??0);break;
  case "KO_BAKURETSU":value=(50+stats.dex/4)*r*(ctx.upperRanks?.dagger_throwing??g.loadout?.survivorPassiveRanks?.dagger_throwing??0)*.4;flat=job*10;break;
  case "TR_ROSEBLOSSOM":value+=3*(ctx.traitValues?.CON??0)*learned("TR_STAGE_MANNER");break;
  case "TR_RHYTHMSHOOTING":value+=(marked?7:5)*(ctx.traitValues?.CON??0)*learned("TR_STAGE_MANNER");break;
  case "TR_METALIC_FURY":value+=(marked?2:1.5)*(ctx.traitValues?.SPL??0)*learned("TR_SOUNDBLEND");break;
  case "TR_RHYTHMICAL_WAVE":value+=(marked?3.5:2)*(ctx.traitValues?.SPL??0)*learned("TR_STAGE_MANNER")*2;break;
  case "HN_DOUBLEBOWLINGBASH":case "HN_SHIELD_CHAIN_RUSH":case "HN_SPIRAL_PIERCE_MAX":value+=3*r*learned("HN_SELFSTUDY_TATICS");break;
  case "HN_MEGA_SONIC_BLOW":
    value+=5*r*learned("HN_SELFSTUDY_TATICS");break;
  case "HN_METEOR_STORM_BUSTER":value+=5*r*learned("HN_SELFSTUDY_SOCERY");break;
  case "HN_JUPITEL_THUNDER_STORM":case "HN_JACK_FROST_NOVA":value+=3*r*learned("HN_SELFSTUDY_SOCERY");break;
  case "HN_HELLS_DRIVE":case "HN_NAPALM_VULCAN_STRIKE":case "HN_GROUND_GRAVITATION":value+=(k==="HN_GROUND_GRAVITATION"&&step===700?2:4)*r*learned("HN_SELFSTUDY_SOCERY");break;
  case "SS_SEKIENHOU":case "SS_RAIDENPOU":value+=70*r*learned("SS_ANTENPOU");break;
  case "SS_REIKETSUHOU":value+=40*r*learned("SS_ANTENPOU");break;
  case "SS_KINRYUUHOU":value+=15*r*learned("SS_ANTENPOU");break;
  case "SS_KUNAIWAIKYOKU":value+=10*r*learned("SS_KUNAIKUSSETSU");break;
  case "SS_KUNAIKAITEN":value+=100*r*learned("SS_KUNAIWAIKYOKU");break;
  case "SS_KUNAIKUSSETSU":value+=10*r*learned("SS_KUNAIKAITEN");break;
  case "SS_FUUMASHOUAKU":value+=5*r*learned("SS_FUUMAKOUCHIKU");break;
  case "SS_FUUMAKOUCHIKU":value+=100*r*learned("SS_FUUMASHOUAKU");break;
  case "SS_KAGEGARI":value+=5*r*learned("SS_KAGEGISSEN");break;
  case "SS_KAGENOMAI":value+=70*r*learned("SS_KAGEGARI");break;
  case "SS_KAGEGISSEN":value+=150*r*learned("SS_KAGENOMAI");break;
  case "IQ_THIRD_FLAME_BOMB":value+=Math.floor(survivorSkillMaxHp(stats)/5);break;
  case "SR_TIGERCANNON":value=(survivorSkillMaxHp(stats)*(.1+.02*r)+((stats.maxSp??survivorDamageSp.inquisitor)+(stats.ext?.renewalLoadout?.formulaSp??0))*(.05+.01*r))*.25;break;
  case "SR_RIDEINLIGHTNING":if(ctx.weaponType==="Knuckle")value+=50*r;break;
  case "WL_SOULEXPANSION":case "WL_DRAINLIFE":return (value+stats.int)*level/10000;
  case "WL_CHAINLIGHTNING":return value*level/10000+8;
  case "SR_DRAGONCOMBO":case "SR_HOWLINGOFLION":return renewal(value);
  case "SR_EARTHSHAKER":return renewal(value)+2*stats.str/100;
  case "SR_SKYNETBLOW":return renewal(value+Math.floor(stats.agi/6));
  case "SR_FALLENEMPIRE":return renewal(value,150);
  case "SR_GENTLETOUCH_QUIET":return renewal(value+stats.dex);
  case "SR_WINDMILL":return renewal(level+stats.dex);
  case "GN_CART_TORNADO":return (value+50*learned("GN_REMODELING_CART")+Math.floor((8000+500*learned("GN_REMODELING_CART"))/(150-Math.min(stats.str,120))))/100;
  case "GN_CARTCANNON":value+=2*stats.int;break;
  case "GN_HELLS_PLANT":value+=5*stats.int;break;
  case "GN_SPORE_EXPLOSION":value+=stats.int;break;
  case "RK_PHANTOMTHRUST":return renewal(value+10*learned("KN_SPEARMASTERY"),150);
  case "LG_PINPOINTATTACK":return renewal(value+5*stats.agi,120);
  case "LG_HESPERUSLIT":return renewal((upperActive(g,"LG_INSPIRATION")?450:300)*r+Math.floor(stats.vit/6));
  case "RK_HUNDREDSPEAR":flat=50*(ctx.upperRanks?.ro_lk_spiralpierce??g.loadout?.survivorAttackRanks?.ro_lk_spiralpierce??0);break;
  case "RK_WINDCUTTER":value=r*(ctx.weaponType==="2hSword"?250:ctx.weaponType?.includes("Spear")?400:300);break;
  case "RK_IGNITIONBREAK":break;
  case "LG_CANNONSPEAR":value+=stats.str*r;break;
  case "LG_BANISHINGPOINT":value+=70*(ctx.upperRanks?.bash??g.loadout?.survivorAttackRanks?.bash??0);break;
  case "LG_SHIELDPRESS":value+=stats.str+(shield?.weight??0);break;
  case "LG_RAGEBURST":return renewal(value+Math.max(0,survivorSkillMaxHp(stats)-survivorSkillCurrentHp(g)));
  case "LG_OVERBRAND":value+=stats.str+stats.dex;break;
  case "LG_MOONSLASHER":return renewal(value+80*learned("LG_OVERBRAND"));
  case "LG_RAYOFGENESIS":value+=3*stats.int;break;
  case "LG_EARTHDRIVE":value+=stats.str+stats.vit;break;

  case "GC_COUNTERSLASH":return renewal(value,120)+(2*stats.agi+4*(ctx.thirdJobLevel??job))/100;
  case "GC_CROSSRIPPERSLASHER":flat=3*stats.agi+200*upperStacks(g,"spin");break;
  case "SC_FATALMENACE":value+=(step===150?3:2)*stats.agi;break;
  case "SC_TRIANGLESHOT":value+=3*stats.agi;break;
  case "SC_FEINTBOMB":return renewal(Math.floor((r+1)*stats.dex/2)*Math.floor(job/10),120);
  case "DK_SERVANT_W_SIGN":case "DK_SERVANT_W_PHANTOM":case "DK_SERVANT_W_DEMOL":case "SHC_DANCING_KNIFE":return renewal(value);
  case "WH_HAWKRUSH":case "WH_HAWKBOOMERANG":
   value+=Math.floor(value*learned("WH_NATUREFRIENDLY")/10);
   if(k==="WH_HAWKBOOMERANG"&&(race==="Brute"||race==="Fish"))value+=Math.floor(value/2);
   return renewal(value);
  case "WH_DEEPBLINDTRAP":case "WH_SOLIDTRAP":case "WH_SWIFTTRAP":case "WH_FLAMETRAP":{
   const scaled=Math.round(renewal(value)*100);
   return (scaled+Math.floor(scaled*learned("WH_ADVANCED_TRAP")/5))/100;
  }
  case "SKE_STAR_BURST":case "SKE_TWINKLING_GALAXY":return renewal(value+(k==="SKE_STAR_BURST"?5:3)*r*learned("SKE_SKY_MASTERY"));
  case "SKE_DAWN_BREAK":if(upperActive(g,"SKE_ENCHANTING_SKY"))value+=200+200*r;
   // fall through
  case "SKE_RISING_SUN":case "SKE_RISING_MOON":case "SKE_SUNSET_BLAST":case "SKE_STAR_CANNON":
   return renewal(value+5*r*learned("SKE_SKY_MASTERY"));
  case "DK_DRAGONIC_BREATH":{
   const sp=(stats.maxSp??survivorDamageSp.dragon)+(stats.ext?.renewalLoadout?.formulaSp??0),hp=survivorSkillMaxHp(stats);
   // kRO 6001 base and POW x7. ROCalc V10 HP/SP contribution, per rank.
   const hpRate=upperActive(g,"DK_DRAGONIC_AURA")?.00875:.00625;
   return (value+(hp+2*sp)*hpRate*r)*level/10000;
  }
  case "DK_MADNESS_CRUSHER":value+=(item?.WeaponLevel??0)*(item?.Weight??0)/10;break;
  case "IG_SHIELD_SHOOTING":value+=150*r*learned("IG_SHIELD_MASTERY")+100*(shield?.refine??0)+(shield?.weight??0);break;
  case "IG_OVERSLASH":value+=60*r*learned("IG_SPEAR_SWORD_M");break;
  case "IG_CROSS_RAIN":value+=(step===650?15:10)*r*learned("IG_SPEAR_SWORD_M");break;
  case "IG_IMPERIAL_CROSS":value+=25*learned("IG_SPEAR_SWORD_M");break;
  case "IG_RADIANT_SPEAR":value+=50*learned("IG_SPEAR_SWORD_M");break;
  case "IG_IMPERIAL_PRESSURE":value+=50*learned("IG_SPEAR_SWORD_M");break;
  case "WH_WILD_WALK":value+=30*(learned("WH_NATUREFRIENDLY")+learned("HT_STEELCROW"));break;
  case "WH_CRESCIVE_BOLT":value*=1+.2*upperStacks(g,"bolt");break;
  case "ABC_ABYSS_SQUARE":value+=50*r*learned("ABC_MAGIC_SWORD_M");break;
  case "ABC_ABYSS_FLAME":value+=(step===820?30:15)*r*learned("ABC_MAGIC_SWORD_M");break;
  case "SKE_NOON_BLAST":case "SKE_MIDNIGHT_KICK":case "SKE_STAR_LIGHT_KICK":value+=5*r*learned("SKE_SKY_MASTERY");break;
  case "SKE_SKY_SUN":value+=7*r*learned("SKE_SKY_MASTERY");break;
  case "SKE_SKY_MOON":value+=9*r*learned("SKE_SKY_MASTERY");break;
 }
 // Pinned skills/mage/*.cpp. Elemental owner bonuses follow Base-level scaling.
 const elemental=stats.ext.upper?.elemental;
 if(elemental&&!elemental.guard){
  if(elemental.size===2){
   if(k==="SO_EARTHGRAVE"&&elemental.element==="earth"||k==="SO_DIAMONDDUST"&&elemental.element==="water"||
    k==="SO_VARETYR_SPEAR"&&elemental.element==="wind"||k==="SO_POISON_BUSTER"&&elemental.element==="earth")flat=5*job;
   if(k==="SO_CLOUD_KILL"&&elemental.element==="earth")flat=job;
  }
  if(k==="SO_CLOUD_KILL"&&elemental.high&&elemental.element==="poison")value*=16;
 }
 if(stats.ext.upper?.fourCharm){
  const entry={SS_SEKIENHOU:["fire",8500],SS_REIKETSUHOU:["water",7000],SS_RAIDENPOU:["wind",8500],SS_KINRYUUHOU:["earth",5500]}[k];
  if(entry&&upperCharm(stats.ext.upper)===entry[0])value+=entry[1];
 }
 // The four Gentle Touch bonuses affect the skill ratio, before fixed follow-up damage.
 const touch=(stats.ext.upper?.gtVital&&(k==="SR_TIGERCANNON"||k==="SR_GATEOFHELL"))||
   (stats.ext.upper?.gtChange&&(k==="SR_KNUCKLEARROW"||k==="SR_RAMPAGEBLASTER"));
 return (value*level/100+flat)/100*(touch?1.3:1);
}
function upperTrapBonus(g,k,r){
 if(!["RA_CLUSTERBOMB","RA_FIRINGTRAP","RA_ICEBOUNDTRAP"].includes(k))return 0;
 const ctx=g.stats.ext.renewalLoadout,rank=ctx.upperRanks?.ro_ra_researchtrap??g.loadout.survivorPassiveRanks?.ro_ra_researchtrap??0;
 const v=r*g.stats.dex+5*g.stats.int;
 const amount=upperLevel(g)>99?Math.floor(v*1.5)+Math.floor(v*upperLevel(g)/100):v;
 return Math.floor(amount*20*rank/(k==="RA_CLUSTERBOMB"?50:100));
}
// Renewal 1c330583, skill.cpp 2950 and the four swordman skill ratios.
// One charge per successful cast, shared by all damage pulses and splash targets.
function upperPierceCast(g,key){
 if(!["KN_PIERCE","LK_SPIRALPIERCE","RK_HUNDREDSPEAR","DK_MADNESS_CRUSHER"].includes(key))return null;
 const weapon=g.stats.ext.renewalLoadout?.weaponType;
 if(!["1hSpear","2hSpear","2hSword"].includes(weapon))return null;
 if(key==="DK_MADNESS_CRUSHER"?weapon==="1hSpear":key!=="LK_SPIRALPIERCE"&&weapon==="2hSword")return null;
 const id="DK_CHARGINGPIERCE_COUNT",boost=upperStacks(g,id)===10;
 let counted=false;
 return {boost,landed(){
  if(counted)return;
  counted=true;
  upperPush(g,id,boost?0:Math.min(10,upperStacks(g,id)+1),5);
 }};
}
function upperStrike(g,w,s,r,targets,center,radius,primary,fieldPulse){
 const k=s.key,stats=g.stats,ctx=stats.ext.renewalLoadout??{},mod=w.mod(g);
 const climax=stats.ext?.upper?.climax;
 const bow=["Bow","Musical","Whip"].includes(ctx.weaponType);
 const base=Math.max(1,s.magic?stats.matk:bow?stats.atkRanged??stats.atk:stats.atk);
 const elementKey=Array.isArray(s.element)?s.element[r-1]:s.element;
 let element=elementKey&&elementKey!=="Weapon"&&elementKey!=="Endowed"?elementKey.toLowerCase():survivorEndowedWeaponElement(g,w.element);
 if(k==="CD_LEX_EXPIATRIX"&&upperActive(g,"AB_ANCILLA"))element="neutral";
 const color=stats.ext.upper?.deerColor;
 if(color>0&&color<7&&(k==="SU_CN_METEOR"||k.startsWith("SH_HYUN_ROK")))element=["water","wind","earth","fire","dark","holy"][color-1];
 if(k==="KO_KAIHOU")element=upperCharm(stats.ext.upper);
 if(k==="RK_DRAGONBREATH_WATER")element="water";
 if(stats.ext.upper?.fragment&&["NW_BASIC_GRENADE","NW_HASTY_FIRE_IN_THE_HOLE","NW_GRENADES_DROPPING","NW_MISSION_BOMBARD"].includes(k)&&g.survivorFragment!=="clear")element=g.survivorFragment??"water";
 if(k==="EM_ELEMENTAL_BUSTER")element=g.survivorElementalSpirit?.slice(5).replace(/_guard$/,"");
 if(k==="SO_PSYCHIC_WAVE"){
  const spirit=stats.ext.upper?.elemental;
  if(spirit&&!spirit.guard&&(spirit.high||spirit.size===2))element=spirit.element;
 }
 if(k==="RK_DRAGONBREATH")element="fire";

 const breath=k==="RK_DRAGONBREATH"||k==="RK_DRAGONBREATH_WATER";
 if(k==="IG_IMPERIAL_PRESSURE"&&upperActive(g,"IG_GUARD_STANCE"))element="holy";
 const hit={...mod.hit,src:s.id,part:"技能",element,fromX:g.player.x,fromY:g.player.y,survivorAttackKind:s.magic?"magic":"weapon"};
 if(["SHC_SHADOW_STAB","MT_ENERGY_CANNONADE","NW_MIDNIGHT_FALLEN"].includes(k))hit.ignoreDefense=true;
 // Elemental Integration attacks have no standalone entry in survivorRenewal.
 if(elementalBolts.includes(k))hit.survivorElementalBoltKey=k;
 // Renewal 1c330583, skills/novice/megasonicblow.cpp. Keep the kRO 285 damage profile.
 if(k==="HN_MEGA_SONIC_BLOW")Object.assign(hit,{stunChance:(10+2*r)/100,stun:s.duration2/1000});
 if(k==="WS_CARTTERMINATION")Object.assign(hit,{stunChance:.05*r,stun:4.5});
 if(k==="NC_MAGMA_ERUPTION")Object.assign(hit,{stunChance:.9,stun:4.5});
 if(k==="RL_SLUGSHOT")Object.assign(hit,{stunChance:1,stun:1.5,knock:192,slugRank:r});
 if(k==="CG_ARROWVULCAN"&&ctx.capsuleProcs?.whipBlow)hit.knock=96;
 if(k==="LG_SHIELDPRESS"||k==="LG_MOONSLASHER"||k==="WH_SOLIDTRAP")Object.assign(hit,{stunChance:.5,stun:2});
 if(k==="GN_HELLS_PLANT")Object.assign(hit,{stunChance:(20+10*r)/100,stun:20});
 if(k==="RA_ICEBOUNDTRAP")Object.assign(hit,{freezeChance:1,freeze:3});
 // Snapshot cast modifiers before consuming stacks. Race and distance are per target.
 const crowRank=k==="GC_DARKCROW"?r:k==="SHC_FATAL_SHADOW_CROW"?(ctx.upperRanks?.ro_gc_darkcrow??0):0;
 const wounded=crowRank?new Set():null;
 const pierceCharge=stats.ext.upper?.chargingPierce&&upperPierceCast(g,k);
 const profiles=new Map(),normal=upperProfile(g,s,r);
 if(k==="ABC_PHANTOM_DAGGER"&&ge()<.15*r)normal.hits=4;
 if(k==="ABC_FRENZY_SHOT"&&ge()<r/20)normal.hits=3;
 const chain=k==="ABC_CHAIN_REACTION_SHOT"?upperProfile(g,s,r,"",false,true):null;
 let ticks=chain?2:normal.hits;
 for(const e of targets){
  const p=upperProfile(g,s,r,survivorOriginalMonster(e)?.Race,
   Math.hypot(e.x-hit.fromX,e.y-hit.fromY)<=64,false,e!==primary);
  if(e.upperEffects?.SP_SOULCURSE?.until>g.time){
   if(k==="SP_CURSEEXPLOSION")p.ratio*=3;
   if(k==="SOA_EXORCISM_OF_MALICIOUS_SOUL")p.ratio=upperRatio(g,s,r,[0,250,1]);
  }
  if(k==="SU_SCAROFTAROU"&&(e.def?.boss||survivorOriginalMonster(e)?.Class==="Boss"||survivorOriginalMonster(e)?.Modes?.Mvp))p.ratio*=2;
  if((k==="SU_PICKYPECK"||k==="HN_MEGA_SONIC_BLOW")&&e.hp<e.maxHp/2)p.ratio*=2;
  if(k==="RL_SLUGSHOT")p.ratio*=({Small:2,Medium:3,Large:4})[survivorOriginalMonster(e)?.Size]??1;
  if(k==="RL_H_MINE"&&s.detonate)p.ratio=5+3*r;
  if(k==="RL_QD_SHOT"&&s.quickDrawFiring)p.hits=1+Math.floor((g.charExp?.jobLevel??1)/20);
  if(k==="TR_METALIC_FURY"&&e.upperSoundBlendUntil>g.time)p.hits=2;
  if(k==="RL_HAMMER_OF_GOD"&&primary?.upperEffects?.RL_C_MARKER?.until>g.time)p.ratio=upperRatio(g,s,r,upperAttack[k],undefined,true);
  if(k==="IQ_EXPOSION_BLASTER"&&e.upperOil?.until>g.time)p.ratio=upperRatio(g,s,r,[450,3550,15]);
  if(k==="ABC_FRENZY_SHOT"||k==="ABC_PHANTOM_DAGGER")p.hits=normal.hits;
  if(k==="HN_SPIRAL_PIERCE_MAX"){
   const size=survivorOriginalMonster(e)?.Size;
   const bonus=({Small:.5,Medium:.3,Large:.2})[size];
   if(bonus)p.ratio+=bonus*(1500+3*(g.stats.ext.renewalLoadout.upperRanks?.ro_hn_selfstudy_tatics??0))*r*upperLevel(g)/10000;
  }
  profiles.set(e,p);ticks=Math.max(ticks,p.hits);
 }
 // All targets and delayed hits use the same pre-consumption damage snapshot.
 const direction=directionTalismans.indexOf(k);
 if(k==="SOA_TALISMAN_OF_BLACK_TORTOISE")upperPush(g,"northBlessing",1,Infinity);
 if(direction>=0&&(direction===0||upperStacks(g,"directions")===direction))upperPush(g,"directions",direction+1,Infinity);
 if(k==="SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS"&&!upperStacks(g,"directionsCircle")){upperPush(g,"directionsCircle",r,Infinity);g.recomputeStats?.()}
 if(k==="MT_AXE_STOMP")upperPush(g,k,1,upperDuration(s,r));
 if(k==="SKE_SEVENTH_KICK"){
  const n=upperStacks(g,k);
  upperPush(g,k,n>=7?0:n+1,10);
 }
 let drainLeft=50000;
 // Per-cast pulse list. Calculator counts take precedence over duration-derived defaults.
 const meteor=k==="HN_METEOR_STORM_BUSTER",nova=k==="HN_JACK_FROST_NOVA",gravity=k==="HN_GROUND_GRAVITATION";
 const fieldHits=meteor?(r===10?7:1+Math.floor(upperDuration(s,r)*2)):nova?Math.min(10,r+2):gravity?10:0;
 if(s.pulses)ticks=survivorRenewalValue(s.pulses,r);
 if(fieldHits)ticks=meteor?2*fieldHits:1+fieldHits;
 if(k==="TR_ROSEBLOSSOM")ticks=2;
 // kROM 5415: one primary blast and 40 pulses. ROCalc Bomb uses CON x5.
 const bombard=k==="NW_MISSION_BOMBARD";
 const bombRatio=bombard?upperRatio(g,s,r,[800,200,5]):0;
 if(bombard)ticks=41;
 if(k==="TR_SOUNDBLEND"){
  const delay=upperDuration(s,r);
  for(const e of targets)e.upperSoundBlendUntil=Math.max(e.upperSoundBlendUntil??0,g.time+delay);
 }
 if(k==="ABC_ABYSS_SQUARE")ticks=10;
 if(k==="AG_ASTRAL_STRIKE")ticks=13;
 const randomField=!!climax&&archRandomField(k),bloomFinish=k==="AG_ALL_BLOOM"&&climax===5;
 const crystalCenters=k==="AG_CRYSTAL_IMPACT"&&climax===5?[]:null;
 const archCell=randomField||crystalCenters?32*survivorAreaScale(g,w):0;
 const dropRange=randomField?(archClimaxArea(k,climax)??survivorRenewalValue(s.area,r)):0;
 const dropRadius=(k==="AG_VIOLENT_QUAKE"&&climax===2?4:3)*archCell;
 const hurricaneExtra=k==="AG_DESTRUCTIVE_HURRICANE"&&climax===1?upperRatio(g,s,r,[12500,0]):0;
 if(bloomFinish)ticks++;
 if(k==="AG_CRIMSON_ARROW"&&climax)ticks=3;
 if(ticks>1){hit.survivorNumbers=new WeakMap();hit.survivorNumberWait=s.target==="Ground"?.36:.15}
 const breathDamage=breath?upperBreath(g,r):0,trapBonus=upperTrapBonus(g,k,r);
 const hitArt=g.fxRoom?.()&&survivorUpperHitArt(s);
 const controlled=s.druid?new WeakSet():null;
 const shown=hitArt?new WeakSet():null;
 let cannonExploded=false;
 // Renewal skill.cpp WL_CHAINLIGHTNING_ATK. Consecutive hits on
 // the same target are allowed only while the chain has fewer than four hits.
 let bolt=k==="WL_CHAINLIGHTNING"?primary:null;
 const fieldTime=archFieldSeconds(s,r,climax);
 const runeCast=g.runes&&runeFor(g,s.id)&&!w.survivorExtraTarget&&!w.survivorShadowProc&&!w.survivorEquipmentProcRank?
  {primary,fieldPulse,rank:r,startDistance:primary?Math.hypot(primary.x-g.player.x,primary.y-g.player.y):undefined,total:Math.max(1,ticks),center:{x:center.x,y:center.y},radius,weapon:w}:null;
 const periodic=!!(fieldTime||gravity||bombard||s.field||k==="IG_CROSS_RAIN"||s.tickMs&&s.target==="Ground");
 const runeSpeed=(runeCast&&runeFor(g,s.id,"刻")?.5:1)*(periodic&&g.runeAura?1-.3*runeAura(g,"時"):1);
 if(g.runes&&k.startsWith("EM_")&&(runeBy(g,22)||runeBy(g,27))&&(periodic||s.pulses)){
  hit.runeField={x:center.x,y:center.y,radius,until:g.time+Math.max(.1,(s.tickMs??300)*ticks*runeSpeed/1000)};
 }
 const strike=(index=0,repeatTargets=null,splash=null)=>{
  if((fieldTime||bombard||crystalCenters)&&g.player.dead)return;
  const finale=bloomFinish&&index===ticks-1;
  const bonus=climax?archClimaxSkillBonus(k,climax,index):0;
  let origin=k==="SHC_DANCING_KNIFE"?g.player:center,hitRadius=radius;
  if(randomField&&!finale){
   const offset=()=>(Math.floor(ge()*(2*dropRange+1))-dropRange)*archCell;
   origin={x:center.x+offset(),y:center.y+offset()};
   hitRadius=dropRadius;
  }else if(splash){
   origin=splash;hitRadius=2*archCell;
  }
  if(randomField||splash)repeatTargets=upperSquare(g,origin,hitRadius);
  const catMeteor=k==="SU_CN_METEOR",cell=catMeteor?radius/3:0;
  const x=catMeteor?center.x+(Math.floor(ge()*7)-3)*cell:0,y=catMeteor?center.y+(Math.floor(ge()*7)-3)*cell:0;
  let current=repeatTargets??(catMeteor?g.enemiesInRadius(x,y,3*cell).filter(e=>Math.max(Math.abs(e.x-x),Math.abs(e.y-y))<=2*cell):bombard?g.enemiesInRadius(center.x,center.y,index?radius/2:radius):gravity?g.enemiesInRadius(center.x,center.y,radius):k==="TR_ROSEBLOSSOM"?(index?g.enemiesInRadius(primary.x,primary.y,[2,2,3,3,4][r-1]*32):[primary]):bolt?[bolt]:radius&&(fieldTime||s.target==="Ground"||k==="SHC_DANCING_KNIFE")?g.enemiesInRadius(origin.x,origin.y,radius):targets);
  if(g.runes?.styleOn)current=spread25(g,s,current,origin,hitRadius,center,fieldPulse);
  if(runeCast){
   runeCast.origin=catMeteor?{x,y}:origin;
   runeCast.radius=hitRadius;
   current=runeTargets(g,runeCast,current,index);
   hit.runePeriodic=periodic&&!(index===0&&["AG_ASTRAL_STRIKE","AG_ALL_BLOOM","HN_GROUND_GRAVITATION"].includes(k));
   hit.runeCast=runeCast;hit.runeIndex=index;
  }
  for(const e of current){
   if(e.dead||e.removed||e.hiddenUntil>g.time)continue;
   if(!bolt&&(fieldTime||k.startsWith("WL_")||k.startsWith("AG_"))&&g.walk?.lineClear&&!g.walk.lineClear(center.x,center.y,e.x,e.y))continue;
   if((randomField||splash)&&origin!==center&&g.walk?.lineClear&&!g.walk.lineClear(origin.x,origin.y,e.x,e.y))continue;
   if(bolt&&index&&g.fxRoom?.())coffeePlayImpact(g,e,"str_wl_chainlightning_1");
   if(k==="ABC_ABYSS_SQUARE"&&g.walk?.lineClear&&!g.walk.lineClear(center.x,center.y,e.x,e.y))continue;
   let {hits,ratio,ranged}=index===1&&chain?chain:profiles.get(e)??normal;
   if(k==="SU_CN_METEOR"&&color>0&&color<7&&(stats.ext.upper.deerLink||upperActive(g,"SH_TEMPORARY_COMMUNION")))ratio*=1.5;
   if(pierceCharge?.boost)ratio*=2;
   if(k==="SR_RAMPAGEBLASTER"&&e.earthShakerUntil>g.time)ratio=upperRatio(g,s,r,[0,550]);
   if(k==="SR_KNUCKLEARROW"&&(e.def?.boss||survivorOriginalMonster(e)?.Class==="Boss"))ratio=upperRatio(g,s,r,[500,200]);
   const marked=e.upperSoundBlendUntil>g.time;
   if(marked){
    const boosted=upperBlendProfiles[k];
    if(boosted)ratio=upperRatio(g,s,r,boosted,undefined,true);
   }
   if(finale)ratio=upperRatio(g,s,r,[85000,0]);
   else if(k==="AG_CRIMSON_ARROW"&&climax&&index===2)hits=2;
   else if(k==="AG_ASTRAL_STRIKE"&&index)ratio=upperRatio(g,s,r,[0,650,3]);
   else if(k==="TR_ROSEBLOSSOM"&&index){ratio=upperRatio(g,s,r,[550,marked?4050:3850]);hits=1}
   else if(meteor){
    if(index%2)ratio=upperRatio(g,s,r,[450,300,3]);
    hits=index%2?1:-3;
   }else if(nova){
    if(!index){ratio=upperRatio(g,s,r,[0,200,2]);hits=1}
   }else if(gravity){
    if(index)ratio=upperRatio(g,s,r,[800,700,2]);
    hits=index?1:-2;
   }
   else if(bombard&&index){ratio=bombRatio;hits=-3}
   else if(bolt)ratio-=index;
   else if(!s.pulses&&!chain&&index>=Math.max(hits,1))continue;
   const twice=k==="ABC_ABYSS_SQUARE"&&Math.max(Math.abs(g.player.x-center.x),Math.abs(g.player.y-center.y))<=radius;
   if(k==="WL_TETRAVORTEX")hit.element=["fire","water","wind","earth"][index];
   if(k==="WL_JACKFROST"&&e.mistyFrostUntil>g.time)ratio=upperRatio(g,s,r,[1200,600]);
   if(k==="WL_HELLINFERNO"){
    hit.element=index?"dark":"fire";
    if(index){ratio=upperRatio(g,s,r,[0,600]);hits=-3}
   }
   if(k==="AG_CRIMSON_ARROW"){
    if(!index&&e!==primary)continue;
    if(index){ratio=upperRatio(g,s,r,[0,750,5]);hits=-2}
   }
   if(stats.ext.upper?.mystic){
    if(k==="TR_RHYTHMICAL_WAVE")ratio=upperRatio(g,s,r,[450,4650],undefined,true);
   }
   if(k.startsWith("HN_")){
    // rAthena #10131, battle.cpp SC_BREAKINGLIMIT (kRO 285).
    if(stats.ext.upper?.breakingLimit)ratio*=({HN_WIND_CUTTER_TURBO:2.2,HN_HIGH_MAGNUM_BREAK:2,HN_DOUBLEBOWLINGBASH:2.2,HN_SHIELD_CHAIN_RUSH:2.2,HN_MEGA_SONIC_BLOW:2,HN_SPIRAL_PIERCE_MAX:2})[k]??1;
    if(stats.ext.upper?.ruleBreak)ratio*=({HN_METEOR_STORM_BUSTER:1.5,HN_JUPITEL_THUNDER_STORM:1.7,HN_JACK_FROST_NOVA:1.7,HN_HELLS_DRIVE:1.7,HN_NAPALM_VULCAN_STRIKE:1.4,HN_GROUND_GRAVITATION:1.5})[k]??1;
   }
   if(e.nightmareUntil>g.time&&["SS_HITOUAKUMU","SS_KAGEAKUMU","SS_ANKOKURYUUAKUMU"].includes(k))ratio*=1.5;
   if(k==="RL_SLUGSHOT"&&g.survivorSlugLands&&!g.survivorSlugLands(e,r))continue;
   let amount=breath?breathDamage:base*ratio;
   // Renewal battle.cpp, direct casts. The game has no spendable SP pool.
   if(k==="SR_TIGERCANNON")amount+=240*r+40*(survivorOriginalMonster(e)?.Level??0);
   if(k==="SR_GATEOFHELL")amount+=(g.runes?runeLoss(g,survivorSkillMaxHp(stats)-survivorSkillCurrentHp(g)):survivorSkillMaxHp(stats)-survivorSkillCurrentHp(g))+10*upperLevel(g)+Math.floor(((g.sp??survivorDamageSp.inquisitor)+(g.stats.ext?.renewalLoadout?.formulaSp??0))*(1+Math.floor(r/5)));
   const components=s.magic?survivorMagicComponents(ratio,mod.dmg??0):{survivorWeaponRange:ranged?"ranged":"melee",...survivorWeaponSkillComponents(g,base,bow)};
   if(bonus)components.survivorClimaxBonus=bonus;
   if(finale)components.survivorBloomFinale=true;
   const hpBefore=e.hp;
   const apply=()=>survivorDisplaySplitHit(g,hits<0?-hits:1,()=>g.damageEnemy(e,Math.max(1,Math.round(amount*(1+(mod.dmg??0))+1e-9)),{...hit,...components,survivorMagicSplit:hits<0?-hits:1}));
   // A follow-up can hit the same enemy in this call. Only count the direct strike.
   const dealt=apply(),landed=dealt>0;
   if(landed&&footwork[k]&&!g.runeLink&&!g.fourClone&&g.runes?.styleOn&&moveStyle(g)===footwork[k][0])
    g.runes.lastChainStrike={key:footwork[k][0],time:g.time};
   if(landed&&g.runes?.styleOn&&k==="SS_KAGEGEKIRYU"&&!g.runeLink)fourMark(g,e,w);
   if(landed&&pierceCharge)pierceCharge.landed();
   if(landed&&!index){
    if(crystalCenters)crystalCenters.push({x:e.x,y:e.y});
    if(hurricaneExtra&&!e.dead&&!e.removed){
     const extra=Math.max(1,Math.round(base*hurricaneExtra*(1+(mod.dmg??0))+1e-9));
     g.damageEnemy(e,extra,{...hit,...survivorMagicComponents(hurricaneExtra,mod.dmg??0),survivorSecondary:true});
    }
   }
   if(s.druid&&landed&&!controlled.has(e)){
    controlled.add(e);drOnHit(g,s,r,e);
   }
   if(index>0&&(chain||k==="ABC_CHASING_SHOT")&&g.fxLayer&&g.fxRoom?.(true)&&
      landed){
    const sub=survivorVariantArt(k)?.hitsub;
    if(sub&&re.strs.get(sub)?.data.ready)survivorUpperImpact(g,e,sub);
   }
   if(k==="WL_HELLINFERNO"&&index===1&&g.fxLayer&&g.fxRoom?.(true)&&
      landed){
    const sub=survivorVariantArt(k)?.sub;
    if(sub&&re.strs.get(sub)?.data.ready)survivorUpperImpact(g,e,sub);
   }
   if(k==="GN_CARTCANNON"&&!cannonExploded&&g.fxLayer&&g.fxRoom?.(true)&&
      landed){
    const explosion=survivorVariantArt(k)?.explosion;
    if(explosion){cannonExploded=true;survivorUpperImpact(g,center,explosion)}
   }
   // One cue per target in this strike sequence, including training dummies.
   if(shown&&!shown.has(e)&&landed&&
      g.fxRoom()&&re.strs?.get(hitArt)?.data.ready){
    shown.add(e);
    survivorUpperImpact(g,e,hitArt);
   }
   if(k==="DK_SERVANT_W_SIGN"&&!e.dead&&!e.removed&&landed)
   {
    (e.upperEffects??={})[k]={until:g.time+upperDuration(s,r),r};
    if(g.fxLayer)survivorOptionalImpact(g,e,survivorVariantArt(k)?.down);
   }
   if(landed&&!e.dead&&!e.removed){
    if(k==="SP_SHA"&&!survivorEnemyStatusImmune(e))e.upperShaUntil=g.time+upperDuration(s,r);
    if(k==="SU_SCRATCH"||k==="SU_SV_STEMSPEAR")survivorGunBleeding(g,e,r,108,ge,s.id,k==="SU_SCRATCH"?(70+10*r)/100:.1);
    if(k==="RL_H_MINE"&&!s.detonate&&e===primary)(e.upperEffects??={}).RL_H_MINE={until:g.time+50,r};
    if(k==="RL_AM_BLAST"&&ge()<.2+.1*r)(e.upperEffects??={}).RL_AM_BLAST={until:g.time+5+r,r};
    if(k==="GS_DISARM"&&!survivorEnemyStatusImmune(e)){
     const m=survivorOriginalMonster(e),base=Math.trunc(stats.dex/(4*(7-r)))+Math.trunc(stats.luk/(4*(6-r)));
     if(m&&ge()*100<base+upperLevel(g)-Math.trunc(m.Agi*base/100)-m.Luk-m.Level)(e.upperEffects??={}).fourWeapon={until:g.time+30,r};
    }
   }
   if(k==="AB_ADORAMUS"&&landed)cardinalAdoramus(g,e,r);
   if(k==="IQ_BROKENHEAVEN"&&landed){
    e.judgementBrandUntil=g.time+5;
    if(normal.hits===2&&drainLeft>0){
     const heal=Math.min(drainLeft,Math.floor(Math.min(hpBefore,dealt)*.03*r));
     if(heal)g.healPlayer(heal);
     drainLeft-=heal;
    }
   }
   if(["SS_KAGEGARI","SS_FUUMASHOUAKU","SS_KUNAIWAIKYOKU","SS_ANTENPOU"].includes(k)&&landed&&!e.dead)e.nightmareUntil=g.time+5;
   if(twice&&!e.dead&&!e.removed)apply();
   if(g.mirages&&["SS_KAGENOMAI","SS_KUNAIWAIKYOKU","SS_SEKIENHOU","SS_REIKETSUHOU","SS_RAIDENPOU","SS_KINRYUUHOU","SS_ANTENPOU"].includes(k)){
    for(const m of g.mirages)if(m.until>g.time&&!e.dead&&!e.removed&&(!g.walk?.lineClear||g.walk.lineClear(m.x,m.y,e.x,e.y)))
     g.damageEnemy(e,Math.max(1,Math.round(.3*amount*(1+(mod.dmg??0)))),{...hit,...components,fromX:m.x,fromY:m.y,part:"海市蜃樓",survivorSecondary:true,...(s.magic?survivorMagicComponents(.3*ratio,mod.dmg??0):{})});
   }
   if(k==="ABC_ABYSS_SQUARE"&&index%3===0&&e===primary&&g.fxRoom?.())coffeePlayImpact(g,e,"str_abc_abyss_square_1");
   if(k==="WL_COMET"&&landed&&!e.dead)e.capsuleMagicPoisonUntil=g.time+20;
   if(k==="WL_FROSTMISTY"&&landed)e.mistyFrostUntil=g.time+10;
   if(bolt&&index+1<4+r){
    const choices=g.enemiesInRadius(e.x,e.y,96*Math.SQRT2).filter(t=>t!==e&&!t.dead&&!t.removed&&!(t.hiddenUntil>g.time)&&
     Math.max(Math.abs(t.x-e.x),Math.abs(t.y-e.y))<=96&&(!g.walk?.lineClear||g.walk.lineClear(e.x,e.y,t.x,t.y)));
    const next=choices.length?choices[Math.floor(ge()*choices.length)]:index<3&&!e.dead&&!e.removed?e:null;
    if(next)g.schedule(.65,()=>{
     if(next!==e&&g.walk?.lineClear&&!g.walk.lineClear(e.x,e.y,next.x,next.y))return;
     bolt=next;strike(index+1);
    });
   }
   if(k==="WL_DRAINLIFE"&&landed&&ge()*100<70+5*r)g.healPlayer(Math.floor(Math.min(hpBefore,dealt)*(5+5*r)/100));
   if(trapBonus&&!e.dead)g.damageEnemy(e,trapBonus,{src:s.id,part:"陷阱",final:true,survivorSecondary:true});
   if(e.dead)continue;
   // Apply the wound after the cast's last strike. Its own hits cannot
   // amplify one another, and misses alone never leave a wound.
   if(k==="MT_RUSH_QUAKE"&&landed)e.rushQuakeUntil=g.time+30;
   if(k==="SR_EARTHSHAKER"&&landed)e.earthShakerUntil=g.time+5;
   if(k==="IQ_OLEUM_SANCTUM"&&landed)e.upperOil={rank:r,until:g.time+upperDuration(s,r)};
   if(wounded){
    if(landed)wounded.add(e);
    if(index===Math.max(hits,1)-1&&wounded.has(e))e.upperCrow={rank:crowRank,until:g.time+upperDuration(s,r)};
   }
   if(!landed||survivorEnemyStatusImmune(e))continue;
   if(k==="AG_DESTRUCTIVE_HURRICANE"&&climax===2&&!index)archKnockBack(g,e,hit);
   if(k==="GN_HELLS_PLANT")survivorGunBleeding(g,e,r,20,ge,s.id,(5+5*r)/100);
   if(k==="RA_WUGBITE"||k==="WH_SOLIDTRAP")e.stunUntil=g.time+1+.4*r;
   if(k==="WH_SWIFTTRAP"||k==="DK_DRAGONIC_PIERCE")e.slowUntil=g.time+3;

   if(k==="GC_VENOMPRESSURE"&&g.loadout?.survivorConsumables)survivorNewPoison(g,e,(70+5*r)/100);
   if(k==="RK_PHANTOMTHRUST"&&g.walk.lineClear(e.x,e.y,g.player.x,g.player.y)){
    e.x=g.player.x+.15*(e.x-g.player.x);e.y=g.player.y+.15*(e.y-g.player.y);
   }

  }
 };
 if(randomField){
  // Two drops in a round share a time but roll independently. The last
  // Bloom blast covers the original garden, even if the last flower missed.
  const perRound=archDoubleDrop(k,climax)?2:1,rounds=(ticks-Number(bloomFinish))/perRound;
  const round=i=>{for(let j=0;j<perRound;j++)strike(i*perRound+j)};
  round(0);
  for(let i=1;i<rounds;i++)g.schedule(fieldTime*i/rounds*runeSpeed,()=>round(i));
  if(bloomFinish)g.schedule(fieldTime*runeSpeed,()=>strike(ticks-1));
  return;
 }
 if(crystalCenters){
  strike();
  if(crystalCenters.length)g.schedule(.09*runeSpeed,()=>{for(const point of crystalCenters)strike(1,null,point)});
  return;
 }
 if(k==="TR_SOUNDBLEND"){
  const prior=g.runes?.actionBeat;
  const encore=prior&&moveStyle(g)==="45,176"&&prior.key==="45,176"&&prior.other===g.runes.second&&
   ((!runeLive(prior.target)&&Math.round(g.time*60)-prior.last<=360)||prior.followUntil>g.time&&targets.includes(prior.target));
  g.schedule(encore?Math.min(.5,upperDuration(s,r)):upperDuration(s,r),()=>strike());return
 }
 if(k==="SU_CN_METEOR"){
  for(let i=1;i<=ticks;i++)g.schedule(runeSpeed*i*s.tickMs/1000,()=>strike(i-1));
  return;
 }
 strike();
 // Renewal skill.cpp 1c330583, one timer per target, no additional action lock.
 if(["SU_BITE","SU_SCRATCH","SU_SV_STEMSPEAR","SU_SCAROFTAROU","SU_PICKYPECK"].includes(k)&&upperLevel(g)>=30){
  const again=targets.filter(e=>!e.dead&&!e.removed&&(g.runes&&k==="SU_PICKYPECK"?runeRoll(g,132,Math.floor(upperLevel(g)/3)/100):ge()*100<Math.floor(upperLevel(g)/3)));
  if(again.length)g.schedule(survivorSharedAttackInterval(g)+survivorRenewalValue(s.delay,r)/1000,()=>{if(!g.player.dead)strike(0,again)});
 }
 if(k==="NC_MAGMA_ERUPTION")for(let i=1;i<=10;i++)g.schedule(i*.5,()=>{
  for(const e of g.enemiesInRadius(center.x,center.y,radius)){
   g.damageEnemy(e,800+200*r,{src:s.id,element:"fire",part:"技能"});
   if(!survivorEnemyStatusImmune(e)&&ge()<.1*r)e.upperBurnUntil=g.time+10;
  }
 });
 if(k==="RL_HAMMER_OF_GOD")g.survivorCoins=0;
 const interval=bombard?.25:s.tickMs?s.tickMs/1000:k==="TR_ROSEBLOSSOM"?.5:fieldTime?fieldTime/(k==="AG_ASTRAL_STRIKE"?ticks-1:ticks):s.target==="Ground"?.3:.09;
 for(let i=1;i<ticks;i++){
  const delay=meteor?Math.floor(i/2)*.5+(i%2)*1.5:nova?i*.3:gravity?i*.5:i*interval;
  g.schedule(delay*runeSpeed,()=>strike(i));
 }
 if(["IG_GRAND_JUDGEMENT","LG_MOONSLASHER","ABC_ABYSS_DAGGER","ABC_HIT_AND_SLIDING"].includes(k))upperPush(g,k,1,upperDuration(s,r));
 if(k==="SKE_RISING_SUN"){
  const phase=upperStacks(g,"sunPhase");
  if(phase<3)upperPush(g,"sunPhase",phase+1,upperDuration(s,r));
 }
 if(k==="GC_ROLLINGCUTTER"){
  upperPush(g,"spin",Math.min(10,upperStacks(g,"spin")+1),5);
  survivorStackCue(g,k,"spin",upperStacks(g,"spin"));
 }
 if(k==="GC_CROSSRIPPERSLASHER"||k==="SHC_IMPACT_CRATER")upperPush(g,"spin",0,0);
 if(k==="WH_CRESCIVE_BOLT")upperPush(g,"bolt",Math.min(3,upperStacks(g,"bolt")+1),3);
 if(k==="SHC_CROSS_SLASH"||k==="SHC_IMPACT_CRATER"){
  upperPush(g,"weaponCounter",1,upperDuration(s,r));
  g.addBuff?.("ro_"+s.id,1,upperDuration(s,r),s.id);
 }
 if(k==="SHC_ETERNAL_SLASH"){
  upperPush(g,"slash",Math.min(4,normal.hits),3);
  survivorStackCue(g,k,"slash",normal.hits);
 }
 if(k==="DK_DRAGONIC_AURA")survivorSetRenewalBuff(g,s.id,upperDuration(s,r),st=>{st.ext.highPhysical=(st.ext.highPhysical??1)*(1+.03*r)});
}
function geneticField(g,w,s,r,point,radius){
 const impact=center=>{
  const targets=g.enemiesInRadius(center.x,center.y,radius);
  if(targets.length)upperStrike(g,w,s,r,targets,center,0,targets[0]);
 };
 if(s.key==="GN_CRAZYWEED"){
  const offset=()=>32*(Math.floor(ge()*5)-2);
  const drop=()=>impact({x:point.x+offset(),y:point.y+offset()});
  drop();
  for(let i=1;i<3+Math.floor(r/2);i++)g.schedule(i*.15,drop);
  return;
 }
 const start=g.time,end=start+upperDuration(s,r);
 let next=start+.333;
 const pulse=()=>{
  if(g.player.dead||g.time>=end)return;
  impact(g.player);
  next+=.333;
  if(next<end)g.schedule(Math.max(0,next-g.time),pulse);
 };
 g.schedule(.333,pulse);
}
const windhawkFields=new Set(["WH_SOLIDTRAP","WH_FLAMETRAP","WH_SWIFTTRAP","WH_DEEPBLINDTRAP"]);
const upperTrapKeys=new Set(["RA_CLUSTERBOMB","RA_FIRINGTRAP","RA_ICEBOUNDTRAP"]);
function windhawkMastery(g){
 return g.stats.ext.renewalLoadout?.upperRanks?.ro_wh_advanced_trap??g.loadout.survivorPassiveRanks?.ro_wh_advanced_trap??0;
}
function windhawkField(g,s,r,release){
 const pulses=2*(upperDuration(s,r)+windhawkMastery(g));
 const speed=(g.runes&&runeFor(g,s.id,"刻")?.5:1)*(g.runeAura?1-.3*runeAura(g,"時"):1);
 release(0);
 for(let i=1;i<pulses;i++)g.schedule(i*.5*speed,()=>{if(!g.player.dead)release(i)});
}
// Trigger once after a successful cast, never once per hit or recursively.
function bioElementalBolt(g,e,index,rank){
  const key=elementalBolts[index];
  const s={key,id:upperId(key),magic:true,kro:6616+index,element:spiritElements[index],target:"Attack",hits:3};
  const w={id:s.id,mod:shadowBasicMod},radius=96*survivorAreaScale(g,w);
  upperStrike(g,w,s,rank,g.enemiesInRadius(e.x,e.y,radius),e,radius,e);
}
function frontierAfterCast(g,k,e){
 const trigger=g.stats.ext?.renewalLoadout?.skillWeapons?.gunTrigger;
 if(trigger?.cast===k)g.gunTrigger={...trigger,until:g.time+10};
 const ctx=g.stats.ext?.renewalLoadout,set=ctx?.capsuleProcs?.frontierSet,weapon=ctx?.capsuleProcs?.dimension;
 const depth=ctx?.capsuleProcs?.depthWeapon;
 const radiant=ctx?.capsuleProcs?.radiance,sky=ctx?.capsuleProcs?.sky;
 const bio=ctx?.capsuleProcs?.bio,b=bio?.id;
 const evil=ctx?.capsuleProcs?.evilBlades;
 if(evil&&k==="SS_HITOUAKUMU"){(g.capsuleUntil??={}).evilBlades=g.time+30;g.recomputeStats()}
 if(!set&&!weapon&&!depth&&!radiant&&!sky&&!bio&&!evil)return;
 const learned=key=>ctx.upperRanks?.[upperId(key)]??0;
 const start=seconds=>{
  (g.capsuleUntil??={}).frontierSet=g.time+seconds;
  g.recomputeStats();
 };
 const strike=(key,rank,self=false,granted=false)=>{
  if((g.runes&&liftBlocked(g,g)))return;
  if(!e||(!granted&&learned(key)<rank))return;
  const id=upperId(key),s=survivorRenewal[id],w={id,mod:shadowBasicMod};
  const origin=self||s.target==="Self"?g.player:e;
  const radius=survivorRenewalValue(s.area,rank)*32*survivorAreaScale(g,w);
  const targets=radius?g.enemiesInRadius(origin.x,origin.y,radius):[e];
  upperStrike(g,w,s,rank,targets,{x:origin.x,y:origin.y},radius,e);
 };
 if(sky){
  if(sky===550187&&k==="SH_CHUL_HO_BATTERING")strike("SH_HOGOGONG_STRIKE",7);
  if(sky===510199&&k==="ABC_CHASING_BREAK")strike("ABC_DEFT_STAB",10);
  if(sky===28145&&k==="MT_RUSH_STRIKE")strike("MT_POWERFUL_SWING",5);
  if(sky===700125&&k==="WH_CRESCIVE_BOLT")strike("WH_HAWKRUSH",5);
  if(sky===500134&&k==="HN_NAPALM_VULCAN_STRIKE")strike("WL_CHAINLIGHTNING",5,false,true);
  if(sky===550190&&k==="CD_ARBITRIUM")strike("CD_FRAMEN",5);
  if(sky===560086&&k==="IQ_THIRD_FLAME_BOMB")strike("SR_TIGERCANNON",10);
  if(sky===540122&&k==="SKE_STAR_LIGHT_KICK")strike("SKE_SKY_MOON",5);
  if(sky===540125&&k==="EM_PSYCHIC_STREAM")strike("EM_TERRA_DRIVE",5,true);
  if(sky===650062&&k==="SS_RAIDENPOU")strike("SS_REIKETSUHOU",10);
  if(sky===830047&&k==="NW_THE_VIGILANTE_AT_NIGHT")strike("NW_MIDNIGHT_FALLEN",5);
 }
 if(evil&&k==="SS_FUUMASHOUAKU"&&g.capsuleUntil?.evilBlades>g.time){
   const rank=learned("SS_FUUMAKOUCHIKU");
   if(rank>0)strike("SS_FUUMAKOUCHIKU",rank,true);
 }
 if(bio){
  const timed={550246:"SH_HYUN_ROKS_BREEZE",520072:"AT_SAVAGE_LUNGE",800055:"NW_MAGAZINE_FOR_ONE",590142:"MT_OVERDRIVE_PROTOCAL",540154:"SKE_SKY_SUN",550243:"CD_PNEUMATICUS_PROCELLA"};
  if(timed[b]===k){
   (g.capsuleUntil??={}).bio=g.time+([800055,590142,550246].includes(b)?30:60);
   g.recomputeStats();
  }
  if((b===570111||b===580110)&&k==="TR_FUGUE_DES_FLECHES"&&learned("TR_ROSEBLOSSOM")>=5)strike("TR_ROSEBLOSSOM",4);
  if(b===560105&&k==="IQ_BROKENHEAVEN"&&learned("IQ_THIRD_PUNISH")>=5)strike("IQ_THIRD_PUNISH",4);
  if(b===700148&&k==="WH_CRESCIVE_BOLT"&&learned("WH_FRAGMENT_BOLT")>=5&&!(g.runes&&liftBlocked(g,g))&&ge()<.35)strike("WH_FRAGMENT_BOLT",5);
  if(b===500166&&k==="BO_DUST_EXPLOSION"&&learned("BO_MYSTERY_POWDER")>=5)strike("BO_MYSTERY_POWDER",4);
  if(b===610105&&k==="SHC_SAVAGE_IMPACT"&&learned("SHC_CROSS_SLASH")>=5)strike("SHC_CROSS_SLASH",4);
  if(b===510242&&e&&k==="ABC_ABYSS_FLAME"&&learned(k)>=5&&!(g.runes&&liftBlocked(g,g))&&ge()<.7)bioElementalBolt(g,e,0,5);
  if(b===540154&&k==="SKE_SUNSET_BLAST")strike("SKE_NOON_BLAST",5);
  if(b===500165&&bio.shield>=12&&k==="IG_IMPERIAL_PRESSURE"&&learned("IG_JUDGEMENT_CROSS")>=7&&!(g.runes&&liftBlocked(g,g))&&ge()<.4)strike("IG_JUDGEMENT_CROSS",7);
  if(b===550245&&k==="HN_JUPITEL_THUNDER_STORM")strike("HN_NAPALM_VULCAN_STRIKE",10);
  if(b===650069&&k==="SS_KAGEGEKIRYU"&&learned("SS_KAGEGISSEN")>=10)strike("SS_KAGEGISSEN",7);
  if(b===550244&&k==="SOA_TALISMAN_OF_FOUR_BEARING_GOD"&&learned("SOA_FIELD_OF_KIRIN")>=5)strike("SOA_FIELD_OF_KIRIN",4);
  if(b===550243&&k==="CD_LEX_EXPIATRIX"&&g.capsuleUntil?.bio>g.time)strike("CD_ARBITRIUM",7,false,true);
 }
 if(radiant===550235&&k==="SOA_TALISMAN_OF_RED_PHOENIX")strike("SOA_TALISMAN_OF_BLACK_TORTOISE",4);
 if(radiant===540147&&k==="CD_PUNITIO")strike("CD_PETITIO",7);
 if(radiant===500159&&k==="HN_SHIELD_CHAIN_RUSH")strike("IG_SHIELD_SHOOTING",3,false,true);
 if(radiant===540142&&k==="SKE_NOON_BLAST"&&upperActive(g,"SKE_ENCHANTING_SKY"))strike("SKE_SKY_SUN",5);
 if(radiant===650067&&k==="SS_KAGEGISSEN")strike("SS_KAGEGEKIRYU",5);
 if(radiant===550227&&k==="EM_TERRA_DRIVE")strike("EM_VENOM_SWAMP",5,true);
 if(radiant===550227&&k==="EM_DIAMOND_STORM")strike("EM_LIGHTNING_LAND",5,true);
 if((radiant===986817||radiant===986717)&&k==="TR_METALIC_FURY")strike("TR_RHYTHMICAL_WAVE",3);
 if(e&&((radiant===600088&&k==="DK_SERVANT_W_CLEAVE")||(b===600091&&learned("DK_SERVANTWEAPON")>=5&&["DK_HACKANDSLASHER","DK_STORMSLASH"].includes(k))))
  !(g.runes&&liftBlocked(g,g))&&upperSummon(g,"DK_SERVANTWEAPON",b===600091?4:3,(key,ratio,magic,element,numbers)=>{
   if(!e.dead&&!e.removed)return g.damageEnemy(e,Math.max(1,Math.round(g.stats.atk*ratio/100)),{src:upperId(key),part:"技能追擊",survivorNumbers:numbers,survivorFollowNumbers:true,element,survivorAttackKind:"weapon",survivorSecondary:true});
  },e);
 if(depth&&e){
  const follow=key=>{const rank=learned(key);if(rank>0)strike(key,rank)};
  switch(depth){
   case 650046:if(k==="KO_JYUMONJIKIRI")follow("SS_KAGEGISSEN");break;
   case 650047:if(k==="SS_SEKIENHOU")follow("SS_RAIDENPOU");break;
   case 550133:if(k==="HN_NAPALM_VULCAN_STRIKE"&&!(g.runes&&liftBlocked(g,g))&&ge()<.5)strike("AG_SOUL_VC_STRIKE",5,false,true);break;
   case 550131:if(k==="SOA_TALISMAN_OF_BLUE_DRAGON")follow("SOA_TALISMAN_OF_RED_PHOENIX");break;
   case 550132:if(k==="SOA_TALISMAN_OF_WHITE_TIGER")follow("SOA_TALISMAN_OF_BLACK_TORTOISE");break;
   case 550159:if(k==="SH_CHUL_HO_SONIC_CLAW")follow("SH_CHUL_HO_BATTERING");break;
   case 620037:if(k==="MT_MIGHTY_SMASH"&&g.survivorMado!=="on")follow("NC_AXETORNADO");break;
   case 540079:case 540080:
    if(k===(depth===540079?"EM_DIAMOND_STORM":"EM_TERRA_DRIVE")&&g.survivorElementalSpirit?.startsWith("high_"))follow("EM_ELEMENTAL_BUSTER");break;
   case 580061:case 570062:if(k==="TR_METALIC_FURY")follow("WM_REVERBERATION");break;
   case 580062:case 570063:if(k==="TR_RHYTHMSHOOTING")follow("TR_SOUNDBLEND");break;
   case 810040:if(k==="NW_ONLY_ONE_BULLET")follow("NW_SPIRAL_SHOOTING");break;
   case 840032:if(k==="NW_SPIRAL_SHOOTING")follow("NW_WILD_FIRE");break;
   case 550130:if(k==="CD_ARBITRIUM"&&learned("AB_ADORAMUS"))strike("AB_ADORAMUS",learned("AB_ADORAMUS"));break;
   case 530060:if(k==="IG_RADIANT_SPEAR")follow("LG_CANNONSPEAR");break;
   case 600054:if(k==="DK_HACKANDSLASHER")follow("RK_IGNITIONBREAK");break;
   case 610065:
    if(learned("GC_ROLLINGCUTTER")&&learned("SHC_IMPACT_CRATER")){
     if(k==="GC_PHANTOMMENACE")follow("GC_ROLLINGCUTTER");
     if(k==="GC_PHANTOMMENACE"||k==="GC_ROLLINGCUTTER")follow("SHC_IMPACT_CRATER");
    }break;
   case 640049:if(k==="AG_CRIMSON_ARROW")follow("AG_STORM_CANNON");break;
   case 640050:if(k==="AG_ROCK_DOWN")follow("AG_FROZEN_SLASH");break;
   case 700093:if(k==="WH_CRESCIVE_BOLT"){
    const id="ro_sn_sharpshooting",rank=ctx.upperRanks?.[id]??0;
    if(!(g.runes&&liftBlocked(g,g))&&rank>0)survivorRenewalAttack(g,{id,survivorEquipmentProcRank:rank,element:ctx.attackElement?.toLowerCase()??"neutral",mod:()=>({dmg:0,hit:{survivorEquipmentProc:true}})},survivorRenewal[id],{e});
   }break;
   case 700094:if(k==="WH_HAWKRUSH"&&!(g.runes&&liftBlocked(g,g))&&ge()<.5)follow("WH_HAWKBOOMERANG");break;
   case 510139:if(k==="ABC_DEFT_STAB")follow("ABC_ABYSS_DAGGER");break;
   case 530054:if(k==="IG_OVERSLASH")follow("LG_OVERBRAND");break;
   case 540082:if(k==="SKE_DAWN_BREAK")follow("SKE_MIDNIGHT_KICK");break;
   case 540083:if(k==="SKE_SUNSET_BLAST")follow("SKE_NOON_BLAST");break;
   case 560060:
    if(learned("IQ_SECOND_FLAME")&&learned("IQ_THIRD_FLAME_BOMB")){
     if(k==="IQ_FIRST_BRAND")follow("IQ_SECOND_FLAME");
     if(k==="IQ_FIRST_BRAND"||k==="IQ_SECOND_FLAME")follow("IQ_THIRD_FLAME_BOMB");
    }break;
   case 590080:if(k==="BO_EXPLOSIVE_POWDER")follow("GN_CART_TORNADO");break;
  }
 }
 if(weapon){
  const startWeapon=seconds=>{
   (g.capsuleUntil??={}).dimension=g.time+seconds;
   g.recomputeStats();
  };
  switch(weapon.id){
   case 550195:if(k==="SOA_TALISMAN_OF_WHITE_TIGER"&&learned(k)>=5)strike("SOA_TALISMAN_OF_BLACK_TORTOISE",5,true,true);break;
   case 540114:if(["EM_DIAMOND_STORM","EM_TERRA_DRIVE"].includes(k)&&g.survivorElementalSpirit?.startsWith("high_"))strike("EM_ELEMENTAL_BUSTER",10);break;
   case 840039:if(k==="NW_SPIRAL_SHOOTING"&&upperActive(g,"NW_HIDDEN_CARD"))strike("NW_WILD_FIRE",5);break;
   case 540119:if(k==="CD_EFFLIGO")startWeapon(30);break;
   case 570090:case 580090:if(k==="TR_SOUNDBLEND")startWeapon(30);break;
   case 590111:if(k==="MT_ENERGY_CANNONADE")startWeapon(30);break;
   case 510205:if(k==="AT_TEMPEST_FLAP")startWeapon(30);break;
   case 550196:if(k==="SH_HOWLING_OF_CHUL_HO")startWeapon(30);break;
   case 650061:if(k==="SS_TOKEDASU")startWeapon(30);break;
   case 540115:
    // upperStrike only deals damage. Explicitly follow each link once, without re-entering the cast scheduler.
    if(upperActive(g,"SKE_ENCHANTING_SKY")&&learned("SKE_DAWN_BREAK")>=5&&learned("SKE_MIDNIGHT_KICK")>=5){
     if(k==="SKE_SKY_MOON")strike("SKE_DAWN_BREAK",5);
     if(k==="SKE_SKY_MOON"||k==="SKE_DAWN_BREAK")strike("SKE_MIDNIGHT_KICK",5);
    }
    break;
   case 530074:
    if(k==="IG_GRAND_JUDGEMENT")startWeapon(60);
    if(k==="IG_RADIANT_SPEAR"&&g.capsuleUntil?.dimension>g.time)strike("LG_CANNONSPEAR",5);
    break;
   case 700121:if(k==="ABC_HIT_AND_SLIDING")startWeapon(30);break;
   case 610089:if(k==="SHC_CROSS_SLASH")startWeapon(20);break;
   case 560088:if(k==="IQ_SECOND_FLAME")strike("IQ_THIRD_FLAME_BOMB",5);break;
   case 700127:if(k==="WH_WILD_WALK")startWeapon(30);break;
  }
 }
 if(ctx?.capsuleProcs?.frontierHuuma&&k==="SS_SHIMIRU")strike("SS_KUNAIKAITEN",5,true);
 if(!set)return;
 switch(set.job){
  case "alitea":if(k==="AT_SAVAGE_LUNGE")start(30);break;
  case "shinkiro":
   if(k==="SS_HITOUAKUMU"&&learned("SS_FUUMAKOUCHIKU")>=10)start(90);
   if(k==="KO_HUUMARANKA"&&capsuleFrontierActive(g,ctx))strike("SS_FUUMAKOUCHIKU",10);
   break;
  case "hyper_novice":
   if(capsuleFrontierActive(g,ctx)){
    if(k==="HN_JUPITEL_THUNDER_STORM")strike("AG_TORNADO_STORM",5,false,true);
    if(k==="HN_JACK_FROST_NOVA")strike("AG_RAIN_OF_CRYSTAL",5,true,true);
   }break;
  case "soul_ascetic":
   if(k==="SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS"&&learned("SOA_TALISMAN_OF_WHITE_TIGER")>=5&&learned("SOA_TALISMAN_OF_BLACK_TORTOISE")>=5)start(60);
   if(g.capsuleUntil?.frontierSet>g.time){
    if(k==="SOA_TALISMAN_OF_BLUE_DRAGON")strike("SOA_TALISMAN_OF_WHITE_TIGER",5,true);
    if(k==="SOA_TALISMAN_OF_RED_PHOENIX")strike("SOA_TALISMAN_OF_BLACK_TORTOISE",5);
   }break;
  case "spirit_handler":if(k==="SH_HYUN_ROK_SPIRIT_POWER"&&capsuleFrontierActive(g,ctx)&&!(g.runes&&liftBlocked(g,g))&&ge()<0.4)strike("SH_HYUN_ROKS_BREEZE",7);break;
  case "meister":if(k==="MT_RUSH_STRIKE")strike("MT_POWERFUL_SWING",5);break;
  case "night_watch":if(k==="NW_SPIRAL_SHOOTING")strike("NW_WILD_SHOT",4);break;
  case "cardinal":
   if(k==="CD_REPARATIO")start(60);
   if(k==="CD_DIVINUS_FLOS"&&g.capsuleUntil?.frontierSet>g.time)strike("AB_ADORAMUS",10);
   break;
  case "dragon_knight":
   if((k==="DK_HACKANDSLASHER"||k==="DK_SERVANT_W_PHANTOM")&&learned("DK_SERVANTWEAPON")>=4&&e)
    !(g.runes&&liftBlocked(g,g))&&upperSummon(g,"DK_SERVANTWEAPON",4,(key,ratio,magic,element,numbers)=>{
     if(!e.dead&&!e.removed)return g.damageEnemy(e,Math.max(1,Math.round(g.stats.atk*ratio/100)),{src:upperId(key),part:"技能追擊",survivorNumbers:numbers,survivorFollowNumbers:true,element,survivorAttackKind:"weapon",survivorSecondary:true});
    },e);
   break;
  case "shadow_cross":if(k==="SHC_SAVAGE_IMPACT")strike("SHC_CROSS_SLASH",4);break;
  case "imperial_guard":if(k==="IG_IMPERIAL_CROSS")strike("IG_OVERSLASH",10);break;
  case "inquisitor":if(k==="IQ_MASSIVE_F_BLASTER")start(15);break;
  case "windhawk":if(k==="WH_WILD_WALK")start(30);break;
  case "biolo":
   if(k==="BO_DUST_EXPLOSION"&&capsuleFrontierActive(g,ctx))strike("BO_EXPLOSIVE_POWDER",5,true);
   break;
  case "sky_emperor":
   if(k==="SKE_NOON_BLAST"&&capsuleFrontierActive(g,ctx)){
    strike("SKE_SKY_SUN",5);strike("SKE_SUNSET_BLAST",5);
   }
   break;
 }
}
// The orbit belongs to the buff, not the 300 ms damage pulse.
function survivorKnifeOrbit(g,active){
 if(!g.fxLayer||!g.fxRoom?.(true))return;
 const art=survivorVariantArt("SHC_DANCING_KNIFE");
 const start=g.time,player=g.player;
 const intro=re.strs?.get(art?.begin)?.data;
 if(!intro?.ready)return;
 const split=intro.maxKey/intro.fps;
 if(!(split>0))return;
 function phase(id,loop){
  if(!g.fxRoom(true)||!re.strs.get(id)?.data.ready)return;
  const fx=xt(id,player.x,player.y,1);
  if(!fx)return;
  const pose=fx.update.bind(fx);
  fx.anchor=player;
  fx.update=()=>{
   if(!active())return true;
   const elapsed=Math.max(0,g.time-start);
   fx.view.visible=(elapsed>=split)===loop;
   if(!fx.view.visible)return !loop;
   fx.t=1000*(loop?(elapsed-split)%(fx.end/fx.data.fps):elapsed);
   return pose(0);
  };
  fx.update();
  g.addFx(fx);
  return fx;
 }
 const head=phase(art.begin,false),tail=phase(art.loop,true);
 if(head)survivorPlaceBottom(head,phase(art.bottom_begin,false));
 if(tail)survivorPlaceBottom(tail,phase(art.bottom_loop,true));
}
function upperStartDancingKnife(g,w,s,r){
 const dagger=()=>g.stats.ext?.renewalLoadout?.weaponType==="Dagger";
 if(!dagger()||g.player.dead||upperActive(g,s.key))return false;
 // The buff owns its pulse chain. A replaced or cancelled entry cannot tick again.
 survivorSetRenewalBuff(g,s.id,Infinity,()=>{});
 const entry=g.survivorRenewalBuffs.get(s.id);
 survivorKnifeOrbit(g,()=>!g.player.dead&&dagger()&&g.survivorRenewalBuffs.get(s.id)===entry);
 const pulse=()=>{
  if(g.survivorRenewalBuffs.get(s.id)!==entry)return;
  if(!dagger()||g.player.dead){
   g.survivorRenewalBuffs.delete(s.id);
   g.survivorPermanentSkills?.delete(s.id);
   g.buffs?.delete("ro_"+s.id);
   return;
  }
  const radius=64*survivorAreaScale(g,w),p=g.player;
  const targets=g.enemiesInRadius(p.x,p.y,radius).filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>g.time));
  if(targets.length){
   upperStrike(g,w,s,r,targets,p,radius,targets[0]);
   const fx=survivorUpperArt(s);
   if(fx&&re.strs?.get(fx)?.data.ready)survivorUpperImpact(g,p,fx);
  }
  g.schedule(g.runes&&runeBy(g,63)?Math.max(.1,Math.min(.3,survivorActionInterval(g))):.3,pulse);
 };
 g.schedule(g.runes&&runeBy(g,63)?Math.max(.1,Math.min(.3,survivorActionInterval(g))):.3,pulse);
 return true;
}
// Special casts which finish before the normal field/impact path still need their cue.
function survivorUpperCast(g,w,s,aim){
 const count=g.fx?.length;
 const ok=survivorUpperResolve(g,w,s,aim);
 if(ok===true&&s.key?.startsWith("SU_"))doramLandTrigger(g,s.key);
 if(ok===true&&s.druid)drAfterCast(g,w,s,survivorBaseSkillRank(g,w),aim);
 if(ok===true&&count!==undefined&&g.fx?.length===count&&g.fxRoom?.()&&s.key!=="SHC_DANCING_KNIFE"&&
    !upperVisualSeconds(g,s,survivorBaseSkillRank(g,w))){
   const fx=survivorUpperArt(s,g,survivorBaseSkillRank(g,w));
   if(fx&&re.strs?.get(fx)?.data.ready)survivorUpperImpact(g,s.target==="Self"?g.player:aim?.e??g.player,fx);
 }
 if(ok===true&&s.tier===4&&s.kind==="highSupport"&&!s.control&&typeof survivorSupportCue==="function")survivorSupportCue(g,s);
 return ok;
}
// db/re, acolyte/flashcombo.cpp and skill.cpp 3887. The three linked skills
// use learned ranks. Tiger Cannon is centered on the marked target and does
// not require Fury or receive the manual Fallen Empire combo multiplier.
const upperFlashSteps=[["SR_DRAGONCOMBO",0],["SR_FALLENEMPIRE",.75],["SR_TIGERCANNON",1.25]];
function upperFlashCombo(g,w,s,r,target){
 const ranks=g.stats.ext.renewalLoadout.upperRanks;
 const inReach=e=>e&&e!==g.player&&!e.dead&&!e.removed&&!(e.hiddenUntil>g.time)&&
  Math.max(Math.abs(e.x-g.player.x),Math.abs(e.y-g.player.y))<96;
 if(!inReach(target))return false;
 const extra=survivorExtraTargetCount(w,g);
 const selected=extra?[...new Set([target,...g.priorityEnemies(extra+1,w.reach(g))])].filter(inReach).slice(0,extra+1):[target];
 g.flashComboUntil=g.time+1.25;
 survivorSetRenewalBuff(g,s.id,upperDuration(s,r),stats=>{(stats.ext.upper??={}).flashCombo=r});
 for(const [key,delay] of upperFlashSteps){
  const id=upperId(key),skill=survivorRenewal[id],rank=ranks[id];
  const fire=()=>{
   if(g.player.dead||g.state==="over")return;
   const live=selected.filter(inReach),primary=live[0];
   if(!primary)return;
   const radius=survivorRenewalValue(skill.area,rank)*32*survivorAreaScale(g,w);
   // Overlapping Tiger Cannon areas still represent a single activation.
   const targets=radius?[...new Set(live.flatMap(e=>g.enemiesInRadius(e.x,e.y,radius)))]:live;
   upperStrike(g,{id,element:w.element,mod:game=>w.mod(game)},skill,rank,targets,{x:primary.x,y:primary.y},radius,primary);
  };
  if(delay)g.schedule(delay,fire);else fire();
 }
 return true;
}
function survivorUpperResolve(g,w,s,aim){
 const r=survivorBaseSkillRank(g,w),k=s.key;
 if(!survivorUpperReady(g,s,r))return false;
 if(k==="SO_FIREWALK"||k==="SO_ELECTRICWALK"){
  const other=upperId(k==="SO_FIREWALK"?"SO_ELECTRICWALK":"SO_FIREWALK");
  if(g.survivorPermanentSkills?.has(other))return false;
  g.survivorRenewalBuffs?.delete(other);
 }
 if(g.survivorPermanentSkills?.has(s.id)&&upperActive(g,k)){
  if(k==="SU_BUNCHOFSHRIMP"){
   const heal=Math.floor((upperLevel(g)+g.stats.int)/5)*15;
   g.healPlayer(Math.floor(heal*(g.stats.ext.renewalLoadout.castHeal?.healRate??1)));
  }else for(const name of doramCures)delete g.survivorPlayerStatuses[name];
  return true;
 }
 if(k==="SR_FLASHCOMBO")return upperFlashCombo(g,w,s,r,aim?.e);
 if(k==="SHC_DANCING_KNIFE")return upperStartDancingKnife(g,w,s,r);
 let focus=g.player;
 const handled=fourSpecialCast(g,w,s,r,aim);
 if(handled!==undefined)return handled;
 if(k==="NC_SELFDESTRUCTION"){
  if(!(g.manualDestructUntil>g.time))return false;
  g.manualDestructUntil=0;
  const ctx=g.stats.ext.renewalLoadout,level=upperLevel(g);
  const raw=(r+1)*((ctx.upperRanks?.ro_nc_mainframe??0)+8)*(g.stats.vit+((g.sp??survivorDamageSp.meister)+(g.stats.ext?.renewalLoadout?.formulaSp??0)));
  const damage=g.hp+(level>100?Math.floor(raw*level/100):raw);
  const {x,y}=g.player,radius=survivorRenewalValue(s.area,r)*32*survivorAreaScale(g,w);
  for(const e of g.enemiesInRadius(x,y,radius))if(!e.dead&&!e.removed&&(!g.walk?.lineClear||g.walk.lineClear(x,y,e.x,e.y)))
   g.damageEnemy(e,damage,{src:s.id,part:"技能",element:"neutral",survivorAttackKind:"weapon"});
  survivorSelectAttackElement(g,"mado","off");
  if(typeof document!=="undefined"&&typeof W!=="undefined"&&W===g)survivorBindAttackElementSelectors(g);
  return true;
 }
 if(k==="RL_RICHS_COIN"){g.survivorCoins=10;return true}
 if(k==="NW_TACTICAL_REPOSITIONING"||k==="RL_FALLEN_ANGEL"){
  const p=g.player,e=aim?.e;
  if(!e||e.dead||e===p)return false;
  const dx=e.x-p.x,dy=e.y-p.y,len=Math.hypot(dx,dy);
  for(let distance=Math.min(288,len-32);distance>0;distance-=32){
   const x=p.x+dx*distance/len,y=p.y+dy*distance/len;
   if(g.walk?.lineClear&&!g.walk.lineClear(p.x,p.y,x,y)||g.walk?.walkable&&!g.walk.walkable(x,y)||!survivorSkillLandingSafe(g,x,y))continue;
   Object.assign(p,{x,y});if(k==="RL_FALLEN_ANGEL")g.fallenUntil=g.time+2;return true;
  }
  return false;
 }
 if(k==="SOA_SOUL_GATHERING"){
  upperSpiritEnergy(g).count=5+(g.stats.ext.upper.soulCapacity??0);
 }else if(k==="SU_TUNAPARTY"){
  g.tunaShield={hp:Math.floor(g.stats.maxHp*r/10)*(g.stats.ext.upper?.seaSpirit?2:1),until:g.time+30};
 }else if(k==="SOA_TOTEM_OF_TUTELARY"){
  g.spiritTotem={x:g.player.x,y:g.player.y,r,next:g.time+2,until:g.time+upperDuration(s,r)};
 }else if(k==="SU_TUNABELLY"){
  g.healPlayer(Math.floor(g.stats.maxHp*(20*r-10)/100));
 }else if(k==="SH_KI_SUL_WATER_SPRAYING"){
  const ctx=g.stats.ext.renewalLoadout,mastery=ctx.upperRanks?.ro_sh_mystical_creature_mastery??0;
  const linked=spiritLinked(g,"KI_SUL");
  const value=(500*r+100*mastery)*(linked?1.5:1)+5*g.stats.int;
  // Each point of CRT is already included in H.PLUS.
  const hplus=ctx.traits?.hplus??ctx.traitValues?.CRT??0;
  upperRuneHeal(g,131,Math.floor(value*(100+hplus)*upperLevel(g)/10000));
 }else if(["AB_CHEAL","AB_HIGHNESSHEAL","CD_DILECTIO_HEAL","CD_REPARATIO"].includes(k)){
  cardinalHeal(g,k,r);
 }else if(k==="AB_PRAEFATIO"){
  if(!survivorApplyKyrieShield(g,s.id,r,upperDuration(s,r)))return false;
  g.survivorKyrie.hits=6+r;g.survivorKyrie.hp+=2;
 }else if(k==="SR_GENTLETOUCH_CURE"){
  g.healPlayer(120*r+Math.floor(g.stats.maxHp*r/100));
  const states=g.survivorPlayerStatuses;
  if(upperCureStatuses.some(a=>states?.[a]>g.time)){
   const chance=5*r+Math.floor((g.stats.dex+upperLevel(g))/4)-1-Math.floor(ge()*10);
   if(ge()*100<chance){
    for(const a of upperCureStatuses)delete states[a];
    g.recomputeStats();
   }
  }
 }else if(upperBuff[k]){
  if(k==="SS_SHINKIROU_GUNSHU"){
   const clones=[[0,-64],[64,32],[-64,32]].map(([x,y])=>({x:g.player.x+x,y:g.player.y+y,until:g.time+20}));
   if(g.walk?.walkable&&clones.some(m=>!g.walk.walkable(m.x,m.y)))return false;
   g.mirages=clones;
   return true;
  }
  if(k==="SS_NOBORU")g.survivorPermanentSkills?.add(s.id);
  if(k==="IG_GUARDIAN_SHIELD"){g.upperBarrier=Math.floor(Math.floor(g.stats.maxHp*.3)*.25*r)+15*(g.stats.ext.renewalLoadout?.traitValues?.STA??0);if(g.runes&&runeBy(g,13))runeBy(g,13).shield=g.upperBarrier}
  if(k==="LG_KINGS_GRACE"&&g.survivorPlayerStatuses)for(const status of upperGraceStatuses)delete g.survivorPlayerStatuses[status];
  if(k==="LG_EXEEDBREAK")g.upperNext=true;
  if(k==="CG_MOONLIT")upperMoonlit(g);
  if(k==="KO_ZANZOU"){upperDecoy(g,r,upperDuration(s,r));return true;}
  if(k==="KO_YAMIKUMO"){g.survivorHideSkill="hiding";g.hiddenUntil=g.time+upperDuration(s,r);return true;}
  if(k==="OB_ZANGETSU")g.crescentAtk=g.hp%2===0?Math.floor(upperLevel(g)/3)+20*r:-Math.floor(upperLevel(g)/3)-30*r;
  if(k==="KG_KAGEMUSYA")g.shadowBlocks=2*r;
  if(k==="AB_LAUDAAGNUS"||k==="AB_LAUDARAMUS"){
   const keys=k==="AB_LAUDAAGNUS"?["freeze","stone","blind","burning","freezing","crystalize"]:["sleep","stun","mandragora","silence","deepSleep"];
   if(keys.some(key=>g.survivorPlayerStatuses?.[key]>g.time)){
    if(ge()<.6+.1*r){for(const key of keys)delete g.survivorPlayerStatuses[key];g.recomputeStats()}
    return true;
   }
  }
  if(k==="AB_EPICLESIS"){
   const point={x:g.player.x,y:g.player.y},duration=upperDuration(s,r);
   for(let i=0;i<duration;i+=3){
    const pulse=()=>{
     if(g.player.dead||Math.hypot(g.player.x-point.x,g.player.y-point.y)>64)return;
     survivorSetRenewalBuff(g,s.id,3,stats=>survivorUpperApply(stats,s,r));
     g.healPlayer(Math.floor(g.stats.maxHp*(3+Math.floor((r-1)/2))/100));
    };
    if(i)g.schedule(i,pulse);else pulse();
   }
   return true;
  }
  const interval=k==="AB_RENOVATIO"?5:k==="CD_MEDIALE_VOTUM"?2:k==="NV_HELPANGEL"||k==="KO_MEIKYOUSISUI"||k==="LG_KINGS_GRACE"||k==="WM_FRIGG_SONG"?1:k==="LG_SHIELDSPELL"&&r===1?3:k==="LG_INSPIRATION"?5:0;
  if(interval){
   const tick=()=>{
    if(!upperActive(g,k))return;
    if(k==="AB_RENOVATIO")g.healPlayer(Math.floor(g.stats.maxHp*(4+r)/100));
    else if(k==="CD_MEDIALE_VOTUM")cardinalHeal(g,k,r);
    else if(k==="LG_INSPIRATION")g.hp=Math.max(1,g.hp-Math.floor(g.stats.maxHp*(35-5*r)/1000));
    else if(k==="NV_HELPANGEL")g.healPlayer(1000);
    else if(k==="KO_MEIKYOUSISUI")g.healPlayer(Math.floor(g.stats.maxHp*r/50));
    else if(k==="WM_FRIGG_SONG")g.healPlayer(80+20*r);
    else g.healPlayer(Math.floor(g.stats.maxHp*3/100));
    g.schedule(interval,tick);
   };
   if(k==="LG_KINGS_GRACE"){
    // Schedule exactly five pulses, before the expiry event, even on a coarse game tick.
    for(let i=1;i<=5;i++)g.schedule(i,()=>{
     if(!g.player.dead&&g.survivorRenewalBuffs?.has(s.id))g.healPlayer(Math.floor(g.stats.maxHp*(3+r)/100));
    });
   }else g.schedule(interval,tick);
  }
  if(k==="GC_POISONINGWEAPON"){
   const poison=g.loadout.survivorConsumables.poison;
   survivorSetRenewalBuff(g,s.id,Infinity,stats=>{
    stats.ext.newPoison=poison;
    if(poison===12717)stats.speedMult*=1.5;
    if(poison===12722){
     // Basic and skill critical modifiers read separate fields, as for chest rewards.
     stats.ext.runCritical=(stats.ext.runCritical??0)+15;
     stats.critMult=(stats.critMult??1.4)+.15;
    }
    if(poison===12720)stats.regen+=stats.maxHp*.01;
   });
  }else survivorSetRenewalBuff(g,s.id,upperDuration(s,r),stats=>survivorUpperApply(stats,s,r));
  if(k==="ALL_FULL_THROTTLE"){
   const duration=upperDuration(s,r);
   g.hp=g.runeAura?runeHpCap(g):g.stats.maxHp;
   // The buff expiry already recomputes stats at the start of the ten-second rebound.
   g.throttleReboundEnd=g.time+duration+10;
   g.schedule(duration+10,()=>g.recomputeStats());
  }
  if(k==="HN_OVERCOMING_CRISIS")g.hp=g.stats.maxHp;
  if(k==="NV_HELPANGEL"&&g.stats.ext.renewalLoadout?.angelMagic){
   const bonus=g.stats.ext.renewalLoadout.angelMagic;
   survivorSetRenewalBuff(g,"costume_angel_magic",300,stats=>{
    const ctx=stats.ext.renewalLoadout,aff=ctx.affinityRates??{},elements=aff.magicAttackElement??{};
    stats.ext.renewalLoadout={...ctx,affinityRates:{...aff,magicAttackElement:{...elements,all:(elements.all??0)+bonus}}};
   });
  }
  if(k==="RL_P_ALTER")g.platinumShield=Math.floor(g.stats.maxHp*r/20);
  if(k==="SO_FIREWALK"||k==="SO_ELECTRICWALK")fourTrail(g,s,r,!!w.survivorEquipmentProcRank);
 }else{
  const e=aim?.e;
  if(!e||e.dead||e.removed||e===g.player||e.hiddenUntil>g.time)return false;
  if(aim.chain){
   const v=footwork[k],d=w.reach(g);
   if(!v||moveStyle(g)!==aim.chain||v[0]!==aim.chain||!g.survivorCanHit(e)||Math.hypot(e.x-g.player.x,e.y-g.player.y)>d+v[1])return false;
   if(k==="AT_ALPHA_CLAW"){
    const pos=survivorDashLanding(g,e,d+v[1],false,d-2);if(pos)Object.assign(g.player,pos);
   }
  }
  if(s.target!=="Self")focus=e;
  if(aim.zone26==="16,216"&&k==="AG_DESTRUCTIVE_HURRICANE"&&moveStyle(g)===aim.zone26&&adjacent24(g,e,aim.zone26)&&g.survivorCanHit(e)&&Math.hypot(e.x-g.player.x,e.y-g.player.y)<=448&&(!g.walk?.lineClear||g.walk.lineClear(g.player.x,g.player.y,e.x,e.y)))focus=e;
  const climax=g.stats.ext?.upper?.climax;
  if(s.druid&&!(g.runes&&runeSkill(g,s.id)?.id===135)&&!drApproach(g,s,e))return false;
  const size=s.druid===6581&&drMadness(g)>=2?3:s.druid&&[6578,6579,6580].includes(s.druid)&&drMadness(g)>=2?s.area+1:upperCastArea(g,s,r);
  const radius=(k==="RL_H_MINE"?0:size??survivorRenewalValue(s.area,r))*32*survivorAreaScale(g,w);
  if(k==="RK_IGNITIONBREAK"&&g.runes&&runeSkill(g,s.id)?.id===7&&
    !runeNear(g,g.player,radius).length&&Math.hypot(e.x-g.player.x,e.y-g.player.y)<=192)focus=e;
  const targets=aim.chain&&k==="AT_ALPHA_CLAW"?[e]:s.druid?radius?drTargets(g,s,e,radius,r):[e]:k==="DK_SERVANT_W_PHANTOM"||k==="DK_SERVANT_W_DEMOL"?servantTargets(g,w,k,focus):
   k==="DK_SERVANT_W_SIGN"||k==="HN_MEGA_SONIC_BLOW"?[e]:climax&&archRandomField(k)||climax===5&&(k==="AG_CRYSTAL_IMPACT"||k==="AG_DESTRUCTIVE_HURRICANE")?upperSquare(g,focus,radius):
   radius?g.enemiesInRadius(focus.x,focus.y,radius):[e,...g.priorityEnemies(survivorExtraTargetCount(w,g)+1,w.reach(g)).filter(o=>o!==e).slice(0,survivorExtraTargetCount(w,g))];
  const live=[...new Set(targets)].filter(o=>!o.dead&&!o.removed&&!(o.hiddenUntil>g.time));
  if(!live.length)return false;
  if(s.druid===6561)drIceMist(g,w,s,r,e);
  if(k==="ABC_HIT_AND_SLIDING"&&!w.survivorExtraTarget){
   const p=g.player,dx=p.x-e.x,dy=p.y-e.y,len=Math.hypot(dx,dy);
   if(!len)return false;
   const end={x:p.x+32*r*dx/len,y:p.y+32*r*dy/len};
   const landing=survivorDashLanding(g,end,32*r+1e-6,false,0);
   if(!landing)return false;
   Object.assign(p,landing);
  }
  if(upperDashKeys.has(k)&&!w.survivorExtraTarget&&!(g.runes&&runeSkill(g,s.id)?.id===66)){
   const reach=s.target==="Self"?Math.max(radius,w.reach(g)):w.reach(g);
   const landing=survivorDashLanding(g,e,reach,k==="SS_SHIMIRU");
   if(!landing)return false;
   Object.assign(g.player,landing);
   if(k==="SS_SHIMIRU"){
    for(const m of g.mirages??[])if(m.until>g.time&&Math.hypot(m.x-e.x,m.y-e.y)<=480)Object.assign(m,landing);
    g.survivorHideSkill="hiding";
    g.hiddenUntil=g.time+2;
   }
  }
  if(k==="SS_SHINKIROU"){
   g.mirages=(g.mirages??[]).filter(m=>m.until>g.time);
   g.mirages.push({x:focus.x,y:focus.y,until:g.time+upperDuration(s,r)});
  }else if(k==="CG_TAROTCARD")upperTarot(g,e,r);
  else if(k==="KO_HAPPOKUNAI"){
   const stats=g.stats,ctx=stats.ext.renewalLoadout;
   const front=stats.ext.renewalFrontAtk?.melee??0;
   const weapon=survivorOriginalEquipment[ctx?.mainWeapon?.itemId]?.Attack??0;
   const bonus=Math.floor(3*(front+weapon)*(5+r)/5);
   const mod=w.mod(g);
   for(const target of live)g.damageEnemy(target,Math.floor((stats.atk+bonus+(upperActive(g,"KG_KAGEMUSYA")?Math.floor(bonus/5):0))*(1+(mod.dmg??0))),{...mod.hit,src:w.id,part:"技能",element:survivorEndowedWeaponElement(g,w.element),survivorAttackKind:"weapon",survivorWeaponRange:"ranged",fromX:g.player.x,fromY:g.player.y});
  }else if(k==="KO_MUCHANAGE")upperCoinCast(g,w,live,r);
  else if(k==="KO_ZENKAI"||k==="KO_MAKIBISHI")upperField(g,w,s,r,focus);
  else if(archAuraMode(k,climax)){
   const water=k==="AG_CRYSTAL_IMPACT";
   survivorSetRenewalBuff(g,s.id,900,stats=>{
    if(!water)stats.matk+=100;
    const x=stats.ext.upper??={};
    x[water?"crystalAura":"windAura"]=1;
   });
  }else if(climax===4&&archRandomField(k)){
   for(const t of live)if(!g.walk?.lineClear||g.walk.lineClear(focus.x,focus.y,t.x,t.y))
    t[k==="AG_ALL_BLOOM"?"climaxFireUntil":"climaxEarthUntil"]=g.time+30;
  }else if(k==="GC_POISONSMOKE"){
   survivorPoisonCloud(g,focus,r,survivorAreaScale(g,w));
  }else if(s.control){
   if(k==="RL_C_MARKER"){
    if(!live.includes(e))return false;
    const marks=(g.crimsonTargets??[]).filter(t=>!t.dead&&!t.removed&&t.upperEffects?.RL_C_MARKER?.until>g.time);
    if(marks.length>=3)return false;
    g.crimsonTargets=[...marks,e];
    frontierAfterCast(g,k,e);return upperDebuff(g,e,k,r,upperDuration(s,r));
   }
   if(k==="SP_SOULCURSE")upperSpiritEnergy(g).count-=3;
   const field=k==="SU_NYANGGRASS"||k==="SU_CN_POWDERING";
   const affected=field?live:(k==="SU_SV_ROOTTWIST"?[e]:live).filter(o=>upperDebuff(g,o,k,r,upperDuration(s,r)));
   if(field)(g.doramFields??={})[k]={x:focus.x,y:focus.y,radius,r,until:g.time+upperDuration(s,r)};
   if(!affected.length)return false;
   if(k==="SO_VACUUM_EXTREME"){
    const {x,y}=focus;
    affected.forEach((t,i)=>{
     const delay=.5*(i+1);
     if(!(t.upperEffects?.[k]?.until>g.time+delay))return;
     g.schedule(delay,()=>{
      if(t.dead||t.removed||!fourRank(g,t,k)||Math.hypot(t.x-x,t.y-y)>radius)return;
      if(g.walk?.walkable&&!g.walk.walkable(x,y)||g.walk?.lineClear&&!g.walk.lineClear(t.x,t.y,x,y))return;
      Object.assign(t,{x,y});
     });
    });
   }
  }else{
   const point={x:focus.x,y:focus.y};
   const cost=upperSpiritCost(k,r);
   if(cost)upperSpiritEnergy(g).count-=cost;
   if(k==="SOA_EXORCISM_OF_MALICIOUS_SOUL"){
    const pool=upperSpiritEnergy(g);
    g.spiritCastCount=pool.count;pool.count=0;
   }
   const release=pulse=>upperStrike(g,w,s,r,live,point,radius,e,pulse);
   if(k==="GN_CRAZYWEED"||k==="GN_HELLS_PLANT")geneticField(g,w,s,r,point,radius);
   else if(windhawkFields.has(k))windhawkField(g,s,r,release);
   else if(upperTrapKeys.has(k)){
    const trap={...point,ownerX:g.player.x,ownerY:g.player.y,end:g.time+upperDuration(s,r)};
    const remove=()=>{g.survivorHunterTraps=g.survivorHunterTraps.filter(t=>t!==trap)};
    const pulse=(forced=false)=>{
     if(!g.survivorHunterTraps?.includes(trap))return;
     if(trap.survivorDisarmed||g.time>=trap.end||g.player.dead){remove();return}
     if(forced||g.enemiesInRadius(point.x,point.y,32*survivorAreaScale(g,w)).some(o=>!o.dead&&!o.removed&&!(o.hiddenUntil>g.time))){
      remove();release();return;
     }
     g.schedule(.15,()=>pulse());
    };
    trap.detonate=()=>pulse(true);
    (g.survivorHunterTraps??=[]).push(trap);
    survivorTrapMarker(g,trap,w);
    g.schedule(.15,()=>pulse());
   }else{
    if(k==="RA_DETONATOR")for(const t of g.survivorHunterTraps??[]){
     if(Math.hypot(t.x-point.x,t.y-point.y)<=radius)t.detonate?.();
    }
    release();
    if(k==="GC_DARKILLUSION"&&!e.dead&&!e.removed&&ge()<.04*r){
     const cross=survivorUpperData.GC_CROSSIMPACT;
     upperStrike(g,{id:cross.id,element:w.element,mod:()=>shadowBasicMod(g)},cross,r,[e],e,0,e);
    }
    if(k==="AG_WRAITH_DASH"){
     const p=g.player,dx=e.x-p.x,dy=e.y-p.y,len=Math.hypot(dx,dy);
     for(let dist=224;len&&dist>0;dist-=32){
      const x=p.x+dx*dist/len,y=p.y+dy*dist/len;
      if(g.walk?.lineClear&&!g.walk.lineClear(p.x,p.y,x,y)||g.walk?.walkable&&!g.walk.walkable(x,y)||!survivorSkillLandingSafe(g,x,y))continue;
      Object.assign(p,{x,y});break;
     }
    }
    if(k==="SS_TOKEDASU")upperNinjaMove(g,e);
   }
  }
 }
 if(g.survivorManualCrow?.[k])delete g.crowOrders?.[k];
 frontierAfterCast(g,k,aim?.e);
 if(k==="MT_RUSH_QUAKE"&&!upperActive(g,k))survivorSetRenewalBuff(g,s.id,Infinity,stats=>{(stats.ext.upper??={}).rushQuake=r});
 if(k==="IQ_MASSIVE_F_BLASTER")g.massiveFlameUntil=g.time+upperDuration(s,r);
 const directed=k==="RK_WINDCUTTER"||k==="LG_BANISHINGPOINT"||k==="GC_CROSSRIPPERSLASHER"||k==="RA_AIMEDBOLT"||k==="LG_CANNONSPEAR"||k==="LG_OVERBRAND"||k==="RK_DRAGONBREATH"||k==="RK_DRAGONBREATH_WATER";
 const direction=directed&&g.fxLayer&&survivorClockArt(g,k,g.player,aim?.e);
 const spear=(k==="LG_CANNONSPEAR"||k==="LG_BANISHINGPOINT")&&direction;
 const ground=k==="RK_WINDCUTTER"?direction||undefined:
  k==="LG_CANNONSPEAR"||k==="SKE_TWINKLING_GALAXY"?survivorVariantArt(k)?.bottom:undefined;
 const radiant=k==="IG_RADIANT_SPEAR"&&g.fxLayer&&survivorRadiantArt(g,focus);
 const fx=spear||radiant||(k==="RA_AIMEDBOLT"&&survivorVariantArt(k)?.end)||survivorUpperArt(s,g,r);
 if(upperVisualSeconds(g,s,r)>0)archFieldEffect(g,focus,s,r,fx,survivorAreaScale(g,w));
 else if(fx&&re.strs.get(fx)?.data.ready)survivorUpperImpact(g,spear?g.player:focus,fx,ground);
 if(g.fxLayer&&g.fxRoom?.(true)){
  if(k==="ABC_ABYSS_STRIKE"){
   const groundArt=survivorVariantArt(k)?.ground;
   if(groundArt&&re.strs.get(groundArt)?.data.ready)survivorUpperImpact(g,focus,groundArt);
  }
  if(k==="SC_TRIANGLESHOT"||k==="ABC_CHASING_SHOT")
   survivorDirectedArrow(g,focus,survivorVariantArt(k)?.[k==="SC_TRIANGLESHOT"?"arrow":"single"]);
  if(k==="IG_HOLY_SHIELD"||k==="WH_CALAMITYGALE")survivorBuffLoop(g,s,fx,survivorVariantArt(k)?.loop);
  if((k==="DK_DRAGONIC_AURA"&&upperActive(g,k))||(k==="IG_GRAND_JUDGEMENT"&&upperStacks(g,k)>0))
   survivorOptionalImpact(g,g.player,survivorVariantArt(k)?.buff);
  if(k==="AG_DESTRUCTIVE_HURRICANE"&&g.stats.ext?.upper?.climax===1)
   survivorOptionalImpact(g,focus,survivorVariantArt(k)?.climax);
  if(k==="AG_FROZEN_SLASH"){
   // Each STR already encodes its radial offset and stagger. Do not
   // rotate the eight shards or add a second timer for their first keys.
   for(const shard of Object.values(survivorVariantArt(k)??{}))survivorOptionalImpact(g,focus,shard);
  }
  if(k==="WH_GALESTORM"){
   const arrow=survivorVariantArt(k)?.arrow;
   if(arrow)survivorUpperImpact(g,focus,arrow);
  }
  const extra=k==="GN_CARTCANNON"?survivorVariantArt(k)?.fire:!spear&&k!=="RK_WINDCUTTER"&&direction;
  if(extra)survivorUpperImpact(g,g.player,extra);
 }
 if(k==="WL_COMET"&&re.strs.get("str_wl_comet_1")?.data.ready){
  const center={x:focus.x,y:focus.y};
  g.schedule(.5,()=>survivorUpperImpact(g,center,"str_wl_comet_1"));
 }
 return true;
}

// Renewal 1c330583, db/re/skill_db.yml and src/map/skills/{ninja,bard_dancer}.
// Solo rules: partner present, one replenishing stack, no SP or Zeny cost.
function upperCharm(x){
 return x?.fireCharm?"fire":x?.waterCharm?"water":x?.earthCharm?"earth":x?.windCharm?"wind":null;
}
// Solo performance is always allowed. Only the active Sonata doubles these five songs.
function upperSongBonus(active,base){return active?.kvasir?2*base:base;}
function upperSongText(label,base){
 return label+base+"（攜帶克瓦希爾奏鳴曲時"+label+2*base+"）";
}
function upperResistance(game,enemy,value,magic){
 const song=enemy.upperEffects?.[magic?"TR_GEF_NOCTURN":"TR_AIN_RHAPSODY"];
 return song?.until>game.time?Math.max(0,value-upperSongBonus(game.stats.ext?.upper,5*song.r)):value;
}
function upperCoinCast(g,w,targets,r,random=ge){
 const stat=(g.stats.dex??0)+(g.stats.luk??0);
 const rate=Math.max(0,Math.floor((100-5*Math.floor(1000/Math.max(1,stat)))*(5+Math.floor(r/2))/10));
 if(random()*100>=rate)return;
 const trained=g.skillLevel?.('dagger_throwing')||g.stats.ext.renewalLoadout?.upperRanks?.dagger_throwing||g.loadout?.survivorPassiveRanks?.dagger_throwing;
 for(const e of targets){
  const roll=r*5000+Math.floor(random()*(r*5000+1));
  const amount=Math.floor(roll/(trained?1:2)/(e.def?.boss||survivorOriginalMonster(e)?.Modes?.Mvp?2:1));
  g.damageEnemy(e,amount,{src:w.id,part:"技能",final:true,survivorIgnoreElement:true,fromX:g.player.x,fromY:g.player.y});
 }
}
function upperSleep(g,e,d){
 e.survivorSleepUntil=e.deepSleepUntil=g.time+d;
}
function upperPerformance(g,e,key,r,duration,random=ge){
 const lesson=g.stats.ext.renewalLoadout?.upperRanks?.ro_wm_lesson??g.stats.ext.upper?.lesson??0;
 const job=g.charExp?.jobLevel??g.stats.ext.renewalLoadout?.jobLevel??1;
 if(key==="WM_VOICEOFSIREN"){
  if(random()*100>=6*r+2*lesson+Math.floor(job/2))return 0;
  e.sirenUntil=g.time+duration;
 }
 if(key==="WM_LULLABY_DEEPSLEEP"){
  if(random()*100>=4*r+2*lesson+Math.floor(upperLevel(g)/15)+Math.floor(job/5))return 0;
  const m=survivorOriginalMonster(e);
  duration=Math.max(0,duration-((m?.Int??0)+(m?.Level??0))*.05);
  if(duration)upperSleep(g,e,duration);
 }
 if(key==="TR_NIPELHEIM_REQUIEM"||key==="TR_ROKI_CAPRICCIO"){
  if(random()*100>=4*r)return 0;
  e[key==="TR_NIPELHEIM_REQUIEM"?"survivorCurseUntil":"upperConfusedUntil"]=g.time+duration;
 }
 if(key==="KO_GENWAKU"){
  if(random()*100>=45+5*r-Math.floor((survivorOriginalMonster(e)?.Int??0)/10))return 0;
  if(g.walk?.lineClear&&!g.walk.lineClear(g.player.x,g.player.y,e.x,e.y))return 0;
  const {x,y}=g.player;
  if(!survivorSkillLandingSafe(g,e.x,e.y))return 0;
  Object.assign(g.player,{x:e.x,y:e.y});
  Object.assign(e,{x,y});
  if(!g.stats.ext?.upper?.inspiration&&!g.stats.ext?.upper?.grace&&random()<.25)(g.survivorPlayerStatuses??={}).confusion=g.time+duration;
  if(random()<.75)e.upperConfusedUntil=g.time+duration;
 }
 return duration;
}
function upperField(g,w,s,r,center){
 const k=s.key,makibishi=k==="KO_MAKIBISHI",start=g.time,scale=survivorAreaScale(g,w);
 const element=upperCharm(g.stats.ext.upper);
 const places=makibishi?Array.from({length:r+2},()=>({x:center.x+32*(Math.floor(ge()*3)-1),y:center.y+32*(Math.floor(ge()*3)-1)})):[{x:center.x,y:center.y}];
 const end=start+(makibishi?upperDuration(s,r):60);
 if(!makibishi)g.zenkaiEnd=end;
 const tick=()=>{
  if(g.time>=end)return;
  for(const point of places){
   if(point.used)continue;
   for(const e of g.enemiesInRadius(point.x,point.y,(makibishi?16:64)*scale)){
    if(e.dead||e.removed||e.hiddenUntil>g.time)continue;
    if(makibishi){
     point.used=true;
     g.damageEnemy(e,Math.floor(g.stats.atk*r/5),{src:w.id,part:"技能",survivorAttackKind:"weapon",stunChance:r/10,stun:2+.5*r,fromX:point.x,fromY:point.y});
     break;
    }
    if(survivorEnemyStatusImmune(e)||ge()>=.5)continue;
    const choice=ge();
    if(element==="wind"){
     if(choice<1/3)e.survivorSleepUntil=g.time+10;
     else if(choice<2/3)e.survivorSilenceUntil=g.time+10;
     else upperSleep(g,e,10);
    }else if(element==="earth"){
     if(choice<.5)survivorStoneCurse(g,e,{duration:100,duration2:10100},r,ge,1);
     else survivorEnvenomPoison(g,e,r,ge,{chance:1,duration:10,source:w.id});
    }else if(element==="water"){
     if(choice<.5)e.freezeUntil=g.time+10;
     else e.upperFreezingUntil=g.time+10;
    }else if(element==="fire"&&!(e.upperBurnUntil>g.time)){
     e.upperBurnUntil=g.time+10;
     for(let i=3;i<=9;i+=3)g.schedule(i,()=>{
      if(!e.dead&&!e.removed&&e.upperBurnUntil>g.time)g.damageEnemy(e,1000+Math.floor(e.maxHp*.03),{src:w.id,part:"燃燒",element:"fire",final:true});
     });
    }
   }
  }
  if(places.some(p=>!p.used))g.schedule(makibishi?.1:.5,tick);
 };
 tick();
}
function upperNinjaMove(g,e){
 const p=g.player,dx=p.x-e.x,dy=p.y-e.y,len=Math.hypot(dx,dy)||1;
 const target=p,dist=96;
 const x=target.x+dx*dist/len,y=target.y+dy*dist/len;
 if((!g.walk?.lineClear||g.walk.lineClear(p.x,p.y,x,y))&&(!g.walk?.walkable||g.walk.walkable(x,y))){
  if(survivorSkillLandingSafe(g,x,y))Object.assign(p,{x,y});
 }
 g.survivorHideSkill="hiding";
 g.hiddenUntil=g.time+2;
}

// tarotcardoffate.cpp, original weighted table. Non-applicable results never reroll.
function upperTarot(g,e,r,random=ge){
 if(Math.floor(random()*100)>8*r)return;
 const until=g.time+30;
 const effects=()=>{
  if(e.dead||e.removed)return;
  const n=Math.floor(random()*100),card=1+[10,20,30,37,47,62,63,69,74,82,83,85,90].filter(x=>x<=n).length;
  const fixed=amount=>g.damageEnemy(e,amount,{src:"ro_cg_tarotcard",part:"技能",final:true,survivorIgnoreElement:true});
  switch(card){
   case 1:break; // SP
   case 2:e.tarotMagic=until;break;
   case 3:for(const field of ["survivorMvpAgiUntil","survivorMvpPowerUntil","survivorMvpQuickenUntil","mobAdrenaline"])e[field]=0;break;
   case 4:fixed(1000);break;
   case 5:e.tarotWeapon=until;break;
   case 6:{
    e.hp=Math.min(e.maxHp,e.hp+2000);
    const point=g.spawnPoint?.();
    if(point)Object.assign(e,{x:point.x,y:point.y});
    break;
   }
   case 7:effects();effects();break;
   case 8:{
    const n=Math.floor(random()*3);
    if(n===0)e.survivorAnkleUntil=until;
    else if(n===1)e.freezeUntil=g.time+3;
    else survivorStoneCurse(g,e,Object.values(survivorRenewal).find(s=>s.key==="MG_STONECURSE"),1,random,1);
    break;
   }
   case 9:e.hp=1;e.survivorCurseUntil=until;survivorEnvenomPoison(g,e,1,random,{chance:1,duration:30,source:"ro_cg_tarotcard"});break;
   case 10:e.upperConfusedUntil=until;break;
   case 11:fixed(6666);e.tarotMagic=e.tarotWeapon=until;if(random()*100<r)e.survivorCurseUntil=until;break;
   case 12:fixed(4444);break;
   case 13:e.stunUntil=Math.max(e.stunUntil??0,g.time+5);break;
   case 14:e.tarotWorld=until;break;
  }
 };
 effects();
}
function upperDecoy(g,r,duration){
 const lure={x:g.player.x,y:g.player.y,hp:3000*(r+1),only:new Set(g.enemies.filter(e=>!e.dead&&!e.removed&&!e.def.boss))};
 lure.onHit=e=>{
  const m=survivorOriginalMonster(e);
  if(!m)return;
  lure.hp-=Math.max(1,renewalMonsterAttackRoll(survivorEffectiveMonsterStats(g,e,m),"weapon",ge()));
  if(lure.hp<=0&&g.lure===lure)g.lure=null;
 };
 g.lure=lure;
 g.schedule(duration,()=>{if(g.lure===lure)g.lure=null;});
}
function upperMoonlit(g){
 const pulse=()=>{
  if(!upperActive(g,"CG_MOONLIT"))return;
  for(const e of g.enemiesInRadius(g.player.x,g.player.y,96)){
   if(!survivorEnemyStatusImmune(e))g.applyStatus(e,{src:"ro_cg_moonlit",knock:64,fromX:g.player.x,fromY:g.player.y});
  }
  g.schedule(.25,pulse);
 };
 g.schedule(.25,pulse);
}

// Renewal 1c330583: status.cpp, battle.cpp and skill implementations.
// No independent summon actors, crafting, weight or resource costs.
const fourNotes={
 MI_HARMONIZE:r=>"自身與目標六圍各 -"+(5+5*r)+"，持續 60 秒。",
 PF_MINDBREAKER:r=>(55+5*r)+"% 機率使敵人素質魔防 -"+12*r+"%、魔法攻擊 +"+20*r+"%，不死與免疫目標除外。",
 PF_MEMORIZE:()=>"下 5 次有變動詠唱的技能，變動詠唱減半。",
 PF_FOGWALL:()=>"腳下 5×3 格薄霧持續 20 秒，降低遠距物理普攻與技能傷害。",
 PF_SPIDERWEB:()=>"束縛 16 秒，迴避減半，首次火屬性命中傷害加倍並解除。",
 SO_FIREWALK:r=>"與電流步互斥。移動留下火焰，每格 MATK "+60*r+"%，依基本等級提高。",
 SO_ELECTRICWALK:r=>"與火焰步互斥。移動留下電流，每格 MATK "+60*r+"%，依基本等級提高。",
 SO_STRIKING:r=>"每級武器等級增加 ATK "+20*r+"。不消耗 SP。",
 SO_WARMER:r=>"腳下 7×7 格，每 3 秒恢復最大 HP "+r+"% 並解除冰凍。",
 SO_VACUUM_EXTREME:r=>"範圍內限制移動，最多 "+(2+2*r)+" 秒。",
 SO_ARRULLO:()=>"範圍內機率造成深睡，依雙方能力判定。",
 SO_ELEMENTAL_SHIELD:r=>"解除召喚中的精靈，在腳下展開暗之障壁 Lv."+(r+5)+" 與光之障壁。",
 WS_MELTDOWN:r=>"物理命中有 "+r+"% 機率破壞武器、"+(7*r/10)+"% 機率破壞防具。免疫目標除外。",
 WS_CARTBOOST:()=>"移動延遲 -20%，可使用手推車終結技。",
 WS_CARTTERMINATION:r=>"需要手推車加速。固定滿載 8,000，ATK "+Math.floor(8000/(16-r))+"%，"+5*r+"% 機率暈眩，免扣 Zeny。",
 WS_OVERTHRUSTMAX:r=>"普攻傷害 +"+20*r+"%，物理技能倍率增加 "+20*r+" 個百分點，取代一般凶砍。",
 NC_ACCELERATION:()=>"機甲啟動時移動延遲 -25%。",NC_HOVERING:()=>"機甲啟動時移動延遲 -10%，不會與機甲加速的移速加成疊加。",
 NC_F_SIDESLIDE:()=>"手動操作，機甲向前滑行 7 格。",NC_B_SIDESLIDE:()=>"手動操作，機甲向後滑行 7 格。",
 NC_SHAPESHIFT:()=>"機甲啟動時可切換鎧甲屬性，依已學等級開放火、地、風、水。",
 NC_INFRAREDSCAN:()=>"解除附近隱匿並降低 30% 迴避，持續 3 秒。",
 NC_ANALYZE:r=>(30+12*r)+"% 機率降低物防與魔防 "+14*r+"%，持續 20 秒。",
 NC_MAGNETICFIELD:r=>"附近敵人定身 "+(2+2*r)+" 秒。一般地圖不限制自身移動。",
 NC_NEUTRALBARRIER:r=>"機甲啟動時防禦與魔防 +"+(10+5*r)+"%，阻擋遠距物理攻擊。",
 NC_REPAIR:r=>"修復機甲，恢復最大 HP "+fourRepair[r]+"%。",NC_RESEARCHFE:r=>"面對火、地屬性敵人時防禦 +"+10*r+"。",
 NC_MAGMA_ERUPTION:r=>"ATK "+(450+50*r)+"%，5 秒內每 0.5 秒造成 "+(800+200*r)+" 傷害，機率暈眩、燃燒。",
 RL_B_TRAP:r=>"陷阱降低移速，可用閃爍信號引爆。移動延遲增幅 "+25*r+"% 為鎖版推估。",
 RL_FLICKER:()=>"引爆暗黑地獄與破壞怒吼的炸藥。",
 RL_E_CHAIN:r=>"各類槍械均可觸發連鎖動作，機率 "+5*r+"%。",
 RL_QD_SHOT:()=>"連鎖動作後 1.5 秒內追擊目標及附近被標記的敵人，依職業等級增加段數。",
 RL_P_ALTER:r=>"按 10 枚硬幣常駐，免消耗。ATK +100，護盾為最大 HP "+5*r+"%，與加速子彈、瘋狂凱斯樂互斥。",
 RL_FALLEN_ANGEL:()=>"向目標移動最多 9 格，2 秒內亡命之徒傷害翻倍。",
 RL_HEAT_BARREL:r=>"按 10 枚硬幣常駐，免消耗。固定詠唱 -50%，普攻傷害 +"+(60+20*r)+"%，物理技能倍率增加 "+(60+20*r)+" 個百分點，ASPD +"+r+"，命中 -"+(25+5*r)+"。與白金祭壇、瘋狂凱斯樂互斥。",
 RL_AM_BLAST:r=>"ATK "+(3500+300*r)+"%，機率使無屬性傷害提高 "+10*r+"%。",
 RL_SLUGSHOT:r=>"ATK "+1200*r+"% × 體型倍率（小 2、中 3、大 4），超過 3 格逐格減少命中。",
 SA_CASTCANCEL:()=>"手動中斷正在詠唱的技能，沒有 SP 消耗。",
 GS_DISARM:()=>"ATK 100%，命中時依等級與能力機率卸除武器，降低怪物攻擊。"
};
const fourRepair=[0,4,7,13,17,23];
function fourRank(g,e,key){
 const row=e?.upperEffects?.[key];
 return row?.until>g.time?row.r:0;
}
function fourInside(g,point,e,x,y=x){
 return point?.until>g.time&&Math.abs(point.x-e.x)<x&&Math.abs(point.y-e.y)<y;
}
function fourSafetyWallAtPlayer(g){
 const shield=g.fourWall,aid=g.firstAidWall;
 if(shield?.hits>0&&shield.hp>0&&fourInside(g,shield,g.player,16))return shield;
 if(aid?.hits>0&&aid.hp>0&&fourInside(g,aid,g.player,16))return aid;
}
// rAthena 1c330583, MG_SAFETYWALL in skill.cpp and db/re/skill_db.yml.
// The proc creates only Safety Wall. Keep Elemental Shield's own timer and Pneuma separate.
function firstAidSafetyWall(g){
 if(fourSafetyWallAtPlayer(g)||survivorPneumaGuard(g,false,true))return;
 const rank=5,seconds=5*rank;
 const wall=g.firstAidWall={x:g.player.x,y:g.player.y,until:g.time+seconds,hits:rank+1,
  hp:300*rank+65*(upperLevel(g)+g.stats.int)+(g.stats.maxSp??0)};
 survivorFieldLoop(g,wall,"str_angelus",seconds,()=>g.firstAidWall===wall&&wall.hits>0&&wall.hp>0);
}
function fourEnemyCrest(g,e){
 return fourInside(g,g.enemyInsignia,e,48)?g.enemyInsignia.value:null;
}
const fourWeak={fire:"water",water:"wind",wind:"earth",earth:"fire"};
function fourCrestTick(g,e,value){
 const type=(e?survivorOriginalMonster(e)?.Element:g.stats.ext?.renewalArmorEndowElement??g.stats.ext?.renewalLoadout?.defenseElement)?.toLowerCase();
 const el=value.slice(0,-1),hp=Math.floor((e?e.maxHp:g.stats.maxHp)/100);
 if(!hp)return;
 if(el===type){
  if(e)e.hp=Math.min(e.maxHp,e.hp+hp);
  else g.healPlayer(hp);
 }else if(fourWeak[type]===el){
  if(e)g.damageEnemy(e,hp,{src:"ro_so_"+el+"_insignia",part:"技能",final:true});
  else g.hp=Math.max(1,g.hp-hp);
 }
}
function fourStartCrest(g){
 if(!g.schedule||g.crestRunning||!g.survivorCrest||g.survivorCrest==="off")return;
 g.crestRunning=true;
 g.schedule(5,()=>{
  g.crestRunning=false;
  if(g.player.dead||g.survivorCrest==="off")return;
  fourCrestTick(g,null,g.survivorCrest);
  fourStartCrest(g);
 });
}
function fourExplosives(g){
 return g.enemiesInRadius(g.player.x,g.player.y,15*32).filter(e=>!e.dead&&!e.removed&&(fourRank(g,e,"RL_B_TRAP")||fourRank(g,e,"RL_H_MINE")));
}

function fourSpecialCast(g,w,s,r,aim){
 const k=s.key,p=g.player,e=aim?.e,point={x:p.x,y:p.y,until:g.time+upperDuration(s,r)};
 if(k==="PF_MEMORIZE"){g.fourMemory=5;return true}
 if(k==="NC_REPAIR"){g.healPlayer(Math.floor(g.stats.maxHp*fourRepair[r]/100));return true}
 if(k==="NC_INFRAREDSCAN"){
  for(const target of g.enemiesInRadius(p.x,p.y,224)){
   target.hiddenUntil=0;
   upperDebuff(g,target,k,r,3);
  }
  return true;
 }
 if(k.endsWith("_SIDESLIDE")){
  g.fourSlide=null;
  const dir=k==="NC_F_SIDESLIDE"?1:-1;
  const dx=g.fourDirection?.x??0,dy=g.fourDirection?.y??1;
  for(let i=7;i>0;i--){
   const x=p.x+32*i*dx*dir,y=p.y+32*i*dy*dir;
   if(g.walk?.lineClear&&!g.walk.lineClear(p.x,p.y,x,y)||g.walk?.walkable&&!g.walk.walkable(x,y)||!survivorSkillLandingSafe(g,x,y))continue;
   Object.assign(p,{x,y});return true;
  }
  return false;
 }
 if(k==="PF_FOGWALL"||k==="SO_WARMER"){
  g[k]=point;
  if(k==="SO_WARMER"){
   const warm=()=>{
    if(g[k]!==point||point.until<=g.time||p.dead)return;
    if(fourInside(g,point,p,112)){
     for(const status of ["freeze","freezing","crystalize"])if(g.survivorPlayerStatuses)delete g.survivorPlayerStatuses[status];
     const spirit=g.stats.ext?.upper?.elemental;
     const heater=spirit?.size===2&&spirit.element==="fire"&&!spirit.guard;
     g.healPlayer(Math.floor(g.stats.maxHp*r*(heater?3:1)/100));
    }
    g.schedule(3,warm);
   };
   g.schedule(3,warm);
  }
  return true;
 }
 if(k==="SO_ELEMENTAL_SHIELD"){
  g.survivorPneuma={...point,end:g.time+10,half:48};
  g.fourWall={...point,until:g.time+5*(r+5),hits:r+6,hp:300*(r+5)+65*(upperLevel(g)+g.stats.int)};
  survivorSelectAttackElement(g,"spirit","none");
  return true;
 }
 if(k.endsWith("_INSIGNIA")){
  const value=g.survivorEnemyCrest;
  if(!e||e.dead||e.removed||fourEnemyCrest(g,e)===value)return false;
  const field=g.enemyInsignia={...point,x:e.x,y:e.y,value};
  const pulse=()=>{
   if(g.enemyInsignia!==field||g.time>field.until||p.dead)return;
   for(const t of g.enemiesInRadius(field.x,field.y,68))if(fourEnemyCrest(g,t))fourCrestTick(g,t,value);
   g.schedule(5,pulse);
  };
  g.schedule(5,pulse);
  return true;
 }
 if(k==="RL_FLICKER"){
  const targets=fourExplosives(g);
  for(const t of targets){
   const trap=fourRank(g,t,"RL_B_TRAP"),mine=fourRank(g,t,"RL_H_MINE");
   delete t.upperEffects.RL_B_TRAP;delete t.upperEffects.RL_H_MINE;
   if(trap)g.damageEnemy(t,Math.floor((10*g.stats.dex+t.hp*.03*trap)/(survivorEnemyStatusImmune(t)?10:1)),{src:"ro_rl_b_trap",part:"技能",element:"neutral"});
   if(mine&&!survivorEnemyStatusImmune(t)&&ge()<.1*mine)t.upperBurnUntil=g.time+15;
   if(mine)upperStrike(g,w,{...survivorRenewal.ro_rl_h_mine,detonate:true,element:"Fire"},mine,g.enemiesInRadius(t.x,t.y,64),t,64,t);
  }
  return targets.length>0;
 }
 if(k==="RL_QD_SHOT"){
  const target=g.quickDraw.e;g.quickDraw=null;
  if(target.dead||target.removed)return false;
  const marked=g.enemiesInRadius(p.x,p.y,320).filter(t=>fourRank(g,t,"RL_C_MARKER")&&t!==target);
  upperStrike(g,w,{...s,quickDrawFiring:true},r,[target,...marked],target,0,target);
  return true;
 }
}
function fourTrail(g,s,r,proc=false){
 const token=g.fourTrailToken={};
 const tiles=new Map(),element=s.key==="SO_FIREWALK"?"fire":"wind";
 let last;
 const step=()=>{
  if(g.player.dead||g.fourTrailToken!==token||!upperActive(g,s.key))return;
  const x=Math.round(g.player.x/32)*32,y=Math.round(g.player.y/32)*32,key=x+","+y;
  if(last&&key!==last.key)tiles.set(last.key,{...last,end:g.time+12,next:g.time});
  last={key,x,y};
  for(const [id,t] of tiles){
   if(t.end<=g.time){tiles.delete(id);continue}
   if(t.next>g.time)continue;
   t.next=g.time+1;
   const spirit=g.stats.ext?.upper?.elemental;
   const bonus=spirit?.size===2&&spirit.element===element&&!spirit.guard?Math.floor((g.charExp?.jobLevel??1)/2):0;
   const ratio=(Math.floor(60*r*Math.max(1,upperLevel(g)/100))+bonus)/100;
   for(const e of g.enemiesInRadius(t.x,t.y,23))if(Math.max(Math.abs(t.x-e.x),Math.abs(t.y-e.y))<16)
    g.damageEnemy(e,Math.round(g.stats.matk*ratio),{src:s.id,element,part:"技能",survivorEquipmentProc:proc,survivorAttackKind:"magic",...survivorMagicComponents(ratio,0)});
  }
  g.schedule(.1,step);
 };
 step();
}
