# 掉落卡片腳本覆蓋清單

依 `scripts/survivor-renewal-drop-items.json` 的卡片分類列出 115 張，保留完整腳本（含條件、`bonus`、`bonus2–5`、`skill` 與自詠），供比對來源。維護範圍以已開放遠征的實際怪物池與首領為準。來源資料包含候選區域，實際可取得仍取決於怪物池、卡片註冊及圖卡。標為「待核對」表示已盤點腳本，仍需追蹤解析、裝備及實戰路徑。

依既定規則刻意停用 SP 相關效果與瞬間移動。受擊硬直不使用，霸體延後。卡片自身的反射效果保留，須各自核對。

| ID | 原始名稱 | 實裝狀態 | 原始腳本 |
| --- | --- | --- | --- |
| 4001 | Poring Card | 待核對 | `bonus bLuk,2;`<br>`bonus bFlee2,1;` |
| 4002 | Fabre Card | 待核對 | `bonus bVit,1;`<br>`bonus bMaxHP,100;` |
| 4003 | Pupa Card | 待核對 | `bonus bMaxHP,700;` |
| 4004 | Drops Card | 待核對 | `bonus bDex,1;`<br>`bonus bHit,3;` |
| 4006 | Lunatic Card | 待核對 | `bonus bLuk,1;`<br>`bonus bCritical,1;`<br>`bonus bFlee2,1;` |
| 4009 | Chonchon Card | 待核對 | `bonus bAgi,1;`<br>`bonus bFlee,2;` |
| 4010 | Willow Card | 待核對 | `bonus bMaxSP,80;` |
| 4012 | Thief Bug Egg Card | 待核對 | `bonus bMaxHP,400;` |
| 4014 | Roda Frog Card | 待核對 | `bonus bMaxHP,400;`<br>`bonus bMaxSP,50;` |
| 4016 | Thief Bug Card | 待核對 | `bonus bAgi,1;` |
| 4017 | Savage Babe Card | 待核對 | `bonus2 bAddEff,Eff_Stun,500;` |
| 4019 | Hornet Card | 待核對 | `bonus bStr,1;`<br>`bonus bBaseAtk,3;` |
| 4020 | Familiar Card | 待核對 | `bonus2 bAddEff,Eff_Blind,500;`<br>`bonus bBaseAtk,5;` |
| 4021 | Rocker Card | 待核對 | `bonus bDex,1;`<br>`bonus bBaseAtk,5;` |
| 4022 | Spore Card | 待核對 | `bonus bVit,2;` |
| 4024 | Plankton Card | 待核對 | `bonus2 bAddEff,Eff_Sleep,500;`<br>`bonus bBaseAtk,5;` |
| 4025 | Skeleton Card | 待核對 | `bonus bBaseAtk,10;`<br>`bonus2 bAddEff,Eff_Stun,200;` |
| 4026 | Female Thief Bug Card | 待核對 | `bonus bAgi,1;`<br>`bonus bFlee,1;` |
| 4027 | Kukre Card | 待核對 | `bonus bAgi,2;` |
| 4028 | Tarou Card | 待核對 | `bonus bStr,2;` |
| 4030 | Mandragora Card | 待核對 | `bonus2 bAddEle,Ele_Wind,20;` |
| 4032 | Ambernite Card | 待核對 | `bonus bDef,2;` |
| 4033 | Poporing Card | 待核對 | `skill "TF_DETOXIFY",1;` |
| 4034 | Wormtail Card | 待核對 | `bonus bDex,2;` |
| 4035 | Hydra Card | 待核對 | `bonus2 bAddRace,RC_DemiHuman,20;`<br>`bonus2 bAddRace,RC_Player_Human,20;` |
| 4037 | Snake Card | 待核對 | `bonus2 bAddEff,Eff_Poison,500;`<br>`bonus bBaseAtk,5;` |
| 4038 | Zombie Card | 待核對 | `bonus bHPrecovRate,20;` |
| 4039 | Stainer Card | 待核對 | `bonus2 bResEff,Eff_Silence,2000;`<br>`bonus bDef,1;` |
| 4040 | Creamy Card | 待核對 | `skill "AL_TELEPORT",1;` |
| 4041 | Coco Card | 待核對 | `bonus2 bResEff,Eff_Sleep,2000;`<br>`bonus bDef,1;` |
| 4044 | Smokie Card | 待核對 | `skill "TF_HIDING",1;` |
| 4045 | Horn Card | 待核對 | `bonus bLongAtkDef,35;` |
| 4047 | Ghostring Card | 待核對 | `bonus bDefEle,Ele_Ghost;`<br>`bonus bHPrecovRate,-25;` |
| 4048 | Poison Spore Card | 待核對 | `skill "TF_POISON",3;` |
| 4049 | Vadon Card | 待核對 | `bonus2 bAddEle,Ele_Fire,20;` |
| 4050 | Male Thief Bug Card | 待核對 | `bonus bAgi,2;` |
| 4051 | Yoyo Card | 待核對 | `bonus bFlee2,5;`<br>`bonus bAgi,1;` |
| 4052 | Elder Willow Card | 待核對 | `bonus bInt,2;` |
| 4054 | Angeling Card | 待核對 | `bonus bDefEle,Ele_Holy;` |
| 4055 | Marina Card | 待核對 | `bonus2 bAddEff,Eff_Freeze,500;`<br>`bonus bBaseAtk,5;` |
| 4057 | Metaller Card | 待核對 | `bonus2 bAddEff,Eff_Silence,500;`<br>`bonus bBaseAtk,5;` |
| 4060 | Goblin Card | 待核對 | `bonus2 bAddRace,RC_Brute,20;`<br>`bonus2 bAddRace,RC_Player_Doram,20;` |
| 4061 | Cornutus Card | 待核對 | `bonus bUnbreakableArmor;`<br>`bonus bDef,1;` |
| 4063 | Caramel Card | 待核對 | `bonus2 bAddRace,RC_Insect,20;` |
| 4066 | Orc Warrior Card | 待核對 | `bonus2 bSubRace,RC_Brute,30;`<br>`bonus2 bSubRace,RC_Player_Doram,30;` |
| 4069 | Drainliar Card | 待核對 | `bonus2 bAddEle,Ele_Water,20;` |
| 4070 | Eggyra Card | 待核對 | `bonus bSPrecovRate,15;` |
| 4073 | Pirate Skeleton Card | 待核對 | `skill "MC_DISCOUNT",5;` |
| 4074 | Bigfoot Card | 待核對 | `bonus2 bSubRace,RC_Insect,30;` |
| 4076 | Magnolia Card | 待核對 | `bonus2 bAddEff,Eff_Curse,500;`<br>`bonus bBaseAtk,5;` |
| 4077 | Phen Card | 待核對 | `bonus bNoCastCancel;`<br>`bonus bVariableCastrate,25;` |
| 4078 | Savage Card | 待核對 | `bonus bVit,3;` |
| 4079 | Mantis Card | 待核對 | `bonus bStr,3;` |
| 4080 | Flora Card | 待核對 | `bonus2 bAddRace,RC_Fish,20;` |
| 4084 | Marine Sphere Card | 待核對 | `skill "SM_MAGNUM",3;` |
| 4086 | Soldier Skeleton Card | 待核對 | `bonus bCritical,9;` |
| 4089 | Swordfish Card | 待核對 | `bonus bDefEle,Ele_Water;`<br>`bonus bDef,1;` |
| 4090 | Munak Card | 待核對 | `bonus2 bResEff,Eff_Stone,1500;`<br>`bonus2 bSubEle,Ele_Earth,5;`<br>`bonus bDef,1;` |
| 4093 | Obeaune Card | 待核對 | `skill "AL_CURE",1;` |
| 4094 | Archer Skeleton Card | 待核對 | `bonus bLongAtkRate,10;` |
| 4095 | Marse Card | 待核對 | `bonus2 bSubEle,Ele_Water,30;`<br>`bonus bFlee,5;` |
| 4098 | Dokebi Card | 待核對 | `bonus bDefEle,Ele_Wind;`<br>`bonus bDef,1;` |
| 4091 | Kobold Card | 已接入開放遠征掉落 | `bonus bStr,1;`<br>`bonus bCritical,4;` |
| 4100 | Sohee Card | 待核對 | `bonus bMaxSPrate,15;`<br>`bonus bSPrecovRate,3;` |
| 4102 | Whisper Card | 待核對 | `bonus bFlee,20;`<br>`bonus2 bSubEle,Ele_Ghost,-50;` |
| 4103 | Horong Card | 待核對 | `skill "MG_SIGHT",1;` |
| 4105 | Marc Card | 待核對 | `bonus2 bSubEle,Ele_Water,5;`<br>`bonus2 bResEff,Eff_Freeze,10000;` |
| 4107 | Verit Card | 部分實裝（MaxHP，SP 停用） | `bonus bMaxHPrate,8;`<br>`bonus bMaxSPrate,8;` |
| 4111 | Strouf Card | 待核對 | `bonus2 bAddRace,RC_Demon,20;` |
| 4113 | Marionette Card | 待核對 | `bonus2 bSubEle,Ele_Ghost,30;`<br>`bonus bFlee,5;` |
| 4117 | Sidewinder Card | 待核對 | `skill "TF_DOUBLE",1;` |
| 4118 | Earth Petite Card | 待核對 | `bonus2 bAddRace,RC_Dragon,20;` |
| 4120 | Sky Petite Card | 待核對 | `bonus2 bSubRace,RC_Dragon,30;` |
| 4123 | Eddga Card | 部分實裝（MaxHP，霸體延後） | `bonus bMaxHPrate,-25;`<br>`bonus bNoWalkDelay;` |
| 4125 | Deviace Card | 待核對 | `bonus2 bAddRace,RC_DemiHuman,7;`<br>`bonus2 bAddRace,RC_Player_Human,7;`<br>`bonus2 bAddRace,RC_Brute,7;`<br>`bonus2 bAddRace,RC_Player_Doram,7;`<br>`bonus2 bAddRace,RC_Plant,7;`<br>`bonus2 bAddRace,RC_Insect,7;` |
| 4128 | Golden Thief Bug Card | 待核對 | `bonus bNoMagicDamage,100;`<br>`bonus bUseSPrate,100;` |
| 4131 | Moonlight Flower Card | 待核對 | `bonus bSpeedRate,25;` |
| 4135 | Orc Lord Card | 待核對 | `bonus bShortWeaponDamageReturn,30;` |
| 4137 | Drake Card | 待核對 | `bonus bNoSizeFix;` |
| 4143 | Orc Hero Card | 待核對 | `bonus bVit,3;`<br>`bonus2 bResEff,Eff_Stun,10000;` |
| 4144 | Osiris Card | 已實裝（倖存者復活規則） | `bonus bRestartFullRecover;` |
| 4155 | Goblin Leader Card | 待核對 | `bonus2 bAddRace2,RC2_Goblin,30;` |
| 4156 | Goblin Steamrider Card | 待核對 | `bonus bCritAtkRate,10;`<br>`bonus2 bCriticalAddRace,RC_Formless,7;` |
| 4157 | Goblin Archer Card | 待核對 | `bonus bCritAtkRate,10;`<br>`bonus2 bCriticalAddRace,RC_Undead,7;` |
| 4159 | Nine Tail Card | 已實裝 | `bonus bAgi,2;`<br>`if (getrefine()>8)`<br>`bonus bFlee,20;` |
| 4174 | Deviling Card | 待核對 | `bonus2 bSubEle,Ele_Neutral,50;`<br>`bonus2 bSubEle,Ele_Water,-50;`<br>`bonus2 bSubEle,Ele_Earth,-50;`<br>`bonus2 bSubEle,Ele_Fire,-50;`<br>`bonus2 bSubEle,Ele_Wind,-50;`<br>`bonus2 bSubEle,Ele_Poison,-50;`<br>`bonus2 bSubEle,Ele_Holy,-50;`<br>`bonus2 bSubEle,Ele_Dark,-50;`<br>`bonus2 bSubEle,Ele_Ghost,-50;`<br>`bonus2 bSubEle,Ele_Undead,-50;` |
| 4192 | Rotar Zairo Card | 待核對 | `bonus bCritAtkRate,10;`<br>`bonus2 bCriticalAddRace,RC_Fish,7;` |
| 4196 | Marin Card | 已實裝（掉落轉 Zeny） | `bonus2 bAddMonsterDropItem,909,2000;`<br>`bonus2 bAddMonsterDropItem,7126,10;` |
| 4197 | Mastering Card | 待核對 | `bonus bLuk,1;` |
| 4199 | Merman Card | 待核對 | `bonus bHPrecovRate,10;`<br>`bonus bSPrecovRate,10;` |
| 4205 | Mimic Card | 已實裝（掉落轉 Zeny） | `bonus2 bAddMonsterDropItem,603,10;` |
| 4211 | Vocal Card | 待核對 | `bonus bMdef,3;` |
| 4212 | Bongun Card | 已接入（2% 狂擊自詠、狂擊擊退、Munak（1026）物理承傷） | `bonus3 bAutoSpell,"SM_BASH",1,20;`<br>`bonus2 bAddSkillBlow,"SM_BASH",5;`<br>`bonus2 bAddDefMonster,1026,-100;` |
| 4221 | Skeleton General Card | 待核對 | `bonus2 bSubRace,RC_Insect,-20;`<br>`bonus2 bExpAddRace,RC_Insect,10;` |
| 4236 | Amon Ra Card | 已實裝（物理受擊自詠） | `bonus bAllStats,1;`<br>`bonus3 bAutoSpellWhenHit,"PR_KYRIE",10,(30+70*(readparam(bInt)>=99));` |
| 4240 | Arclouze Card | 已實裝 | `if (getrefine()<6) {`<br>`bonus bDef,2;`<br>`bonus bMdef,3;`<br>`}` |
| 4245 | Am Mut Card | 待核對 | `bonus2 bSubRace,RC_DemiHuman,-20;`<br>`bonus2 bSubRace,RC_Player_Human,-20;`<br>`bonus2 bExpAddRace,RC_DemiHuman,10;` |
| 4248 | Ancient Mummy Card | 已實裝（物理受擊自詠） | `bonus3 bAutoSpellWhenHit,"AL_CRUCIS",5,30;` |
| 4255 | Orc Lady Card | 待核對 | `bonus2 bAddRace2,RC2_Orc,30;` |
| 4266 | Eclipse Card | 待核對 | `bonus bVit,1;` |
| 4283 | Greatest General Card | 部分實裝（普攻自詠氣彈、上限、期限及武器精通 ATK；武僧技能消耗與顯示特效待整合） | `bonus3 bAutoSpell,"MO_CALLSPIRITS",5,2+18*(BaseClass == Job_Acolyte);` |
| 4285 | Choco Card | 待核對 | `bonus bFlee2,5;`<br>`bonus bFlee,10;` |
| 4290 | Cat O' Nine Tails Card | 待核對 | `bonus bMdef,3;`<br>`bonus bMagicDamageReturn,5;` |
| 4296 | Cramp Card | 已實裝（擊殺額外 Zeny）；既有圖卡所列 Tarou 套裝待核對 | `bonus2 bGetZenyNum,500,3;` |
| 4303 | Giant Whisper Card | 部分實裝（條件能力值已接入，HP 疊加及傷害仍待核對） | `bonus bFlee,10;`<br>`if (readparam(bStr)>=80)`<br>`bonus bBaseAtk,20;`<br>`if (readparam(bVit)>=80)`<br>`bonus bMaxHPrate,3;`<br>`if (readparam(bLuk)>=80)`<br>`bonus bCritical,3;` |
| 4306 | Toad Card | 待核對 | `bonus bFlee2,1;` |
| 4307 | Beetle King Card | 待核對 | `bonus2 bSPGainRace,RC_Fish,5;` |
| 4310 | Panzer Goblin Card | 待核對 | `bonus bCritAtkRate,10;`<br>`bonus2 bCriticalAddRace,RC_Demon,7;` |
| 4375 | Orc Baby Card | 待核對 | `.@i = (getrefine()>=9?15:10);`<br>`bonus2 bSubEle,Ele_Neutral,.@i;`<br>`bonus bFlee,.@i;` |
| 4521 | Sedora Card | 待核對 | `bonus bCritAtkRate,15;` |
| 4522 | Sropho Card | 部分實裝（近距離普攻及共用技能入口的結晶化；特殊攻擊入口及視覺待驗證） | `bonus4 bAddEff,Eff_Crystalize,500,ATF_SHORT,3000;` |
| 4523 | Pot Dofle Card | 待核對 | `bonus bDefEle,Ele_Water;`<br>`bonus2 bSubRace,RC_Fish,10;` |
| 4524 | King Dramoh Card | 已接入（劍士系精煉 STR） | `bonus bStr,2;`<br>`if (BaseClass == Job_Swordman)`<br>`bonus bStr,getrefine()/3;` |
| 4525 | Kraken Card | 已接入（FLEE、裝備授予潛擊、潛擊觸發出血；隱匿不列為潛擊前置） | `bonus bFlee,10;`<br>`skill "TF_HIDING",1;`<br>`skill "RG_RAID",1;`<br>`bonus5 bAutoSpellOnSkill,"RG_RAID","NPC_WIDEBLEEDING",1,250,1;` |
| 4545 | Novice Poring Card | 待核對 | `bonus bLuk,1;` |
