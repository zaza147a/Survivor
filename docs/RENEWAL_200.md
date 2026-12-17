# Lv.200 地圖開發驗收

此分支尚未發布。75 張可選來源地圖沿用現有區域場景，怪物池取已接入的子集。實際可以選擇的地圖與魔物以建置產生的 Wiki 為準。

## 來源與排序

以 rAthena `1c3305835acb7387463b9e1395c2b58082bc8a1b` 的 `db/re` 與 `npc/re/mobs` 為來源。安裝 PyYAML 後執行 `python3 scripts/scan-survivor-200.py /path/to/rathena docs/RENEWAL_200.csv`。清冊收錄含變體與召喚物的 2,546 筆資料，其中 1,285 筆有常駐生成地圖。技能欄為資料庫技能名稱，實作狀態需另行驗收。

依 FIRST_BATCH_CARD_LIST 排序的卡片來源優先，其次為其他 MVP、屬性／傷害／抗性／技能標籤，最後為其他怪物。沒有地圖的怪物需另查事件與副本腳本。

## 裝備驗收

新增 31 件裝備。每件使用原物品 ID，另有背包圖示與詳細插畫。用 RAGX 轉換玩家提供的 data.grf，來源路徑、來源雜湊與 PNG 雜湊均收錄在 `assets/ragx-map-items/report.json`。在可匯入 ragx 的環境下執行 `python3 scripts/export-survivor-map-gear.py /path/to/data.grf /path/to/new-directory` 可重現轉換。

建置測試要求 203 件候選裝備都有掉落及圖示。這項檢查涵蓋掉落池與素材，不代表所有原作裝備的特殊腳本都已實作。初學者限定裝備仍僅供收藏、出售。妖君帽同時占用頭上、中、下三個部位。

|物品 ID|裝備|來源怪物|部位|
|---|---|---|---|
|1116|武士刀|thief_bug_male|武器|
|1148|星塵劍|vagabond_wolf|武器|
|1162|雙手重劍|doppelganger|武器|
|1168|巨大雙手劍|doppelganger|武器|
|1232|妖短劍 泣神怨|osiris|武器|
|1255|秘刃 闇嘯|osiris|武器|
|1285|恰克蘭拳刃|osiris|武器|
|1358|毀滅之斧|orc_skeleton|武器|
|1361|雙手斧|minorous、n_minorous|武器|
|1411|騎士長矛|doppelganger|武器|
|1455|長槍|caramel|武器|
|1471|火靈之矛|dark_snake_lord|武器|
|1474|加野矛|dark_snake_lord|武器|
|1476|死神之鐮|baphomet|武器|
|1918|琵琶|wicked_nymph|武器|
|1939|緋紅色小提琴|wicked_nymph|武器|
|1995|緋紅色鋼鐵鞭子|wicked_nymph|武器|
|2233|頭箍|isis|頭飾上段|
|2258|尖角髮圈|doppelganger|頭飾上段|
|2294|星星髮夾|marionette|頭飾上段|
|2310|長大衣|caramel|護甲|
|2407|玻璃鞋|marionette|鞋子|
|2513|薄紗圍巾|bacsojin|披肩|
|2521|天使之溫暖|vagabond_wolf|披肩|
|2618|黑狐頸鏈|matyr|飾品|
|5141|傀儡娃娃|marionette|頭飾上段|
|5160|山羊頭盔|baphomet|頭飾上段|
|5367|妖君帽|hyegun|頭上中下|
|15013|克萊爾外套|hyegun|護甲|
|16040|緋紅色鐵錘|marionette、petite|武器|
|28106|緋紅色雙手斧|n_minorous|武器|
