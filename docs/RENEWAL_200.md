# Lv.200 地圖開發驗收

此分支尚未發布。83 張可選來源地圖沿用現有區域場景，怪物池取已接入的子集。實際可以選擇的地圖與魔物以建置產生的 Wiki 為準。

## 2026-12-17 生成與續玩驗收

[地圖結果](RENEWAL_200_MAPS.csv)涵蓋 83 張地圖。本次以建置後的單人引擎載入區域碰撞資料，逐秒呼叫生成排程並移除抽樣後的怪物，讓下一輪有空位。306 組地圖與普通魔物搭配皆自然抽到，每圖觀測到 4 次怪潮、13 次菁英。排程測試另會直接生成未抽到的罕見種類，報表的自然抽取數不計入補測。這些次數是在持續清怪、有生成空位時測得。

240 組終局選項各在 600 秒檢查首領、位置與存檔，保留約七成 HP 續玩，核對血量、攻擊力、速度和成長係數。測試透過引擎擊殺函式觸發掉落，檢查拾取階段與勝利回呼。這不衡量特定角色是否能打贏。另測 32 組舊存檔的終局邊界。

[魔物能力](RENEWAL_200_MONSTERS.csv)列出 147 種開放魔物。數值為 R 版基礎資料，Attack2 是魔法攻擊基值，AttackDelay 與 WalkSpeed 以毫秒表示。普通怪出生時成長係數為 50% 至 120%，菁英 HP 另乘 5。143 種魔物普攻通過，蟲蛹、盜蟲卵、氣泡蟲與大嘴鳥蛋依 AI 06 不普攻。原始資料未指定的 INT 預設 1。表末兩欄比較 R 版技能與 MVP 排程，非 MVP 另有獨立技能邏輯，例如長老樹精的火箭術。未列入排程不代表技能必然缺漏，也不能視為已完成。

執行 `SURVIVOR_BUILT_SCOPE=maps node scripts/test-survivor-built-client.mjs <建置目錄> <結果檔>` 可重跑地圖檢查。一般完整驗收也會執行這組測試。

## 普通魔物技能與戰鬥抽測

執行 `python3 scripts/import-ordinary-skills.py /path/to/rathena` 讀取下方指定版本的 `db/re`。倍率參考 PandasWS/Pandas 的 `292be125d3ad516dc20f4e183a3ab80a0fb918d5` 中的 battle.cpp、skill.cpp。單人版每秒檢查施法，同一招每輪只擲一次，施法失敗保留當次普攻。施法後保留普攻空檔。普通怪每隻至多接受三次治癒術或投擲藥水（合併計次），禁止替首領補血。隱匿最多五秒，脅持只造成傷害，出血攻擊有機會每十秒扣血。地面魔法以遊戲內範圍與分段判定。

建置驗收以指定條件逐筆觸發 125 種普通魔物的 347 條規則，涵蓋 71 種技能。設定觸發條件的測試不逐招核對正服傷害。Wiki 普通魔物技能只列已啟用項目。

投擲藥水依技能等級、隨機量及目標 VIT 計算。霜凍與滑動陷阱可拆除。黑暗扣 HIT、FLEE 各 25%，中毒降低素質防禦 25% 並依最大 HP 扣血。詛咒降低移速、LUK 歸零且物理 ATK 減少 25%。九尾狐屬性變更隨機選擇屬性與 Lv.1–4，火狩在三格內破隱。魔物施放 Lv.10 挑釁只降低玩家素質防禦。NPC_PROVOCATION 在單人版重新判斷追擊目標。可中斷詠唱受傷時取消。

依需求排除普通魔物 56 筆規則，包含卸除武器、魔法效果解除、隨從、反射及防禦技能（含霸體）。MVP 的建置資料也排除這些能力。保留玩家技能、裝備效果、怪物基礎防禦及既有三次治癒限制。其餘未啟用項目為演出 117 筆、變身傳送等 34 筆、撿物 12 筆與缺觸發條件 8 筆。氣泡蟲的特殊移動需鍊金術師召喚等條件，野生版本維持原本的受傷自爆行為。

