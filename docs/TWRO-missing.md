# 台服轉蛋待轉換素材

依 ro-assets-v1 的 data.grf 查核。物品小圖和說明大圖分別位於 `data/texture/유저인터페이스/item/` 與 `data/texture/유저인터페이스/collection/`。兩個目錄使用同名 BMP。

| 道具 ID | 物品 | 原檔名 |
|---|---|---|
| 420199 | 幽魅火球 | `Ghost_Fire_TW.bmp` |
| 410213 | 血腥之耳 | `Ear_OF_Bloody.bmp` |
| 410216 | 深淵之耳 | `Ear_OF_Abyss.bmp` |
| 490097 | 時光超越者手鐲 | `Ring_Of_Nature.bmp` |
| 450355 | 粗暴者龍影鎧甲 | `Twinhead_dragon_Mail_J.bmp` |
| 450356 | 深淵湖水咆嘯鎧甲 | `Abbys_L_H_Armor.bmp` |
| 450537 | 礦山洞穴礦石鎧甲 | `Chrome_Plate_Armor.bmp` |
| 460132 | 上古白金盾 | `Haurvatat.bmp` |
| 460077 | 吞神魔盾-闇嗜 | `Black_Mithril_Guard.bmp` |
| 460114 | 龜殼堅硬鋼盾 | `Hard_T_shell.bmp` |
| 460030 | 仿生鋁合金花盆 | `Fake_Alloy_Pot.bmp` |
| 480269 | 夜勝魔復仇斗篷 | `Day_of_the_Dead.bmp` |
| 480270 | 夜勝魔意念斗篷 | `N_Spirit_Cape_TW.bmp` |
| 480175 | 變幻莫測魔術斗篷 | `Changeable_Magic_Cape.bmp` |
| 480276 | 曼妙自然之力斗篷 | `Pisces_Manteau_J.bmp` |
| 480306 | 雙影鏡界斗篷 | `Dual_SW_Cape.bmp` |
| 480242 | 念動風神斗篷 | `MD_Set2_Hood.bmp` |
| 480480 | 夢羅克盜墓者披巾 | `집행자의망토.bmp` |
| 480149 | 鬥氣纏身 | `Phoenix_Muffler.bmp` |
| 480452 | 特利斯坦王國斗篷 | `Tristan_Cape.bmp` |
| 480154 | 魔鬼惡火斗篷 | `Devil_Flame_Manteau_TW.bmp` |
| 480153 | 豔陽沙礫斗篷 | `S_G_Manteau_TW.bmp` |
| 480088 | 烏爾蒂奧聖魔法斗篷 | `성스러운케이프.bmp` |
| 470291 | 占星師黎明戰靴 | `Daybreak_Stargazer.bmp` |
| 470290 | 波洛西礦山戰靴 | `Sniping_Shoes_J.bmp` |
| 470120 | 機械鋁合金改造靴 | `엑셀리온레그.bmp` |
| 470098 | 翡翠玉結晶戰靴 | `Scaraba_High_Heels.bmp` |
| 470187 | 猛獸領地戰靴 | `Leo_Shoes_J.bmp` |
| 470127 | 深紅魔術之靴 | `Shoes_Of_Judex.bmp` |
| 22222 | 審判決議長靴 | `징벌의슈즈.bmp` |
| 470095 | 滅世魔靴 | `Hollow_Shoes.bmp` |
| 32243 | 魔力星環 | `Star_Force_Ring_TW.bmp` |
| 19393 | 魔力之星 | `마력의별.bmp` |
| 490704 | 奇蹟屬性石 | `Miracle_Stone.bmp` |
| 490804 | 霸肋門德深層能量戒指 | `Bar_Abbys_E_Ring.bmp` |
| 490669 | 生物圈深淵戒指 | `Ring_Of_Storm.bmp` |
| 491101 | 奇蹟鬥氣石 | `Dimension_L_Stone.bmp` |
| 1001256 | 伊美樂心臟能量碎片 | `Ymir_Heart_P_TW.bmp` |

## 頭飾穿戴檔

每個資源名需要四個檔案，分別是 `data/sprite/악세사리/남/남_資源名.spr`、`.act` 和 `data/sprite/악세사리/여/여_資源名.spr`、`.act`。

| 物品 | 外觀編號 | 資源名 |
|---|---|---|
| 幽魅火球 | 2353 | `Ghost_Fire_TW` |
| 血腥之耳 | 2318 | `Ear_OF_Bloody` |
| 深淵之耳 | 2322 | `Ear_OF_Abyss` |

魔力星陣、魔力之星的台服 ClassNum 為 0，不要求穿戴檔。

## gd2.grf 讀取狀態

ro-assets-v1 的 gd2.grf（1,146,228,919 bytes，GRF 0x200）索引中有 138,846 筆記錄。清單的 76 份 BMP 和 12 份 SPR、ACT 全部命中。以 RAGX 74607e6158df5f6a388cdb14a1a4e03fdb5228b3 讀取時，88 筆皆遇到 zlib incorrect header check。gd1.grf 讀索引時也遇到此錯誤。原因尚未確定。

遊戲先保留暫代圖示。待取得相容的讀取方式，再驗證 BMP、SPR、ACT 內容與穿戴位置。不要把原始 GRF 或未解析的資料塊直接放進遊戲。

[本機掃描工具](../tools/RO-gacha-scan.html) 可用 Chrome 或 Edge 開啟。第二版分開計算可用檔、已保留的封裝資料與缺檔。匯出前請確認 ZIP 是否包含封裝資料，僅與有權使用這些素材的人分享。

## 分批匯入

以 RAGX 和 Pillow 的轉換環境執行 `python scripts/export-survivor-capsule.py --supplement decoded.zip client/assets/capsule`，可分批補入已解壓的原始素材。ZIP 使用掃描工具的檔名（如 `420199.bmp`、`420199_art.bmp`、`420199_m.spr`、`420199_m.act`）或從 data/ 開始的原始路徑。小圖與大圖可分開，每個性別的 SPR 和 ACT 須成對提供。站台會在男女外觀都齊全後登錄頭飾。

匯入前會核對檔案格式，忽略已登錄的項目。只有報告或 packed 資料夾的 ZIP 無法補圖。請保存原始補件 ZIP，重新從 data.grf 全量建置後需再次套用。以 `python scripts/test-capsule-supplement.py` 執行回歸測試。

## GRF Editor v1.9.1.8 相容性檢查

依 [EntryType](https://github.com/Tokeiburu/GRFEditor/blob/v1.9.1.8/GRF/Core/Enums/EntryType.cs) 和 [FileEntry](https://github.com/Tokeiburu/GRFEditor/blob/v1.9.1.8/GRF/Core/FileEntry.cs) 核對 gd2.grf 的 88 筆封裝資料。旗標全部為一般檔案 0x01，沒有 0x80 的 GravityEncryptedFile 旗標。依預設流程，88 筆開頭皆不符合 0x00 或 0x78。此項為原始碼條件比對，未執行 Windows GUI，未確認自訂外掛是否可讀。
