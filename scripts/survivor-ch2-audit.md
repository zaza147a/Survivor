# CH2 高難地圖與卡片核對

2026-12-20。沿用 [rAthena db/re](https://github.com/rathena/rathena/tree/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re) 鎖定版本的戰鬥規則。此版未收錄的內容另據韓服資料補入。地圖與魔物原始可核實欄位保存在 survivor-ch2.json，台灣社群譯名參考[卡片整理](https://forum.gamer.com.tw/C.php?bsn=4212&snA=439783)。韓服卡片數值優先，例如羅基多基 P.ATK +7，火焰之爪精煉 +12 再加 10%。

## 單人模式

六張圖收錄於高難地圖的 99% 分頁。MVP 承受其餘傷害的 10%，最後才取整數，正傷害最低 1。無盡塔仍走原本的樓層規則。一般卡沿用 0.2%，MVP 卡沿用 0.15% 與各自第 500 次保底。

- [沃倫德平原](https://ragnaplace.com/en/ro/kr/map/mu_fild02) 勇吉洛克 × 90、弗魯索 × 90、羅基多基 × 75。
- [沃倫德森林](https://ragnaplace.com/en/ro/kr/map/mu_fild03) 火焰棉 × 85、羅基多基 × 70、烏羅克斯 × 1、納姆塞 × 85。
- [太初之火1樓](https://ragnaplace.com/en/ro/kr/map/mu_dun01) 嘟德爾之手 × 70、加拉克之手 × 70、咚匠之手 × 50、納姆伊 × 70。
- [太初之火2樓](https://ragnaplace.com/en/ro/kr/map/mu_dun02) 火焰之爪 × 75、火之靈魂 × 1、咚匠之手 × 55、莫爾邦 × 75、迅捷之手 × 75。
- [死去的樹根](https://ragnaplace.com/en/ro/kr/map/deadroot) 冰花波利 × 90、霜之莫爾邦 × 1、冰刺 × 90、寒風 × 90。
- [扭曲的拉格斯魯特](https://ragnaplace.com/en/ro/kr/map/rgs_dun1) 菲奧斯 × 1、波爾尼爾・赫雷 × 105、波爾尼爾・穆爾克 × 90、波爾尼爾・尼爾夫 × 105。另可選副本 MVP 金魚草幻象。

## 素材與暫用數值

採用玩家提供的 6 組渲染圖、通行圖與小地圖。場景以平面呈現，通行採白色與淺藍區域。23 組動作表以選取的影格編排待機、移動、攻擊、受傷、消失，共用方向及自訂播放時間，未還原原始 ACT。卡面用相同魔物與通用卡框，圖上標示暫用。

攻擊、射程、六圍和經驗依同種族、同首領分類的鄰近等級資料暫填。移速和攻速以 Divine Pride 每秒格數及次數換算。四隻野外 MVP 的血量、雙防和速度暫借。菲奧斯參照靈魂引渡者，其攻擊與射程本身參照 20618。金魚草幻象的種族未公開，暫參照同為暗屬性、中型的 20943。MVP 技能表未取得，沿用既有高等 MVP 的 20891 技能組。一般魔物暫用普攻。

|魔物|編號|暫借編號|速度來源|韓服卡片|
|---|---|---|---|---|
|勇吉洛克|[22674](https://ragnaplace.com/en/ro/kr/mob/22674)|21541|[DP](https://www.divine-pride.net/database/monster/22674)|[300761](https://ragnaplace.com/en/ro/kr/item/300761)|
|弗魯索|[22685](https://ragnaplace.com/en/ro/kr/mob/22685)|21968|[DP](https://www.divine-pride.net/database/monster/22685)|[300762](https://ragnaplace.com/en/ro/kr/item/300762)|
|烏羅克斯|[22686](https://ragnaplace.com/en/ro/kr/mob/22686)|21950|暫借|[300763](https://ragnaplace.com/en/ro/kr/item/300763)|
|羅基多基|[22687](https://ragnaplace.com/en/ro/kr/mob/22687)|21968|[DP](https://www.divine-pride.net/database/monster/22687)|[300764](https://ragnaplace.com/en/ro/kr/item/300764)|
|火焰棉|[22688](https://ragnaplace.com/en/ro/kr/mob/22688)|21540|[DP](https://www.divine-pride.net/database/monster/22688)|[300765](https://ragnaplace.com/en/ro/kr/item/300765)|
|納姆塞|[22689](https://ragnaplace.com/en/ro/kr/mob/22689)|21988|[DP](https://www.divine-pride.net/database/monster/22689)|[300766](https://ragnaplace.com/en/ro/kr/item/300766)|
|納姆伊|[22690](https://ragnaplace.com/en/ro/kr/mob/22690)|21538|[DP](https://www.divine-pride.net/database/monster/22690)|[300767](https://ragnaplace.com/en/ro/kr/item/300767)|
|嘟德爾之手|[22691](https://ragnaplace.com/en/ro/kr/mob/22691)|21538|[DP](https://www.divine-pride.net/database/monster/22691)|[300768](https://ragnaplace.com/en/ro/kr/item/300768)|
|加拉克之手|[22692](https://ragnaplace.com/en/ro/kr/mob/22692)|21538|[DP](https://www.divine-pride.net/database/monster/22692)|[300769](https://ragnaplace.com/en/ro/kr/item/300769)|
|咚匠之手|[22693](https://ragnaplace.com/en/ro/kr/mob/22693)|21538|[DP](https://www.divine-pride.net/database/monster/22693)|[300770](https://ragnaplace.com/en/ro/kr/item/300770)|
|迅捷之手|[22694](https://ragnaplace.com/en/ro/kr/mob/22694)|21538|[DP](https://www.divine-pride.net/database/monster/22694)|[300771](https://ragnaplace.com/en/ro/kr/item/300771)|
|莫爾邦|[22695](https://ragnaplace.com/en/ro/kr/mob/22695)|20920|[DP](https://www.divine-pride.net/database/monster/22695)|[300772](https://ragnaplace.com/en/ro/kr/item/300772)|
|火焰之爪|[22696](https://ragnaplace.com/en/ro/kr/mob/22696)|20920|[DP](https://www.divine-pride.net/database/monster/22696)|[300773](https://ragnaplace.com/en/ro/kr/item/300773)|
|火之靈魂|[22697](https://ragnaplace.com/en/ro/kr/mob/22697)|21980|暫借|[300774](https://ragnaplace.com/en/ro/kr/item/300774)|
|霜之莫爾邦|[22698](https://ragnaplace.com/en/ro/kr/mob/22698)|21980|暫借|[300775](https://ragnaplace.com/en/ro/kr/item/300775)|
|冰花波利|[22699](https://ragnaplace.com/en/ro/kr/mob/22699)|21540|[DP](https://www.divine-pride.net/database/monster/22699)|[300776](https://ragnaplace.com/en/ro/kr/item/300776)|
|寒風|[22700](https://ragnaplace.com/en/ro/kr/mob/22700)|21988|[DP](https://www.divine-pride.net/database/monster/22700)|[300777](https://ragnaplace.com/en/ro/kr/item/300777)|
|冰刺|[22701](https://ragnaplace.com/en/ro/kr/mob/22701)|21988|[DP](https://www.divine-pride.net/database/monster/22701)|[300778](https://ragnaplace.com/en/ro/kr/item/300778)|
|波爾尼爾・尼爾夫|[22702](https://ragnaplace.com/en/ro/kr/mob/22702)|20920|[DP](https://www.divine-pride.net/database/monster/22702)|[300779](https://ragnaplace.com/en/ro/kr/item/300779)|
|波爾尼爾・穆爾克|[22703](https://ragnaplace.com/en/ro/kr/mob/22703)|20920|[DP](https://www.divine-pride.net/database/monster/22703)|[300780](https://ragnaplace.com/en/ro/kr/item/300780)|
|波爾尼爾・赫雷|[22704](https://ragnaplace.com/en/ro/kr/mob/22704)|20617|[DP](https://www.divine-pride.net/database/monster/22704)|[300781](https://ragnaplace.com/en/ro/kr/item/300781)|
|菲奧斯|[22705](https://ragnaplace.com/en/ro/kr/mob/22705)|22404|暫借|[300782](https://ragnaplace.com/en/ro/kr/item/300782)|
|金魚草幻象|[22711](https://ragnaplace.com/en/ro/kr/mob/22711)|20943|[DP](https://www.divine-pride.net/database/monster/22711)|[300783](https://ragnaplace.com/en/ro/kr/item/300783)|

## 卡片驗收

效果集中於 survivor-capsule.mjs，通用卡片解析器略過 300761 至 300783。火之靈魂已支援近距離普攻 12% 觸發緋紅色箭 Lv.5。另有 4% 灼熱岩漿 Lv.5，尚缺核實的傷害公式。火焰之爪、菲奧斯、金魚草幻象的魔力上限調整因未開放該機制而停用。缺項登錄於 survivor-card-review.json。

test-survivor-renewal.mjs 核對出怪、來源欄位、通行、掉落、保底和減傷。test-survivor-capsule.mjs 檢查套卡、左右飾品、精煉與能力門檻。建置後以 test-survivor-built-client.mjs 驗證戰鬥，test-survivor-rebirth-browser.mjs 的 --offline 和 --map-levels 驗證首領切換、掉落預覽、地圖及離線結算。
