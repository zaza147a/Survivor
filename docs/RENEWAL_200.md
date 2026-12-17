# Lv.200 地圖開發驗收

此分支尚未發布。75 張可選來源地圖沿用現有區域場景，怪物池取已接入的子集。正式發布前仍須補齊下表並通過完整建置測試。

## 來源與排序

以 rAthena `1c3305835acb7387463b9e1395c2b58082bc8a1b` 的 `db/re` 與 `npc/re/mobs` 為來源。安裝 PyYAML 後執行 `python3 scripts/scan-survivor-200.py /path/to/rathena docs/RENEWAL_200.csv`。清冊收錄含變體與召喚物的 2,546 筆資料，其中 1,285 筆有常駐生成地圖。技能欄為資料庫技能名稱，實作狀態需另行驗收。

依 FIRST_BATCH_CARD_LIST 排序的卡片來源優先，其次為其他 MVP、屬性／傷害／抗性／技能標籤，最後為其他怪物。沒有地圖的怪物需另查事件與副本腳本。

## 裝備缺口

建置測試保留零缺口要求。下表記錄擴充地圖的未接入掉落與圖示。

|物品 ID|怪物|已接入掉落|已有圖示|
|---|---|---|---|
|1116|thief_bug_male|無|無|
|1148|vagabond_wolf|無|無|
|1162|doppelganger|無|無|
|1168|doppelganger|無|無|
|1232|osiris|無|無|
|1255|osiris|無|無|
|1285|osiris|無|無|
|1358|orc_skeleton|無|無|
|1361|minorous、n_minorous|無|無|
|1411|doppelganger|無|無|
|1455|caramel|無|無|
|1471|dark_snake_lord|無|無|
|1474|dark_snake_lord|無|無|
|1476|baphomet|無|無|
|1918|wicked_nymph|無|無|
|1939|wicked_nymph|無|無|
|1995|wicked_nymph|無|無|
|2233|isis|無|無|
|2258|doppelganger|無|無|
|2294|marionette|無|無|
|2310|caramel|無|有|
|2407|marionette|無|無|
|2513|bacsojin|無|無|
|2521|vagabond_wolf|無|無|
|2618|matyr|無|無|
|5141|marionette|無|無|
|5160|baphomet|無|無|
|5367|hyegun|無|有|
|15013|hyegun|無|無|
|16040|marionette、petite|無|無|
|28106|n_minorous|無|無|