[終局抽測紀錄](RENEWAL_200_BATTLES.csv)為開發期間樣本。使用建置版遊戲引擎與 275 級風鷹，模擬角色裝備 +20 弓並使用漸進狙擊及毀滅風暴。每張地圖取第一個終局，預先抽取傷害強化後跳至 599.95 秒，讓角色自行攻擊。83 場中 73 勝、10 敗，全部進入結算。另將敗場開啟測試免傷，沿用角色攻擊，10 場都能擊殺。免傷場只用於排查無敵或回血循環。兩場完整流程從零秒開始，不預抽強化，普隆德拉原野與 gl_church 均勝利。抽卡、走位與傷害有亂數，結果不代表一般玩家勝率。

重跑指令為 `SURVIVOR_BUILT_SCOPE=clear node scripts/test-survivor-built-client.mjs <建置目錄> <結果檔>`。可加 `MAP_FILTER` 正規表示式篩選地圖、`FULL_RUN=1` 從開場測試、`CHECK_DAMAGE=1` 開啟測試免傷。一般場檢查有勝敗結算，免傷場必須獲勝。

## 來源與排序

以 rAthena `1c3305835acb7387463b9e1395c2b58082bc8a1b` 的 `db/re` 與 `npc/re/mobs` 為來源。安裝 PyYAML 後執行 `python3 scripts/scan-survivor-200.py /path/to/rathena docs/RENEWAL_200.csv`。清冊收錄含變體與召喚物的 2,546 筆資料，其中 1,285 筆有常駐生成地圖。技能欄為資料庫技能名稱，實作狀態需另行驗收。

依 FIRST_BATCH_CARD_LIST 排序的卡片來源優先，其次為其他 MVP、屬性／傷害／抗性／技能標籤，最後為其他怪物。沒有地圖的怪物需另查事件與副本腳本。

## 台服地圖與緋紅武器

本批以 Divine Pride 的 twRO 2023 分布核對新增魔物及數量。普通怪的數量用於抽取權重，首領依遊戲的終局規則出現。保留 R 版數值與遊戲現行的裝備掉率倍率。地圖及物品來源 ID 記錄於 `scripts/survivor-divine-pride.json`。緋紅色聖言之書採台服掉落名單，只保留狡猾闇神官 #2838，移除一般闇神官 #1117 的該項掉落。兩種闇神官共用卡片 #4141。

地圖選單及 Wiki 讀取 RAGX 由 `data/texture/유저인터페이스/map/{code}.bmp` 轉出的代表圖。夢魘金字塔 B1、B2 原圖與一般金字塔 5F、6F 相同，畫面用紫色區分。地圖圖像供辨識，實戰碰撞仍依所屬區域。驗收時執行 `node scripts/test-survivor-atlas-browser.mjs <建置目錄>`。

