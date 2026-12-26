# 第八階段裝備附魔核對紀錄

附魔配方 10043 已補登[尼羅河貴族高跟鞋-LT](https://ragnaplace.com/zh-t/ro/tw/item/470354)，與守護精靈祈禱之鞋-LT、神龍戰靴-LT 共用單人版材料與成功率。

## 深層・黑炎王座與連通之環

依玩家提供的《黑炎.pdf》實作六套裝備與附魔。等級上限已是 275。黑炎龍每次用 1 個，採一般附魔成功率與保底。SP 尚未開放。防具與右飾品圖示採星雲防具與星際徽章。

依 PDF 第 1 至 6 頁，防具 A 階每 +4 後並列的兩項能力均按精煉計算，法袍減少變動詠唱。第 10 至 11 頁的力量、靈巧胸針 Lv.5 每 +2 增加 7 P.ATK，幸運胸針同級增加 6 P.ATK，兩種法系胸針增加 7 S.MATK。

前四隻取自 [21555](https://www.divine-pride.net/database/monster/21555)、[21579](https://www.divine-pride.net/database/monster/21579)、[21571](https://www.divine-pride.net/database/monster/21571)、[21563](https://www.divine-pride.net/database/monster/21563)，使用 data.grf 動作。高攻擊力的後三隻依雙抗遞增排列，資料見 [21935](https://www.divine-pride.net/database/monster/21935)、[21927](https://www.divine-pride.net/database/monster/21927)、[21943](https://www.divine-pride.net/database/monster/21943)，使用玩家提供的三張動作圖，缺 ACT 的方向和幀間隔為暫定。各王缺少的動作時間參考 ProvisionalStats 所指原型，專屬技能表未核實，依指定採通用 MVP 技能。

單人副本限定減傷 99.99%，每隻王獨立 1% 從 12 件中等機率抽取 1 件，不套用掉寶加成。通關發 1 個黑炎龍。沒有小怪與局內升級。無盡塔不加入這七隻王。

[普通連通之環 490088](https://divine-pride.net/database/item/490088) 採 twRO 說明，與 LT 共用玩家提供的圖示。普通版加入轉蛋，LT 由普通版消耗一顆伊美樂心臟能量碎片改造，保留原卡。阿哈特的 MSP 與未開放的精髓不計入能力。

## 耶斯卡夫頭冠

2026-12-20 依台服[頭冠](https://ro.gnjoy.com.tw/notice/notice_view.aspx?id=218159)、[附魔](https://ro.gnjoy.com.tw/notice/notice_view.aspx?id=218161)、[配套卡片](https://ro.gnjoy.com.tw/notice/notice_view.aspx?id=218160)與[附魔槽](https://ragnaplace.com/zh-t/ro/tw/item/400723)核對。兩頂冠冕共用三槽，每次消耗吉芬魔法大賽硬幣 1 枚。第 1 槽 STR、VIT、INT、LUK 各至 +5，第 2 槽五種能力各至 Lv.4，第 3 槽二選一。聰慧依 313414、313416、313415、313417 升級。權能依 [Renewal db/re 1c33058](https://github.com/rathena/rathena/blob/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re/item_db_etc.yml#L85879-L85892) 命中有 5% 機率觸發 10 秒，審判官對應物理，執行官對應魔法。

單人版將兩冠放入 MVP 轉蛋，18 張卡由海洋迷宮 22370 各自基礎 5% 掉落，套用掉寶加成。依單人版指定，A 階頭冠只計超過 +10 的精煉次數，每級 +12%，到 +20 共 +120%。同款卡片的頭冠加成只計一次。卡片本體按所在武器精煉值逐張加成，每級 +1%。未開放技能列在卡片說明。男女外觀、物品圖與 18 張卡面皆取自玩家提供的 data.grf。

## 初版紀錄

2026-12-20。從 887 件 Wiki 裝備比對 [RagnaPlace 台服附魔清單](https://ragnaplace.com/zh-t/ro/tw/enchant/simulator) 的 199 組配方。99 件符合 27 組。下表的裝備頁可核對各槽的候選項。僅有韓服對應、其他伺服器資料或未能確認完整附魔池的舊 NPC 配方均未推定開放。

以[台服道具文字 440c8d5](https://github.com/z2911902/ROItemSearchApp/blob/440c8d5e5f2a28dde425e4b330d8629d49c204a5/data/iteminfo_new.lua)核對名稱、數值、條件與單位。六個時光靴觸發效果採用 [Renewal db/re 1c33058](https://github.com/rathena/rathena/blob/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re/item_db_etc.yml#L14229-L14281) 的 4875–4880。台服[頭飾公告](https://ro.gnjoy.com.tw/notice/notice_view.aspx?id=216984)和[時光超越者斗篷 LT 公告](https://ro.gnjoy.com.tw/notice/notice_view.aspx?id=217728)用於核對槽順序，依第四、三、二洞排列。實際槽數以有資料的附魔池為準。

## 單機規則

- 裝備存檔的 enchantments 按槽記錄附魔 ID，和卡片、詞條分開。清空單槽保留其他槽。先填前槽才能開下一槽。相容的 LT 改造保留附魔。
- 每條升級路徑第一個數字為材料 ID，後續依序為可選的最低等級與升級目標。初次與每次升級消耗同種材料 1 個，必定成功，免費清除不退料。台服固定等級按該槽起始值，只有 Lv1 且未列上限的路徑按使用者指定延伸至台服同名連續等級。此延伸為單機規則。
- 星團、星魂與寶石用參宿四靈魂，時光裝用時光結晶，盾和飾品用海神之憤怒，武器用查理斯頓零件，其餘用吉芬魔法大賽硬幣，前者優先。
- 822 個分級 ID 中，727 個常態選項、6 個觸發選項可用。84 個缺少對應技能、5 個只有 SP 效果的選項停用。混合選項照常計算其餘能力。幸運之日不產生額外物品。穿透只影響有相應 RES 或 MRES 的傷害計算，現有地圖魔物未提供這兩欄，木樁可手動設定。
- 每筆效果依序為計算欄位、增量、最低階級、條件、門檻。階級從無到 A 以 0 至 4 表示。特性條件採未加成配點。精煉每 N 級與精煉達 N 級分別計算。固定詠唱和獨立冷卻使用毫秒。

## 驗證

- `python scripts/verify-survivor-enchant.py iteminfo_new.lua dist/wiki.html` 反查台服原文，核對 1,855 筆常態效果的數值、欄位及門檻。觸發型另依 db/re 測試。
- `node --test scripts/test-survivor-enchant.mjs` 驗證材料、逐級升級、換槽、改造、觸發期限、技能範圍及門檻前後。
- `node scripts/test-survivor-rebirth-browser.mjs dist --enchant` 將可用附魔逐一放入正式裝備計算，並驗證箭雨風暴獨立冷卻及兩種螢幕寬度的實際操作。

## 配方索引

| 配方 | 代表裝備 | 件數 | 槽數 |
| --- | --- | ---: | ---: |
| 23 | [時光超越天地樹苗](https://ragnaplace.com/zh-t/ro/tw/item/420106) | 1 | 3 |
| 24 | [堅韌十字巨劍](https://ragnaplace.com/zh-t/ro/tw/item/21063) | 26 | 2 |
| 63 | [波洛西庇佑光劍](https://ragnaplace.com/zh-t/ro/tw/item/500056) | 18 | 2 |
| 164 | [邊界符文冠冕(盧恩龍爵)](https://ragnaplace.com/zh-t/ro/tw/item/400975) | 9 | 3 |
| 10001 | [時光超越者之靴-LT](https://ragnaplace.com/zh-t/ro/tw/item/470183) | 1 | 2 |
| 10003 | [時光超越湧現鎧甲-LT](https://ragnaplace.com/zh-t/ro/tw/item/450299) | 1 | 3 |
| 10009 | [粗暴者龍影鎧甲-LT](https://ragnaplace.com/zh-t/ro/tw/item/450357) | 2 | 3 |
| 10013 | [魔鬼惡火斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480154) | 2 | 3 |
| 10014 | [烏爾蒂奧聖魔法斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480088) | 2 | 3 |
| 10015 | [鬥氣纏身](https://ragnaplace.com/zh-t/ro/tw/item/480149) | 2 | 3 |
| 10016 | [特利斯坦王國斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480452) | 2 | 3 |
| 10017 | [仿生鋁合金花盆-LT](https://ragnaplace.com/zh-t/ro/tw/item/460066)、[奧丁恩惠盾牌-LT、大天使庇佑之盾-LT 等盾牌](https://ro.gnjoy.com.tw/notice/notice_view.aspx?id=217811) | 6 | 2 |
| 10018 | [阿斯特莉亞鎧甲-LT](https://ragnaplace.com/zh-t/ro/tw/item/450385) | 1 | 3 |
| 10019 | [夢羅克盜墓者披巾](https://ragnaplace.com/zh-t/ro/tw/item/480480) | 2 | 3 |
| 10020 | [念動風神斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480242) | 2 | 3 |
| 10021 | [天地樹的信仰](https://ragnaplace.com/zh-t/ro/tw/item/400401) | 1 | 2 |
| 10023 | [神仙蛇精冠](https://ragnaplace.com/zh-t/ro/tw/item/400710) | 1 | 2 |
| 10028 | [曼妙自然之力斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480276) | 2 | 3 |
| 10029 | [變幻莫測魔術斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480175) | 2 | 3 |
| 10032 | [漆黑腐蝕斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480601) | 2 | 3 |
| 10033 | [奧林帕斯之翼-LT](https://ragnaplace.com/zh-t/ro/tw/item/480471) | 1 | 3 |
| 10034 | [占星師黎明戰靴](https://ragnaplace.com/zh-t/ro/tw/item/470291) | 1 | 2 |
| 10035 | [時光超越者斗篷-LT](https://ragnaplace.com/zh-t/ro/tw/item/480312) | 1 | 3 |
| 10036 | [生物圈深淵戒指](https://ragnaplace.com/zh-t/ro/tw/item/490669) | 2 | 3 |
| 10037 | [夜勝魔復仇斗篷](https://ragnaplace.com/zh-t/ro/tw/item/480269) | 4 | 3 |
| 10042 | [礦山洞穴礦石鎧甲-LT](https://ragnaplace.com/zh-t/ro/tw/item/450538) | 1 | 3 |
| 10043 | [審判決議長靴-LT](https://ragnaplace.com/zh-t/ro/tw/item/470182) | 7 | 2 |

## 深層深淵與符文冠冕追加核對

沿用台服 440c8d5 道具文字與專案 Renewal 版本。核對 [深層深淵](https://www.divine-pride.net/database/map/bl_depth2)、[時間裂縫](https://ragnaplace.com/zh-t/ro/tw/item/500092)、[次元冠冕](https://ragnaplace.com/zh-t/ro/tw/item/400529)、[黯淡冰晶武器](https://ragnaplace.com/zh-t/ro/tw/item/500054)及[防具](https://ragnaplace.com/zh-t/ro/tw/item/450270)。道具 510166 無法附魔。時間次元戒指目前沒有可核實的配方。未開放的技能及 SP 消耗效果不套用。

389.pdf 第 21～23 頁列出邊界與時間次元冠冕。介面依第四、三、二洞顯示，依序為基本素質 +5、時空寶石 Lv.3、指定寶石 Lv.10。等級上限依原表，扣材、升級率與保底沿用單機規則。

第 24～28 頁的邊界武器按單雙手與近遠距離分組，物理合併一般與暴擊池，魔法另表。依玩家指定，每槽自選最高值消耗一個查理斯頓零件。單手魔法首槽特定屬性魔法傷害缺值，經確認採 35%。取得方式、掉率與黯淡冰晶品質依玩家指定，見 Wiki 最新消息。

### 三系列逐件檢查

台服道具表 440c8d5。比對[時間裂縫短劍](https://ragnaplace.com/zh-t/ro/tw/item/28785)、[次元單手劍](https://ragnaplace.com/zh-t/ro/tw/item/500092)及上列冠冕、冰晶資料。65 件的配方編號與逐件清單收在 test-survivor-enchant.mjs。

| 裝備 | 件數 | 各槽起始選項數 | 限制 |
|---|---:|---|---|
| 時間裂縫 | 10 | 5、5 | B 刃不能附魔，劇毒結晶僅列 Lv.3 |
| 次元武器 | 18 | 5、5 | 劇毒結晶僅列 Lv.3 |
| 時間次元符文冠冕 | 9 | 4、10、10 | 上限依序為 5、3、10 級 |
| 時間次元戒指 | 9 | 無 | 未確認配方 |
| 黯淡冰晶武器 | 13 | 101、51、2 | 台服原池 179、99、2，未支援的技能專屬選項不開放 |
| 黯淡冰晶防具 | 6 | 1、2、1 | 蛇神三件連動，前兩槽上限 10 級 |

雪花魔力 311221 只啟用近戰普攻 7% 自詠 Lv.7 隕石術與每精煉 3 級增傷 25%。超自然波未開放。311226、311228、311231、311297、311340 可強化裝備觸發的法術，未開放主動技能的冷卻不適用。311244–311246 對應拳皇，311256、311257 對應忍術。套裝精煉、雙 A、左手限制、戒指與防具的檢查見 test-survivor-capsule.mjs，13 組追擊在 check-survivor-capsule-built.mjs 驗證。

## 絕望的連通之環-LT（490452）

台服 [附魔公告](https://ro.gnjoy.com.tw/notice/notice_view.aspx?id=216458) 與 [裝備說明](https://ragnaplace.com/zh-t/ro/tw/item/490452/lt-1)，台服道具表 440c8d5 的 420236、27321–27328、313050–313058，db/re 1c3305835acb7387463b9e1395c2b58082bc8a1b。
前兩槽選六圍、星光，各至 5 級。第三槽只開已有配套的 313051、313052、313053、313056、313057、313058。依單人版飾品規則每次用海神之憤怒 1 個，套用既有機率與保底。
兩種使徒卡由 3097 各自以基礎 10% 判定，原卡 27321 保底不變。套裝依配對各生效一次。SP 和魔神精髓尚未開放。死神安庫的定期扣血沿用現有裝備扣血下限 1 HP。

## 二次元武器共用邊界附魔

依單人版指定，沿用邊界武器的三槽、材料及自選滿值規則。依持武方式與主力技能傷害類型分組。原次元武器的配方 133 維持不變。

| 配方 | 類型 | 二次元武器 |
|---|---|---|
| 38901 | 雙手魔法 | 烏普奧特之杖 |
| 38902 | 單手近戰 | 赤月之書、命運繃帶 |
| 38903 | 雙手近戰 | 夜生活拳刃 |
| 38904 | 單手遠程 | 法爾克斯劍、伊斯佩塔爾矛、科佩什彎刀（510205） |
| 38905 | 雙手遠程 | 驚駭森靈皇后魂矛、熊槍十字弓、魔翼之弓 |

## 德魯伊整合版（2026-12-27）

原始台服開放範圍見上表。以下為單人版增補，完整 ID、圖示來源與實際可選欄位見[裝備核對表](../docs/druid-gear.md)。

- 配方 24 新增堅韌自然短劍。精密調節器 314269、314270 開放在第 2 欄。
- 配方 47 新增黯淡冰晶自然短劍及自然雙手斧。第 1 欄新增 314277～314295，第 2 欄新增 314287～314295。完整選項數依序為 198、108、2。
- 配方 133 新增次元自然短劍及自然雙手斧。配方 164 新增時間次元和邊界符文冠冕。配方 90103 新增天空與光輝冠冕。
- 邊界利爪斧及血腥斬斧以被侵蝕的雙手斧改造，成品為單手近戰，套用 38902。二次元科佩什彎刀以被侵蝕的短劍改造，成品套用 38904。
- 配方 10033 的第 2、3 欄新增 314804～314810，且依台服道具表重新啟用已開放技能的 33 種靈魂。兩欄同名效果相加，精煉 +12 時每欄 +8%。
