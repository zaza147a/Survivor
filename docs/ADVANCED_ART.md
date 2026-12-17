# 進階職業外觀與技能特效

開發版從「技能試玩與職業外觀」選「進階外觀與特效」。展示場沿用遊戲的角色合成、STR 播放器與訓練場，不寫入玩家進度。可切換性別、職業、技能與動畫分段。被動技能只展示角色。展示分段可以獨立重播，不代表已實作整套技能的戰鬥判定與時序。

## 資料範圍

- 進階二轉五職和拳皇在角色選擇、城鎮、局內共用角色外觀選擇函式。職業進度、武器限制沿用原始職業代碼。外觀保留原有頭髮與裝備圖層，衣服只有 GRF 原始色盤。
- 開發分支的三轉五職、四轉五職和天帝可透過轉職天使取得新外觀與等級上限。保留前職技能，另開放三轉、四轉與天帝技能樹、單人戰鬥效果、四轉與天帝特性配點及 AP。展示場用於獨立檢查圖檔，戰鬥驗收另見 DEVELOPMENT_HANDOFF.md。新地圖仍擱置。
- 四轉與天帝的 86 筆中有 72 筆對到專屬 STR，10 筆是被動。獵鷹精熟、卸除影子、突擊滑行、天命落星使用共用或組合特效。其餘職階沒有專屬 STR 時，介面也會標記共用特效。
- 拳皇六招接入局內命中或施放流程。特效下載失敗時保留既有傷害流程。未使用空白或缺少貼圖的精簡版 STR。

## 離線轉換

來源為 Survivor 的 ro-assets-v1，八個 RAR 分卷逐一核對 Release 的 SHA-256，解出 data.grf。使用 joaopedrosgs/ragx 版本 74607e6158df5f6a388cdb14a1a4e03fdb5228b3。請勿將分卷或整個 GRF 放進網站。

1. 在暫存目錄放入 rAthena 1c3305835acb7387463b9e1395c2b58082bc8a1b 的 db/re/skill_db.yml 與 skill_tree.yml，以及 landgris.github.io/ROCalculator/data/skillnamemap.csv。後者 SHA-256 為 152c5514e4d71293c62b6d1c2b01eaa92d982ea8f9fc075a09d2bbfdce92307c。
2. 以 RAGX 的 export_sprite 轉出身體 SPR 與 ACT 到 test/인간족/몸통，保留索引圖。從 GRF 的 data/texture/effect 依 catalog.json 的 source 清單用 effects_cmd.export_one 轉到 test 下相同相對路徑。以 convert_texture 將技能 BMP 轉成 out 目錄下小寫代碼 PNG。
3. 在載有 RAGX、PyYAML、Pillow、numpy 的環境執行下列指令。產出應放在乾淨的新目錄，核對後才更新 client/assets/advanced。

```sh
python scripts/convert-survivor-advanced.py INPUT_DIR OUTPUT_DIR
python scripts/prepare-solo-site.py --output /tmp/survivor-review
node scripts/test-survivor-built-client.mjs /tmp/survivor-review
CHROMIUM_PATH=/usr/bin/chromium node scripts/test-survivor-art-browser.mjs /tmp/survivor-review
CHROMIUM_PATH=/usr/bin/chromium node scripts/test-survivor-rebirth-browser.mjs /tmp/survivor-review
```

瀏覽器測試載入 17 個職業、231 個技能選項、34 套身體和 463 段動畫。每段均經遊戲播放器推進至出現可見圖層。這項檢查無法判定每一幀的美術位置、武器對齊、幀序或戰鬥倍率是否符合原版。

## 基因學者路線

本次使用本機提供的 data.grf。沿用上述 RAGX 與資料版本，準備乾淨的 INPUT_DIR 和既有 client/assets/advanced 的暫存副本 OUTPUT_DIR，使用 UTF-8 環境執行。

```sh
python -X utf8 scripts/convert-survivor-advanced.py INPUT_DIR OUTPUT_DIR --genetic --grf /path/to/data.grf
```

新增創造者、基因學者及生命締造者各兩套身體，38 個圖示、20 招共 95 段 STR。展示場合計 20 個職業、269 個技能選項、40 套身體、558 段動畫。被動與僅作前置的技能在展示場可以檢視，是否可用於戰鬥以技能樹為準。

職業成長、技能前置與點數依 rAthena 1c3305835acb7387463b9e1395c2b58082bc8a1b 版本的 db/re、conf/battle/player.conf、src/map/pc.cpp 與 src/map/skills/merchant。手推車龍捲風依單人模式要求固定滿載。依 src/map/status.cpp 的 status_calc_cart_weight 取 8000 + 500 × 手推車改良等級，再按 carttornado.cpp 以基本 STR 和改良等級計算每段倍率。手推車加農砲仍依改良等級與 INT 計算。強酸火煙瓶投擲採用對怪物的武器傷害公式。未開放製作、裝備破壞、合成召喚等效果，沒有額外補償加成。