|核對地圖|本批核對的魔物與分布數量|
|---|---|
|[吉芬原野 03](https://www.divine-pride.net/database/map/gef_fild03)|獸人嬰兒 × 20、獸人女戰士 × 130|
|[吉芬原野 10](https://www.divine-pride.net/database/map/gef_fild10)|獸人嬰兒 × 20、獸人女戰士 × 40|
|[龍城地下城 1F](https://www.divine-pride.net/database/map/lou_dun01)|黑蛇 × 10、豹皮怪 × 45|
|[崑崙地下城 3F](https://www.divine-pride.net/database/map/gon_dun03)|人蔘精 × 20、惡雲仙人 × 30|
|[夢魘金字塔 B1](https://www.divine-pride.net/database/map/moc_prydn1)|夢魘木乃伊犬 × 50、夢魘木乃伊 × 10|
|[迷藏森林 3F](https://www.divine-pride.net/database/map/prt_maze03)|灰森靈 × 20|
|[龍城地下城 3F](https://www.divine-pride.net/database/map/lou_dun03)|小青 × 10|
|[古城大廳 1F](https://www.divine-pride.net/database/map/gl_cas01)|白幽靈 × 10、鴞裊首領 × 20、鴞裊男爵 × 6、鏡妖 × 20|
|[鐘塔地下 4F](https://www.divine-pride.net/database/map/alde_dun04)|白幽靈 × 10、巫婆 × 50|
|[艾音布羅克原野 07](https://www.divine-pride.net/database/map/ein_fild07)|金屬波利 × 90、三葉鐵甲蟲 × 30、摩爾 × 10|
|[天津地下神社 3F](https://www.divine-pride.net/database/map/ama_dun03)|邪惡箱 × 5、米雅畢 × 1、天狗 × 55|
|[史芬克斯地下城 4F](https://www.divine-pride.net/database/map/in_sphinx4)|邪惡箱 × 4、米洛斯 × 50、帕莎納 × 20|
|[古城監獄 2F](https://www.divine-pride.net/database/map/gl_prison1)|藍鼠 × 5、邪惡使者 × 40|
|[古城修道院](https://www.divine-pride.net/database/map/gl_church)|邪惡箱 × 9、狡猾闇神官 × 2、闇神官 × 60|
|[古城墓地](https://www.divine-pride.net/database/map/gl_chyard)|邪惡箱 × 3、闇神官 × 10、迷幻之王 × 1|
|[吉芬原野 06](https://www.divine-pride.net/database/map/gef_fild06)|黑蛇 × 30|
|[夢魘金字塔 B2](https://www.divine-pride.net/database/map/moc_prydn2)|夢魘木乃伊犬 × 30|

|緋紅武器|遊戲內掉落魔物|
|---|---|
|[緋紅色左輪手槍](https://www.divine-pride.net/database/item/13127)|金屬波利、摩爾|
|[緋紅色風魔飛鏢](https://www.divine-pride.net/database/item/13327)|天狗|
|[緋紅色騎兵之劍](https://www.divine-pride.net/database/item/13454)|帕莎納|
|[緋紅色長矛](https://www.divine-pride.net/database/item/1443)|灰森靈|
|[緋紅色騎士長矛](https://www.divine-pride.net/database/item/1498)|鴞裊首領|
|[緋紅色鐵錘](https://www.divine-pride.net/database/item/16040)|小龍、傀儡娃娃、豹皮怪|
|[緋紅色權仗](https://www.divine-pride.net/database/item/1680)|巫婆|
|[緋紅色天弓](https://www.divine-pride.net/database/item/18130)|鴞裊男爵|
|[緋紅色拳套](https://www.divine-pride.net/database/item/1839)|小青|
|[緋紅色小提琴](https://www.divine-pride.net/database/item/1939)|妖仙女、米雅畢|
|[緋紅色鋼鐵鞭子](https://www.divine-pride.net/database/item/1995)|妖仙女、人蔘精|
|[緋紅色魔杖](https://www.divine-pride.net/database/item/2025)|鴞裊首領|
|[緋紅色雙手巨劍](https://www.divine-pride.net/database/item/21015)|迷幻之王|
|[緋紅色拳刃](https://www.divine-pride.net/database/item/28007)|邪惡使者|
|[緋紅色雙手斧](https://www.divine-pride.net/database/item/28106)|滅絕米洛斯|
|[緋紅色聖言之書](https://www.divine-pride.net/database/item/28604)|狡猾闇神官|
|[緋紅色大駒短劍](https://www.divine-pride.net/database/item/28705)|三葉鐵甲蟲、帕莎納|

鏡妖的石化和夢魘木乃伊的睡眠在本作以短暫停止行動表示。道具型卡片的額外掉落依既有規則換算為 Zeny。夢魘木乃伊的 3% 發動率依鎖定版本中標為非官方的數值。

## 裝備驗收

前批 31 件、本批 33 件裝備。每件使用原物品 ID，另有背包圖示與詳細插畫。用 RAGX 轉換玩家提供的 data.grf，來源路徑、來源雜湊與 PNG 雜湊均收錄在 `assets/ragx-map-items/report.json`。在可匯入 ragx 的環境下執行 `python3 scripts/export-survivor-map-gear.py /path/to/data.grf /path/to/new-directory` 可重現轉換。

建置測試要求 236 件候選裝備都有掉落及圖示。這項檢查涵蓋掉落池與素材，不代表所有原作裝備的特殊腳本都已實作。初學者限定裝備仍僅供收藏、出售。妖君帽同時占用頭上、中、下三個部位。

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

## 普攻射程、預警與多段技能驗收

用建置完成的遊戲執行下列命令。資料比對需要 PyYAML 和 rAthena 1c3305835acb7387463b9e1395c2b58082bc8a1b 的 db/re 目錄。

```sh
SURVIVOR_AUDIT_ROWS=/tmp/renewal-rows.json node scripts/test-survivor-built-client.mjs "$SITE"
python3 scripts/audit-survivor-renewal.py /tmp/renewal-rows.json "$RATHENA/db/re"
node --test scripts/test-survivor-upper-damage.mjs
```

- 147 種魔物比對 AttackRange、AttackDelay 及 Ai。143 種能連續普攻，另外 4 種為 Ai 6。射程從碰撞邊緣算起，每格 32 像素。海盜之王半徑 41，普攻 1 格，兩者中心距離上限 73 像素。
- 14 隻 MVP 普攻固定落點，預警 500 毫秒後複查位置、射程、牆壁及存活狀態。技能預警至少 1 秒。水球術 10 級在 9 格啟動，實測首擊後離開原地 33 像素，餘下 24 波都能避開。
- 比對 545 筆技能定義，涵蓋 309 筆基礎與交易技能、45 筆轉生與拳皇技能和 191 筆後續職業技能。18 筆三轉以上差異沿用 Landgris 計算機基準。另有神之威壓按總倍率分三段顯示，以及拳皇日系踢擊額外一段火屬性傷害。持續地面技、觸發技和條件追加傷害須依技能邏輯計算，不能單靠 HitCount 推算實戰次數。
- 螺旋擊刺 5 級在 Base 99、ATK 148 下，五次原始傷害各 586。測試須初始化 charExp，避免模擬角色以 Base 1 施放。
- 自動魅影唸咒覆蓋兩個職業階段及 20 個合資格法術。火箭術、冰箭術另驗證真實普攻觸發、施放等級及避免追擊遞迴。隕石落點隨機，不保證命中。需要火狩的法術仍會檢查火狩狀態。

### 全職業攻擊段數回歸

| 測試群組 | 招數 | 技能等級案例 | 驗收內容 |
|---|---:|---:|---|
| 基礎職業與擴充職業 | 107 | 746 | 追蹤一次施放到延遲效果結束，排除濺射、彈射及回響，核對主傷害事件數和扣血紀錄 |
| 進階二轉與拳皇 | 18 | 117 | Base 99 各級施放，逐段核對原始傷害、盾牌隨機加值範圍、實際扣血和連攜條件 |
| 三轉、四轉與天帝 | 95 | 604 | Chromium 逐級施放，另外以 834 組等級與條件測試傷害結算、分段、種族、位置和增益 |
| 合計 | 220 | 1467 | 每個技能等級只計一次 |

建置後執行前一節的命令，再以 `CHROMIUM_PATH=/usr/bin/chromium node scripts/test-survivor-rebirth-browser.mjs "$SITE" --upper --all-ranks` 驗證高階職業。瀏覽器測試確認施放和效果，逐段數字另由測試程式在固定條件下比對。

- 動物猛擊依 HT_POWER 的正數 HitCount 進行兩次計傷，每次倍率為（50＋8 × STR）％。已核對同一目標的兩次扣血。
- 火柱攻擊依 Pandas 的玩家分支，MATK 先加 100＋50 × 技能等級再乘總倍率，分段顯示。玩家和魔物的分段規則不同。
- 心靈震波、黑暗瞬間及連續盾擊補上 Base 等級修正。連續盾擊計入盾牌重量、精煉與浮動加值。朔月腳採 Landgris 的 1 至 3 級公式。修正高階技能浮點運算使半點傷害向下取整的誤差。
- 隕石術、暴風雪、亡命之徒只核對合理的命中範圍。隨機施放依實際抽到的技能記帳，病毒散播依中毒判定。連刺攻擊依目標體型改變次數。各級通過代表符合所列測試條件，未涵蓋所有配裝與正服隨機分布。阿修羅霸凰拳維持本作無 SP 消耗的既有設定。
