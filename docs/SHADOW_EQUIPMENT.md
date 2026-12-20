# 影子裝備與魔物抗性（2026-12-20）

## 資料與例外

- 依[台服道具文字](https://github.com/z2911902/ROItemSearchApp/blob/440c8d5e5f2a28dde425e4b330d8629d49c204a5/data/iteminfo_new.lua)與玩家提供的 88.pdf（[原文](https://forum.gamer.com.tw/C.php?bsn=4212&snA=437371)）核對。3.0 採第 2、3、11–16 頁。4.0 依職業段落及第 32–48 頁，詞條依玩家另附截圖。8100001 起為本作內部編號，不代表台服道具 ID。
- 3.0 兩組三件分別判定精煉總和。四件同職業加大師雙件才提供雙抗無視 20%。聖裁者 4.0 三件合計 +27 依第 43–44 頁計 RES 無視 10%。單人模式不開放 SP 詞條。無限霸體、防擊退及魔力礦石消耗沒有套用。
- 零號細胞洛克斯的地形與八隻魔物另外組成影子專屬地圖，保留原掉落。每次擊殺另獨立抽取一次裝備及一次能源石，各 0.1%，線上和離線走相同函式。共 24 件一般、36 件職業 3.0、68 件職業 4.0、24 件通用大師。4 件號碼球裝備只供兌換。
- 普通鎚每次一把必定 +1，上限 +10。高級鎚一把升至 +9，限 +8 以下。影子附魔免費清單槽，不退還能源石。4.0 自選滿值，依序收 5、10 顆。大師手套與神盾收 1、5 顆。3.0 職業裝收 1 顆和功能 3 顆或技能 5 顆。
- 原始庫存按道具編號及精煉值堆疊。穿戴或附魔後以獨立物件保存，按角色、進階路線、職業和部位引用。跨職業共用同一件時，附魔和精煉共用。材料欄直接讀取既有存檔，三種號碼球保留 clear、dawn、master。負數編號只在材料欄使用。
- 材料圖直接來自玩家的 data.grf，19 種增幅設計圖共用 amp_blueprint。影子裝按系列與部位顯示，純淨與清澈使用同部位通用圖。

## Renewal 抗性

- [rAthena db/re](https://github.com/rathena/rathena/blob/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re/mob_db.yml) 與 [Landgris enemylist](https://github.com/Landgris/ROCalculator/blob/b70700e2f44511e4e706db5311c4cf9095f78cf4/data/enemylist.json)。162 筆 Lv.200 以上紀錄含 35 筆 MVP。14 筆直接對應，148 筆借用同類別最接近等級資料，同等級優先同種族。Wiki 列出來源編號。
- 使用既有 RO 計算機技能結算順序。各來源無視率合計上限 50%，剩餘抗性 R 向下取整。防禦後傷害乘以 (2000 + R) / (2000 + 5R) 後向下取整。沿用普通攻擊與特定技能豁免。DEF/MDEF 無視與抗性無視分開。
- 驗收涵蓋 test-survivor-shadow.mjs、test-survivor-built-client.mjs 與 test-survivor-rebirth-browser.mjs 的 --shadow、--offline、--map-levels。
