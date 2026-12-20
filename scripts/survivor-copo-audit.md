# 古代冰峽谷卡片核對紀錄

2026-12-20。使用 [rAthena db/re](https://github.com/rathena/rathena/tree/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re) 的 item_db_etc.yml、item_combos.yml，台服名稱與說明對照 [iteminfo_new.lua](https://github.com/z2911902/ROItemSearchApp/blob/440c8d5e5f2a28dde425e4b330d8629d49c204a5/data/iteminfo_new.lua)。

[東部](https://www.divine-pride.net/database/map/jor_back5) 與 [西部](https://www.divine-pride.net/database/map/jor_back6) 依各圖數量配置，各怪物的 Source 欄位記錄數值及卡片來源。鎖定版 mob_db.yml 僅列編號和代號。實戰使用 DivineAttack 上下限，出手與移速用公開每秒速率換算。技能無記錄，沿用一般怪物普攻，射程 0 的蛋不攻擊。只新增卡片掉落，沿用同區普通卡與無雜物地圖的 Zeny 規則。

| 卡片 | 核對重點 |
| --- | --- |
| 300455 可波 | 三種可波共用。小型每 +4、中型每 +3 分開計算，中型限主手 5 級武器，精煉讀取插卡武器。 |
| 300457、300458 | 大型傷害取鞋子精煉。同一卡組只啟用一次，分物理、魔法。 |
| 300456、300461 | 依鎖定腳本，2 級防具或 5 級武器的額外加成包含在精煉 +10 判斷內。 |
| 300360、300470 | 閃亮海帶保留 +9、+11 門檻，熊蟲依攻擊屬性。單人模式無技能 SP 消耗，飾品卡共用部位。 |
| [300471](https://www.divine-pride.net/database/monster/21982) | 已開放，維持副本原掉落。最大 HP -20%，動物、惡魔、水、暗各 +25% 物傷。 |
| [300465](https://www.divine-pride.net/database/monster/21989) | 聖地地下 [1F](https://www.divine-pride.net/database/map/jor_root1)、[2F](https://www.divine-pride.net/database/map/jor_root2)、[蛇之迷宮](https://www.divine-pride.net/database/map/jor_maze) 權重 20、60、30。盾牌 +7、+10 分別啟用對象屬性與距離增傷。 |
| [300379](https://www.divine-pride.net/database/monster/21600) | [廢棄坑洞 1F](https://www.divine-pride.net/database/map/jor_ab01) 權重 10。全種族抗性 +15%，全體型抗性在 +12 由 -25% 轉為 +25%。 |

四張圖沿用上列鎖定版本和一般地圖規則。各圖 5、5、3、5 筆出沒紀錄，共 12 種魔物。兩種守衛共用 300460。12 種魔物皆無公開技能紀錄。21600 的圖鑑立繪與 21534 的 PNG 雜湊相同，使用本機 GRF 的 EP19_MD_RGAN_E 動作與圖檔，數值和掉落仍取 21600。

教團主教卡片 300459 搭配 300460、300462、300463 各加對應三屬性魔法傷害 15%，搭配 300461、300466 分別加近、遠距離物理傷害 15%。同一組合只計一次。洞穴燈籠魚 300372 搭配廢棄的原始蠕蟲 300369 另加無屬性攻擊抗性 5%。
