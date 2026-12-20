# 古代冰峽谷卡片核對紀錄

2026-12-20。使用 [rAthena db/re](https://github.com/rathena/rathena/tree/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re) 的 item_db_etc.yml、item_combos.yml，台服名稱與說明對照 [iteminfo_new.lua](https://github.com/z2911902/ROItemSearchApp/blob/440c8d5e5f2a28dde425e4b330d8629d49c204a5/data/iteminfo_new.lua)。

[東部](https://www.divine-pride.net/database/map/jor_back5) 與 [西部](https://www.divine-pride.net/database/map/jor_back6) 依各圖數量配置，各怪物的 Source 欄位記錄數值及卡片來源。鎖定版 mob_db.yml 僅列編號和代號。實戰使用 DivineAttack 上下限，出手與移速用公開每秒速率換算。技能無記錄，沿用一般怪物普攻，射程 0 的蛋不攻擊。只新增卡片掉落，沿用同區普通卡與無雜物地圖的 Zeny 規則。

| 卡片 | 核對重點 |
| --- | --- |
| 300455 可波 | 三種可波共用。小型每 +4、中型每 +3 分開計算，中型限 5 級武器。 |
| 300457、300458 | 大型傷害取鞋子精煉。同一卡組只啟用一次，分物理、魔法。 |
| 300456、300461 | 依鎖定腳本，2 級防具或 5 級武器的額外加成包含在精煉 +10 判斷內。 |
| 300360、300470 | 閃亮海帶保留 +9、+11 門檻，熊蟲依攻擊屬性。單人模式無技能 SP 消耗，飾品卡共用部位。 |
| [300471](https://www.divine-pride.net/database/monster/21982) | 已開放，維持副本原掉落。最大 HP -20%，動物、惡魔、水、暗各 +25% 物傷。 |
| [300465](https://www.divine-pride.net/database/monster/21989) | 待開。原出處 jor_root1、jor_root2、jor_maze。 |
| [300379](https://www.divine-pride.net/database/monster/21600) | 待開。原出處 jor_ab01。 |
