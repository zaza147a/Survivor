# Survivor 單人寵物（2026-12-23）

開發基準為 feature/kro-285 的 ccc4431b。實際名冊與各階段的數值在 scripts/survivor-pets.json。每一列的 source 是查核入口，活動公告只能佐證該寵物曾發放。各階段依序為陌生、普通、有點親密、非常親密，fx 是該段的完整能力。pending 只顯示文字，不參與計算。角色裝備與寵物共用本分支 Renewal 計算流程。

- [一般寵物](https://ro.gnjoy.com.tw/Notice/Guide_View?id=216625)、[進化](https://ro.gnjoy.com.tw/Notice/Guide_View?id=216626)、[MVP](https://ro.gnjoy.com.tw/Notice/Guide_View?id=216627) 和交接包 pet-v2.xlsx 交叉比對。未收錄於指南的項目另參考[仙境全書](https://ro.ntome.com/pet)及各列活動來源。
- 蛋黃波利有點親密採 HIT +7、ATK +5。皮里恩最高階 HIT 單位、蜂兵第二段門檻待核。七彩地龍和赤焰小惡魔的商城及進化版本分列。白素貞只計一次。
- 87 筆既有素材，45 筆使用本機台服 data.grf（2026-09-11 檔案時間）的 44 組待機和行走圖集。twpet_ 之後是原檔名，newyear_doll 對應 새해인형。七彩地龍兩版共用 petit_。小惡魔 deviruchi、小妖精 gremlin 和小巴風特 baphomet_ 已驗證。讀取器採專案 RAGX 74607e6158df5f6a388cdb14a1a4e03fdb5228b3。小鴨玩偶外觀待確認，小樹椿、咖波、好想兔、粉紅兔兔及 P 助無可讀配對，六筆均未加入。
- 單人模式所有前段及後段進化只扣強烈靈魂精髓，保留前置。普通進化 5、由進化寵再進化 10、MVP 20。皮里恩免前置兌換。精髓每次中獎給 1 個，集齊前平均每 100 抽得 10 個，足夠一般進化兩次。由 250 到 910 需出戰共 3,300 秒，每次結算只計完整的 5 秒。
- 新取得紀錄與蛋和精髓寫在帳號錢包 capsuleState.pet，既有寵物親密度優先。寵物抽取不調整自選池保底。保留舊收藏資料，舊寵物裝飾不加乘能力。

驗收使用 node --test scripts/test-survivor-pets.mjs。完成主站建置後，用 node scripts/test-survivor-pets-browser.mjs <建置目錄> 檢查兩種畫面尺寸、所有外觀載入、孵化出戰、親密度、進化和重載，另跑 scripts/test-survivor-town-browser.mjs 與 scripts/test-survivor-built-client.mjs。
