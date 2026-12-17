# 技能樹前置與戰鬥效果

本輪保留以下技能的已學等級與學習需求。技能不進入戰鬥配置、選卡或自動施放。卸除也不從裝備自動施放。

核對依據為 Divine Pride 繁中技能說明，以及 rAthena 版本 `1c3305835acb7387463b9e1395c2b58082bc8a1b` 的 db/re、battle.cpp 與 status.cpp。技能名稱連結至對應條目。表內「未開放」代表目前未實作，後續須先核對原版資料與戰鬥條件。

| 技能 | 代碼 | 保留前置的原因 |
|---|---|---|
| [卸除影子](https://www.divine-pride.net/database/skill/5313) | `ABC_STRIP_SHADOW` | 不開放卸除裝備 |
| [烈火戰車](https://www.divine-pride.net/database/skill/5014) | `ALL_FULL_THROTTLE` | 尚未支援反作用與 SP 消耗 |
| [製作毒藥](https://www.divine-pride.net/database/skill/407) | `ASC_CDP` | 製作毒藥瓶，目前免耗材料 |
| [反射盾](https://www.divine-pride.net/database/skill/252) | `CR_REFLECTSHIELD` | 未開放反射 |
| [蓄力刺擊](https://www.divine-pride.net/database/skill/5206) | `DK_CHARGINGPIERCE` | 未開放刺擊累積 |
| [死侍武器-標記](https://www.divine-pride.net/database/skill/5203) | `DK_SERVANT_W_SIGN` | 未開放劍氣標記連動 |
| [偽裝強化](https://www.divine-pride.net/database/skill/2033) | `GC_CLOAKINGEXCEED` | 未開放隱形 |
| [卸除武裝](https://www.divine-pride.net/database/skill/2030) | `GC_WEAPONCRUSH` | 不開放卸除裝備 |
| [震波陷阱](https://www.divine-pride.net/database/skill/118) | `HT_SHOCKWAVE` | 魔物沒有 SP |
| [回彈神盾](https://www.divine-pride.net/database/skill/5257) | `IG_REBOUND_SHIELD` | 需保護隊友 |
| [終極犧牲](https://www.divine-pride.net/database/skill/5261) | `IG_ULTIMATE_SACRIFICE` | 需保護隊友 |
| [聚集](https://www.divine-pride.net/database/skill/2319) | `LG_BANDING` | 需要隊友 |
| [先鋒部隊](https://www.divine-pride.net/database/skill/2313) | `LG_FORCEOFVANGUARD` | 未開放憤怒計數 |
| [虔誠](https://www.divine-pride.net/database/skill/2322) | `LG_PIETY` | 尚未支援聖屬性鎧甲 |
| [威信](https://www.divine-pride.net/database/skill/2318) | `LG_PRESTIGE` | 防禦與魔法迴避公式待核對 |
| [聖冕加護](https://www.divine-pride.net/database/skill/2311) | `LG_REFLECTDAMAGE` | 未開放反射 |
| [摧殘](https://www.divine-pride.net/database/skill/2309) | `LG_TRAMPLE` | 沒有可踩除的敵方陷阱 |
| [聖音](https://www.divine-pride.net/database/skill/369) | `PA_GOSPEL` | 聖音的隊友與敵方隨機效果尚未開放 |
| [偽裝戰術](https://www.divine-pride.net/database/skill/2247) | `RA_CAMOUFLAGE` | 未開放偽裝 |
| [召狼術](https://www.divine-pride.net/database/skill/2240) | `RA_WUGMASTERY` | 尚未開放獨立狼隻 |
| [騎狼術](https://www.divine-pride.net/database/skill/2241) | `RA_WUGRIDER` | 未開放騎狼 |
| [清掃](https://www.divine-pride.net/database/skill/222) | `RG_CLEANER` | 未開放塗鴉 |
| [旗幟塗鴉](https://www.divine-pride.net/database/skill/221) | `RG_FLAGGRAFFITI` | 未開放塗鴉 |
| [流氓本色](https://www.divine-pride.net/database/skill/223) | `RG_GANGSTER` | 需要隊友 |
| [卸除鎧甲](https://www.divine-pride.net/database/skill/217) | `RG_STRIPARMOR` | 不開放卸除裝備 |
| [卸除頭盔](https://www.divine-pride.net/database/skill/218) | `RG_STRIPHELM` | 不開放卸除裝備 |
| [卸除盾牌](https://www.divine-pride.net/database/skill/216) | `RG_STRIPSHIELD` | 不開放卸除裝備 |
| [卸除武器](https://www.divine-pride.net/database/skill/215) | `RG_STRIPWEAPON` | 不開放卸除裝備 |
| [死亡反彈](https://www.divine-pride.net/database/skill/2003) | `RK_DEATHBOUND` | 未開放特殊反擊 |
| [龍之咆哮](https://www.divine-pride.net/database/skill/2009) | `RK_DRAGONHOWLING` | 未開放恐懼狀態 |
| [血腥欲望](https://www.divine-pride.net/database/skill/2303) | `SC_BLOODYLUST` | 未開放狂暴領域 |
| [混沌恐慌](https://www.divine-pride.net/database/skill/2301) | `SC_CHAOSPANIC` | 未開放混亂領域 |
| [異次元之門](https://www.divine-pride.net/database/skill/2300) | `SC_DIMENSIONDOOR` | 未開放傳送 |
| [緊急脫身](https://www.divine-pride.net/database/skill/5010) | `SC_ESCAPE` | 未開放後退設陷阱 |
| [漩渦](https://www.divine-pride.net/database/skill/2302) | `SC_MAELSTROM` | 未開放地面魔法吸收 |
| [人孔](https://www.divine-pride.net/database/skill/2299) | `SC_MANHOLE` | 未開放隔離目標 |
| [卸除配件](https://www.divine-pride.net/database/skill/2298) | `SC_STRIPACCESSARY` | 不開放卸除裝備 |
| [太陽和月亮和星星的朋友](https://www.divine-pride.net/database/skill/442) | `SG_FRIEND` | 需要同隊武道家觸發 |
| [迷惑魅影](https://www.divine-pride.net/database/skill/5293) | `SHC_ENCHANTING_SHADOW` | 未開放影子傷口累積 |
| [強效毒液](https://www.divine-pride.net/database/skill/5290) | `SHC_POTENT_VENOM` | 魔物尚未採用 RES 抵抗力 |
| [創星之書](https://www.divine-pride.net/database/skill/2587) | `SJ_BOOKOFCREATINGSTAR` | 限攻城及 PvP，不能對魔物使用 |
| [次元之書](https://www.divine-pride.net/database/skill/2586) | `SJ_BOOKOFDIMENSION` | 限攻城及 PvP，不能對魔物使用 |
| [太陽月亮星星的紀錄](https://www.divine-pride.net/database/skill/2588) | `SJ_DOCUMENT` | 目前不需重置指定地圖與仇敵 |
| [重力控制](https://www.divine-pride.net/database/skill/2585) | `SJ_GRAVITYCONTROL` | 限攻城及 PvP，不能對魔物使用 |
| [新星爆炸](https://www.divine-pride.net/database/skill/2582) | `SJ_NOVAEXPLOSING` | 限攻城及 PvP，不能對魔物使用 |
| [太陽月亮星星的淨化](https://www.divine-pride.net/database/skill/2589) | `SJ_PURIFY` | 目前沒有視野懲罰 |
| [拳皇降臨](https://www.divine-pride.net/database/skill/2581) | `SJ_STAREMPEROR` | 限攻城及 PvP，不能對魔物使用 |
| [鍊金術師的靈魂](https://www.divine-pride.net/database/skill/445) | `SL_ALCHEMIST` | 未開放靈魂專用藥水製作 |
| [吟遊詩人和舞孃的靈魂](https://www.divine-pride.net/database/skill/455) | `SL_BARDDANCER` | 尚未開放跨職演奏 |
| [武道家的靈魂](https://www.divine-pride.net/database/skill/447) | `SL_MONK` | 尚無組隊及連技 SP 消耗機制 |
| [流氓的靈魂](https://www.divine-pride.net/database/skill/456) | `SL_ROGUE` | 未開放卸除保護與潛行加速 |
| [悟靈士的靈魂](https://www.divine-pride.net/database/skill/461) | `SL_SOULLINKER` | 未開放對隊友施放凱系技能 |
| [巫師的靈魂](https://www.divine-pride.net/database/skill/453) | `SL_WIZARD` | 目前不需消耗魔力礦石 |
| [暗影追蹤](https://www.divine-pride.net/database/skill/389) | `ST_CHASEWALK` | 潛行與解除後的效果未開放 |
| [全部卸除](https://www.divine-pride.net/database/skill/476) | `ST_FULLSTRIP` | 不開放卸除裝備 |
| [自由保護](https://www.divine-pride.net/database/skill/475) | `ST_PRESERVE` | 抄襲由技能樹選配，無覆寫機制 |
| [平安的休息](https://www.divine-pride.net/database/skill/422) | `TK_HPTIME` | 需要坐下並有其他跆拳系角色在場 |
| [獵鷹精熟](https://www.divine-pride.net/database/skill/5327) | `WH_HAWK_M` | 未開放獨立獵鷹 |
