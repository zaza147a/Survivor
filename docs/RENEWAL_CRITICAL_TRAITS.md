# 台服暴擊與四轉特性核對

這份核對以專案留存的 Divine Pride twRO 技能說明、[台版傷害公式摘要](TAIWAN_RENEWAL_DAMAGE.md)、[ROCalculator 四轉服](https://landgris.github.io/ROCalculator/) 和 [Renewal 技能資料](https://github.com/rathena/rathena/blob/1c3305835acb7387463b9e1395c2b58082bc8a1b/db/re/skill_db.yml) 為依據。技能說明使用本次核對前已保存的台服版本，未向正式遊戲伺服器做實測。

## 計算順序

- ROCalculator 公開頁面 SHA-256 前 16 碼為 0fb0e06787d5de71，[skills.json](https://landgris.github.io/ROCalculator/data/skills.json) 為 737fb62c0e30e91c。以四轉服資料為準。
- 基礎 CRI = 1 + BaseLv / 100 + LUK × 0.3。拳刃將自身 CRI 加倍。依玩家指定，halfcri 先減半再扣對方 LUK × 0.2，機率下限 0%、上限 100%。CRI 80 對 LUK 100 時，全額為 60%，減半為 20%。這和 Renewal 程式先扣再減半的 30% 不同。
- 可暴擊的物理技能只取額外暴傷的一半。暴擊時保留完整終段倍率 1.4 + C.RATE / 100，和暴擊率減半分開計算。已結算的追擊不再重複套用。
- P.ATK = floor(POW / 3) + floor(CON / 5)，S.MATK = floor(SPL / 3) + floor(CON / 5)。每把五級武器再各加精煉值 × 2。C.RATE = floor(CRT / 3)，H.Plus = CRT。RES、MRES 分別以 STA、WIS 計算，每點加 1，每滿 3 點另加 5。每件二級防具另加精煉值 × 2。

## 來源差異

| 技能 | 採用依據 |
|---|---|
| [銳利射擊](https://www.divine-pride.net/database/skill/382) | 台服文字明列 +50 個百分點，取代 Renewal 暫定的 +30。 |
| [隱身攻擊](https://www.divine-pride.net/database/skill/530) | 台服列出技能固有機率，逐級為 30%、35%、40%、45%、50%。 |
| [死侍武器](https://www.divine-pride.net/database/skill/5201) | 台服和計算機都明列追加攻擊可暴擊，額外暴傷減半。 |
| [致命影爪](https://www.divine-pride.net/database/skill/5294) | 台服明列可暴擊和額外暴傷減半，機率減半另依計算機 halfcri。 |
| [末日審判](https://www.divine-pride.net/database/skill/5263) | 依玩家指定採用計算機的暴擊設定，可暴擊且暴擊率不減半。計算機只列 5 級，台服 10 級的技能倍率與段數沿用原資料。 |
| [精準攻擊](https://www.divine-pride.net/database/skill/2312) 與 [反擊](https://www.divine-pride.net/database/skill/61) | 命中必定暴擊，採用 Renewal 的精準攻擊特例與反擊預設設定。 |
| [神力撞擊](https://www.divine-pride.net/database/skill/5292) | 拳刃限定暴擊，依專案規則不強制先接技。 |
| [憤怒暴風](https://www.divine-pride.net/database/skill/5328) | 提供毀滅風暴暴擊條件及漸進狙擊 +20%。 |
| [深淵匕首](https://www.divine-pride.net/database/skill/5314) | 台服文字、計算機及固定版資料均無暴擊標記。 |

驗收使用 scripts/test-survivor-built-client.mjs 的 RENEWAL_CRIT_TRAITS_OK 與 TRAIT_COMBAT_OK，逐級比對 Wiki、遊戲說明，另測試目標抗暴、武器和增益條件、額外暴傷及精煉加成。
