# 德魯伊三階核對表

起始版本為 Survivor 475f28ac，整合驗收基準為主站 fc88f5fa。專案鎖定 rAthena db/re 1c330583，未收錄三階完整職業表。傷害倍率優先採韓服官方技能資料，未提供的素質係數與攻擊技能時間採 [ROCalc](https://www.rocalc.cc/#/) 2.1.5 的技能版本 10，技能 ID 與效果文字分開記錄。中文為暫譯，技能原文名和 ID 見 `scripts/survivor-druid.json`。

[裝備、影裝與附魔核對表](druid-gear.md) · [圖示與來源](druid-icons.md)

## 版本與成長

- ROCalc 主程式 main.SUN7JWXA.js，技能計算 chunk-X56NSZHB.js、TPQCW5LM。hp_sp_table 41ea3c14e3f46865e2eab885d9834388，skill-desc de1e5266c7d9d64981298db6ff45c321。
- 轉職和狀態對照 [Divine Pride](https://www.divine-pride.net/forum/index.php?/topic/10692-new-jobs-druid-karnos-alitea-update-07052026-rebalanced-alitea-skills/) 與 [MuhRO](https://wiki.muhro.eu/Alitea)。職等上限對照[擴充職業資料](https://forum.gamer.com.tw/C.php?bsn=4212&snA=440262)及既有擴充職業。進入條件、局外選型與 251 級以後的成長依單人版指定設定。

| 職階 | 切換或進階條件 | Base / Job 上限 | 裸 HP 資料 |
|---|---|---|---|
| 德魯伊 | 可直接切換 | 99 / 70 | 1～99 級，40～4,250 |
| Karnos | 德魯伊 99 / 70 | 200 / 70 | 99～200 級，4,300～25,812 |
| Alitea | Karnos 200 / 70 | 285 / 65 | 200～250 級，26,116～37,950。251～285 級推算 |

角色共用 Base Lv。高等角色切回尚未進階的職業時，該階的裸 HP 取該階上限列。Alitea 的 200～250 級共 51 筆原表均符合主站 Renewal 公式。251 級起採相同公式延伸，未沿用 ROCalc 的 250 級封頂顯示。285 級裸 HP 為 **47,496**，未含 VIT、裝備和狀態。

```text
HP(L) = 35 + floor(4496 × L / 100) + Σ floor(85 × i / 100 + 0.5)  (i = 2…L)
```

攻速依 [Druid](https://ro.arionword.com/wiki/classes/druid)、[Karnos](https://ro.arionword.com/wiki/classes/karnos)、[Alitea](https://ro.arionword.com/wiki/classes/alitea) 的基準值。空手及短劍 156、單手斧 151、雙手斧 148、單手鈍器 152，盾牌另扣 5。型態不另設基礎攻速。武器的單人版通用判定採既有職業許可交集，短劍需同時允許劍士與盜賊，兩種斧與單手鈍器需同時允許騎士與鐵匠。明列德魯伊的限制優先，等級、性別、職階限制照舊。

## 技能係數

下表是每 1 點對應素質加到每段基礎倍率的百分點。依指定採 ROCalc 實際運算值。各技能另依各自真理、型態和狀態判定，最後再進入主站傷害公式。

| 技能 | 素質 | 採用 ROCalc | MuhRO 文字 |
|---|---|---:|---:|
| Primal Claw | POW | 5 | 5 |
| Feral Claw | POW | 5 | 7 |
| Alpha Claw | POW | 5 | 10 |
| Savage Lunge | POW | 10 | 10 |
| Frenzy Fang | POW | 5 | 4 |
| Pinion Shot | CON | 5 | 5 |
| Quill Spear | CON | 5 | 5 |
| Tempest Flap | CON | 5 | 10 |
| Glacial Monolith | SPL | 5 | 10 |
| Glacial Shard | SPL | 5 | 12 |
| Glacial Stomp | SPL | 5 | 4 |
| Roaring Piercer | SPL | 5 | 5 |
| Ground Bloom | INT | 5 | 15 |

Quill Spear Lv.10、Base 285、CON 100 的每段倍率為 (2100 × 10 + 5 × 100) × 2.85 = 61,275%。蒼穹霸主啟用後為 79,657.5%。Frenzy Fang Lv.5、Base 285、POW 100，未累積時 7,125% × 2，三層時 9,262.5% × 7。以上尚未計入防禦、屬性、暴擊、裝備與取整。

## 單人版處理

- 狼、鷹與三種真理皆需學習，局外擇一或保持普通人形。重置前置後回到人形。持續增益入場套用，短時減傷和世界樹依各自時間與冷卻。世界樹用主站治療判定，HP 低於 70% 時觸發。單人版沒有 SP 與 AP。
- 風系充電上限 6 層，地系成長上限 12 層，新增層數刷新 10 秒。須滿層後再使用符合的技能才消耗。堅岩震踏累積成長但不引爆。大地綻放沿用大地萌芽等級，冰河新星由巨碑範圍內的冰河攻擊觸發。這兩招不另耗技能點。

## 逐級核對，2026-12-27

[逐級對照表](druid-levels.csv) 包含 76 招共 556 筆。每段倍率是加入素質、等級、屬性、暴擊和目標防禦前的百分比。冷卻欄不含裝備或共用動作的影響。空白代表無此欄位或來源未列，與 0 秒有別。對照程式使用 `scripts/survivor-druid-audit.json` 的數值快照。

- 46 招可獨立施放的攻擊共 400 筆。每級比對官方倍率、段數與 ROCalc 的變詠、固詠、共通延遲、獨立冷卻，另測型態、真理、狂亂及過充電。大地綻放 5 級和冰河新星 1 級為連動技能，另列 6 筆。其餘 150 筆為輔助、被動、型態與前置，不視為 0 傷害技能。
- [韓服 11 月 18 日調整](https://ro.gnjoy.com/news/notice/View.asp?BBSMode=10001&curpage=2&seq=8366) 及 [開發說明](https://ro.gnjoy.com/news/devnote/View.asp?category=1&seq=4202093) 更新了狼爪及短效防禦技能。三招狼爪各打兩段。原始之爪、野性之爪、狼王之爪、大地豐收、重力黑洞的基礎倍率與 ROCalc 不同。
- [狼王之爪](https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=12&skillid=10160) 的 Lv.4 強化欄與普通欄均寫 6,400%。依同頁技能規則及[官方說明修正](https://ro.gnjoy.com/news/notice/View.asp?BBSMode=10001&curpage=1&seq=8172) 採固定加 800 個百分點，強化每段 7,200%。原表數字另存於 guideLv4。
- 鋼鐵嚎叫和風之帷幕各持續 2 至 10 秒，冷卻 20 秒。自然守護各級冷卻 60 秒依 [D 站](https://www.divine-pride.net/database/skill/6573/twRO)。這三招不在 ROCalc 的主動攻擊列表。
- 初、中階狼與鷹的物理技能，韓服說明提到 Base Lv 及 STR 或 DEX，未提供係數。ROCalc 的 enragedColumn 只切換一般和狂怒欄，因此目前採該欄倍率，不自行補乘數。
- 突進沿用主站落點檢查，無法通行時取消。後退最多 3 或 5 格，颱風之翼依等級擊退 2、3 或 4 格。重力黑洞優先對範圍內最近的 6 至 10 名可見敵人判定，命中才會拉近並定身 1 秒。不移動木樁、首領和免疫目標。定身不封鎖攻擊。
- 冰柱落點每秒施放冰霧，共 7 次。Lv.5 起由 7×7 擴大至 9×9。冰霧按 [韓服資料](https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=12&skillid=10141) 每段 400 + 50 × 技能等級。冰之真理下 INT 係數依 ROCalc 的 Ice Pillar 雲霧欄取 3。

## 2026-12-27 補核的五項機制

倍率與段數仍依韓服。以下未在官方列出數字的部分，參照 [Sigma 的 Karnos 記錄](https://sigmathefallen.blogspot.com/2026/01/karnos.html)及 [Alitea 記錄](https://sigmathefallen.blogspot.com/2026/01/alitea.html)。兩篇攻略中的舊倍率和施放時間不覆蓋上述來源。

| 技能 | 單人版行為 | 依據與限制 |
|---|---|---|
| [冰柱](https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=12&skillid=10141) | 施法者站在冰霧內，冰圖騰、冰雲、冰柱與冰霜飛濺的技能增傷各 +15%。離開範圍或第 7 次冰霧結束後失效。 | 四招與 15% 依 Karnos 記錄。每次命中按當時位置計算，與裝備技能增傷相加，重疊不重複加成。 |
| [飛羽射擊](https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=12&skillid=10165) | 施放成功累積一層，10 秒內再施放刷新。第 5 層之後再施放清空並觸發 5 秒疾風加速。近、遠距離物理及全屬性魔法傷害各 +15%。 | 期間可重新累積。層數及增傷依韓服，兩個時限依 Alitea 記錄。單人只套用於自身。 |
| [風暴振翅](https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=12&skillid=10168) | 以敵人為中心，Lv.1～3 為 3×3，Lv.4～6 為 5×5，Lv.7～10 為 7×7。 | 範圍依 Alitea 記錄。蒼穹霸主下依韓服處理為 3 段且增傷 30%。 |
| [雷鳴充能](https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=12&skillid=10177) | Lv.1～5 分別增加 2～6 層，上限 6 層，維持 10 秒。施放前已滿層則以過充電攻擊 3 段並清空。 | 每次層數依 Alitea 記錄，與其他充電技能共用。 |
| [大地波動](https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=12&skillid=10180) | 自動選敵和實際施放時檢查落點。沿目標方向由近至遠處理 3×12 格的攻擊。 | 韓服只說落點周圍有不可通行格就不發動。本版用落點和相鄰八格判斷，未設定額外的波次延遲。官方未列可消除法術的名稱，消除效果未開放。 |

## 圖示、特效與待確認項目

- Alitea 暫沿用 Karnos 人形。四組人形及兩組變身取自提供的 MidgardSurvivors 素材。德魯伊人形有 24 組職業染色，Karnos 有 27 組，變身使用原色。
- 33 張原圖加上本次提供的 42 張 PNG，共 75 張。冰河新星暫用自製圖示，詳見[圖示來源及 D 站連結](druid-icons.md)。
- 使用提供檔案的 71 組特效圖集和動作資料，包含上下層、起手與命中。數量包含未開放的氣流同步和一招多層的情形。未具備對應圖集的攻擊以既有相近效果顯示，對照 drSharedFx 和 drEffect。暗底發光素材使用加色混合。其餘保留原圖透明度。
- 大地波動的地面魔法消除保留未開放標示。SP 與隊伍專用技能保留學習前置。

## 重跑

```sh
node scripts/test-survivor-druid.mjs <打包目錄>
node scripts/test-survivor-built-client.mjs <打包目錄>
node scripts/test-survivor-druid-browser.cjs <打包目錄> <選填的外觀核對圖路徑>
```

瀏覽器驗收使用本機的 Playwright 與 Chromium、測試站設定 testproject.supabase.co，僅開啟本機測試頁及記憶體角色。木樁測試為隔離招式，可直接配置指定技能，合法配點與職階門檻由第一個測試分開驗證。

## 開發版驗收範圍

- 另執行 `node scripts/test-survivor-druid-gear.mjs` 檢查專裝、影裝及附魔門檻。Wiki 驗收涵蓋 1280 與 390 px 版面。

- 2026-12-27 本機初驗建置 `build-32bb77e0ab3d859a`，整合主站 fc88f5fa 及專裝後建置 `build-e264011f7ee728d7`。遊戲及 Wiki 最新消息分日更新，未推送或發布。
- 整合版核對 Wiki 74 招共 550 個可學等級、兩個連動技能的母技能說明與 144 筆更新。選填打包目錄可在德魯伊測試一併檢查 Wiki。原有公告 143 筆內容不變。
- 建置後用實際技能登錄表與攻擊公式逐級核對 400 筆倍率和段數，以及 415 筆獨立冷卻。後者多計入鋼鐵嚎叫、風之帷幕、自然守護各 5 級，同時檢查攻擊與輔助計時通道。每筆另比對 Lv.95 勳章在極限連戰、世界首領 B 兩種模式的獨立冷卻及一般地圖對照組。勳章預覽以同一角色學會的三種攻擊比對，狼形對應狂野突襲、鷹形對應羽翎長矛、人形對應冰河巨碑。
- 使用可移動的波利分開確認 7 招突進、後撤、擊退與拉近。從 3 格外突進後保留 1 格，滿級後退 5 格、擊退 4 格，重力黑洞拉到 1 格並定身 1 秒。另以單元測試驗證牆、超出射程、免疫、木樁和目標上限。
- 另測 5 招。冰柱記錄進出冰霧時送入台版魔法公式的技能加成，並確認第 7 秒仍有加成、最後一跳後清除。飛羽射擊驗證第 5 層未生效，第 6 次後三項各增加 15 個百分點，5 秒後恢復。風暴振翅驗證方形角落及範圍外目標，雷鳴充能驗證滿層與消耗，大地波動分別測試相鄰阻擋及可通行落點。
- 瀏覽器逐張解碼 76 個圖示，將打包圖示與來源逐一比對位元組，逐組檢查 71 個圖集至少一幀可見，並檢查可見圖層的尺寸、角度及透明度。圖集共 2,258 筆貼圖引用，其中 1,157 筆邊角有深色不透明像素，全部為加色圖層。這是圖層及混合模式檢查，未人工檢閱所有畫面。

- 三階的門檻與點數池、保存配點、重置型態、技能樹介面操作、成長表與推算公式。
- 46 招主動攻擊逐一使用滿級隔離配置確認木樁實際扣血紀錄，另測 11 組型態、連動與普攻計時。與全職業舊技能的等級覆蓋統計分開。其餘等級由公式測試覆蓋，未逐級進場打木樁。
- 人形待機、行走、攻擊、詠唱、死亡和世界樹檢查了 736 筆影格索引。原色、染色 15 和染色 7 的待機像素摘要有別。抽查狼、鷹及人形的透明背景。核對圖使用瀏覽器讀取遊戲圖層排成對照，未逐格人工檢查所有染色。
- 主站測試腳本的實戰驗收通過。存檔升級測試使用兩份本機開發建置與模擬角色，未連線至正式站。
