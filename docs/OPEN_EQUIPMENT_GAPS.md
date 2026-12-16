# 開放遠征裝備缺口

本機完整驗收從 109 種敵人盤點 134 件裝備，108 件有掉落且有圖示。下表列出剩下的 26 件。沿用交接的兩件暫緩決定，其餘 24 件仍需確認圖示授權、裝備限制及效果。這份清單不會開啟掉落。

一般建置從 109 種敵人盤點 134 件裝備，108 件同時具備掉落和圖示。下表列出一般建置尚未開放的 26 件。

## RAGX 隔離驗收

- 24 件已由原始 BMP 轉換，含圖示及詳細圖各 24 張。測試版新增 17 件，合計 125/134 件可掉落且具圖示。一般建置未使用這批圖檔。
- 已轉圖、未註冊的 7 件為 1422、1484、13035、16000（職階限制）、1690、1694（召喚師系）和 5053（同時佔用頭上與頭下）。5125、21001 依原決議暫緩，未納入本批。
- [舊專案原始檔](https://github.com/zaza147a/ro-survivors/tree/abd6b7a30ad6ced044c2ee0b5048b264acb31cd7/asset-library/raw)使用三卷 texture.part1.rar 至 texture.part3.rar。22 件資源鍵及 BMP 雜湊由 asset-library/native-item-icon-report.json 複核。1552、1967 依交接記錄中的 itemInfo 資源鍵定位。來源索引及 SHA-256 見 scripts/survivor-ragx-items.json。未沿用舊轉換器或生成圖。
- 使用 Python 3.12、NumPy、Pillow、libarchive 的 RAR5 讀取功能，及 [RAGX 固定版本](https://github.com/joaopedrosgs/ragx/tree/74607e6158df5f6a388cdb14a1a4e03fdb5228b3)。下列指令以 raw 為分卷目錄，ragx 為該版本的 Git 工作目錄。輸出目錄須尚未建立。

```sh
python3 scripts/extract-ragx-item-sources.py raw /tmp/source-bmps
python3 scripts/export-ragx-items.py /tmp/source-bmps ragx /tmp/converted
python3 scripts/run-survivor-acceptance.py --ragx-items /tmp/converted --report /tmp/equipment-test.json
python3 scripts/prepare-solo-site.py --ragx-items /tmp/converted --output /tmp/equipment-site
```

測試版只驗證來源、轉換、掉落、圖檔、登記數值和部分職業限制。特殊戰鬥效果仍需分項驗收。公開再散布權待確認，原始分卷和轉換圖不寫入儲存庫。

## 一般建置尚未開放的裝備

道具名稱取自 `scripts/survivor-twro-item-names.json`。職業條件取自 `scripts/survivor-renewal-drop-items.json` 的 Jobs 與 Classes，保留原始職業代碼方便核查。名稱連至 Divine Pride，核對時請選 twRO。列出連結不代表已逐件驗證。

| 編號 | 台服名稱 | 怪物代碼 | 待核對事項 |
|---|---|---|---|
| 1363 | [血斧](https://www.divine-pride.net/database/item/1363) | orc_lord | 核對原始腳本 |
| 1422 | [狩獵長矛](https://www.divine-pride.net/database/item/1422) | kraken | 職階限制 Upper、All_Third、Fourth，核對原始腳本 |
| 1484 | [樞機長槍](https://www.divine-pride.net/database/item/1484) | kraken | 職階限制 Upper、All_Third、Fourth，核對原始腳本 |
| 1523 | [闇盲之錘](https://www.divine-pride.net/database/item/1523) | king_dramoh | 核對原始腳本 |
| 1552 | [智慧石碑](https://www.divine-pride.net/database/item/1552) | amon_ra | 核對穿戴與基本數值 |
| 1690 | [神秘狐尾草手杖](https://www.divine-pride.net/database/item/1690) | goblin_5 | 限召喚師系，目前無對應職業，核對原始腳本 |
| 1694 | [狐尾草模型](https://www.divine-pride.net/database/item/1694) | goblin_5 | 限召喚師系，目前無對應職業，核對原始腳本 |
| 1916 | [大地的吉他](https://www.divine-pride.net/database/item/1916) | rocker | 核對原始腳本 |
| 1917 | [涼風的吉他](https://www.divine-pride.net/database/item/1917) | vocal | 核對原始腳本 |
| 1967 | [大地鞭子](https://www.divine-pride.net/database/item/1967) | mandragora | 核對原始腳本 |
| 2106 | [鋼盾](https://www.divine-pride.net/database/item/2106) | cornutus、goblin_leader | 核對穿戴與基本數值 |
| 2146 | [銀盾](https://www.divine-pride.net/database/item/2146) | goblin_2、goblin_4 | 核對穿戴與基本數值 |
| 2279 | [火線頭飾](https://www.divine-pride.net/database/item/2279) | horong | 核對穿戴與基本數值 |
| 2313 | [鐵製鎧甲](https://www.divine-pride.net/database/item/2313) | vadon | 核對穿戴與基本數值 |
| 2326 | [聖職之衣](https://www.divine-pride.net/database/item/2326) | obeaune | 核對原始腳本 |
| 2347 | [水鱗鎧甲](https://www.divine-pride.net/database/item/2347) | kraken | 核對原始腳本 |
| 5007 | [領導者頭箍](https://www.divine-pride.net/database/item/5007) | orc_lord | 核對原始腳本 |
| 5011 | [天線頭飾](https://www.divine-pride.net/database/item/5011) | deviace | 核對穿戴與基本數值 |
| 5014 | [劍士頭盔](https://www.divine-pride.net/database/item/5014) | obeaune | 核對穿戴與基本數值 |
| 5053 | [人面獅身帽](https://www.divine-pride.net/database/item/5053) | amon_ra | 核對原始腳本 |
| 5125 | [天使之吻](https://www.divine-pride.net/database/item/5125) | toad | 暫緩，初心者系尚未開放 |
| 13035 | [沙漠風暴](https://www.divine-pride.net/database/item/13035) | skeleton_general | 職階限制 Upper、All_Third、Fourth |
| 15012 | [皎潔長袍](https://www.divine-pride.net/database/item/15012) | sohee | 核對原始腳本 |
| 16000 | [智慧之錘](https://www.divine-pride.net/database/item/16000) | orc_lord | 職階限制 Upper、All_Third、Fourth，核對原始腳本 |
| 21001 | [戰神十字巨劍](https://www.divine-pride.net/database/item/21001) | skeleton_general | 暫緩，對玩家與魔鏡效果不適用目前模式 |
| 28705 | [緋紅色大駒短劍](https://www.divine-pride.net/database/item/28705) | skeleton_general | 核對原始腳本 |
