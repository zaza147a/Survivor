# Survivor 單人寵物（2026-12-23）

開發基準為 feature/kro-285 的 ccc4431b。實際名冊與各階段的數值在 scripts/survivor-pets.json。每一列的 source 是查核入口，活動公告只能佐證該寵物曾發放。各階段依序為陌生、普通、有點親密、非常親密，fx 是該段的完整能力。pending 只顯示文字，不參與計算。角色裝備與寵物共用本分支 Renewal 計算流程。

- [一般寵物](https://ro.gnjoy.com.tw/Notice/Guide_View?id=216625)、[進化](https://ro.gnjoy.com.tw/Notice/Guide_View?id=216626)、[MVP](https://ro.gnjoy.com.tw/Notice/Guide_View?id=216627) 和交接包 pet-v2.xlsx 交叉比對。未收錄於指南的項目另參考[仙境全書](https://ro.ntome.com/pet)及各列活動來源。
- 蛋黃波利有點親密採 HIT +7、ATK +5。皮里恩非常親密採固定 HIT +18，保留 15% 必中。蜂兵非常親密採變動詠唱 -2% 與風屬性魔法傷害 +2%。七彩地龍和赤焰小惡魔的商城及進化版本分列。白素貞只計一次。
- 87 筆既有素材，45 筆使用本機台服 data.grf（2026-09-11 檔案時間）的 44 組待機和行走圖集。twpet_ 之後是原檔名，newyear_doll 對應 새해인형。七彩地龍兩版共用 petit_。小惡魔 deviruchi、小妖精 gremlin 和小巴風特 baphomet_ 已驗證。讀取器採專案 RAGX 74607e6158df5f6a388cdb14a1a4e03fdb5228b3。小鴨玩偶外觀待確認，小樹椿、咖波、好想兔、粉紅兔兔及 P 助無可讀配對，六筆均未加入。
- 單人模式所有前段及後段進化只扣強烈靈魂精髓，保留前置。普通進化 5、由進化寵再進化 10、MVP 20。皮里恩免前置兌換。精髓每次中獎給 1 個，一般抽與集齊一階後均為 10%，第 100 抽保底只發自選蛋。由 250 到 910 需出戰共 3,300 秒，每次結算只計完整的 5 秒。
- 新取得紀錄與蛋和精髓寫在帳號錢包 capsuleState.pet，既有寵物親密度優先。寵物目標與未中次數獨立記於 capsuleState.pet.target、capsuleState.pet.misses，缺欄位從零開始。裝備池保底仍為 150 抽。保留舊收藏資料，舊寵物裝飾不加乘能力。
- 82 種一階蛋排除已持有和待孵化的種類。一般抽自選蛋 1%、強烈靈魂精髓 10%、副獎 89%。換寵保留次數，連抽提前取得自選蛋即停止並歸零，只扣實抽數。集滿後只抽精髓和副獎，副獎提高至 90%，不再累計保底。
- 舊版 28 個 ID 中 26 個沿用同一 ID，墨蛇君與 Ms008 僅在已持有時顯示，保留原有親密度與出戰功能，不提供新能力或新取得途徑。測試以瀏覽器獨立存檔驗證舊版收藏、裝飾旗標、出戰、抽取、孵化、進化與重載。

## 出戰能力核對

台服文字對照 [TW iteminfo_new.lua](https://github.com/z2911902/ROItemSearchApp/blob/440c8d5e5f2a28dde425e4b330d8629d49c204a5/data/iteminfo_new.lua) 與 [Renewal pet_db.yml](https://github.com/rathena/rathena/blob/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re/pet_db.yml)。親密度與效果優先採台服文字，機率參照鎖定版。樹精非常親密 INT +3，銀月魔女自有點親密 MHP +3%，受物理傷害時 1% 施展治癒術 Lv.1／2。傀儡娃娃受擊 10% 恢復 100 HP，無屬性耐性依台服 +20%，持續 3 秒，非常親密 5 秒。

惡魔女僕物理命中 3% 吸收 5% 傷害。月夜貓依台服文字採物理命中，普通起 2%／3%／3%，狂暴月夜貓只計近距離物理命中，有點親密起 2%。持續回復 5 秒，重複觸發刷新。赤焰小惡魔II 近距離物理命中 5% 火箭術 Lv.3。白幽靈手動隱匿 Lv.1。

依單人模式指定，藍月魔女受物理傷害 5% 施展霸邪之陣，最低 Lv.2，取更高的習得等級。黑暗之王非常親密移速 +25%。有明確數值的活動能力保留親密度門檻，全年生效。聖誕節白兔與蜜糖土波利加成限擊殺的 Base 和 Job 經驗。略過 SP 與指定魔物加成。

驗收使用 node --test scripts/test-survivor-pets.mjs。完成主站建置後，用 node scripts/test-survivor-pets-browser.mjs <建置目錄> 檢查兩種畫面尺寸、所有外觀載入、孵化出戰、親密度、進化和重載，另跑 scripts/test-survivor-town-browser.mjs 與 scripts/test-survivor-built-client.mjs。
