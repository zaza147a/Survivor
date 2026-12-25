# 契靈士與杜蘭族驗收依據

技能採專案 Renewal 公式。下表保留各招 kROM 資料連結，對應 `scripts/test-survivor-upper-damage.mjs` 的 `spiritBase`。黃龍陣採單人模式，不扣 AP 或渡靈符。

## 武器與附魔

台服 itemInfo 版本 `440c8d5`。黯淡冰晶法杖 550089 和魔杖 640034 開放給悟靈士系。黯淡冰晶狐尾草 550090 和被侵蝕的狐尾草 550174 依台服「召喚師（喵族）系列」文字判定，仍須達到裝備等級。

|雪花魔力編號|可用槽位|精煉效果|
|---|---|---|
|311247–311249、311260–311264|第 1 槽|基礎 +20%，每 +3 再加 10%，+9 和 +11 各再加 20%。貓薄荷隕石的 +9 效果改為冷卻減少 1.5 秒。|
|311316–311320、311331–311334、313820–313821|第 1、2 槽|基礎 +10%，每 +4 再加 5%，+9 再加 10%。|

沿用黯淡冰晶配方 47，每次消耗 1 枚吉芬魔法大賽硬幣。測試涵蓋精煉 +0 至 +20、第二槽限制及雙槽疊加。

- 庇佑狐尾杖 550006 在 +9 給貓薄荷隕石、小雞啄擊各 35% 增傷。波洛西庇佑狐尾杖 550091 在 +11 A 階給這兩招各 70%，虎高空亂打與玄鹿葉風各 60%。
- 邊界心靈狐尾杖 550178 搭配冠冕 400992，雙 A 階、合計精煉至少 +24、玄鹿葉風 Lv.7 且急速交流有效時，玄鹿靈力發揮冷卻減少 0.2 秒，有 40% 機率追加玄鹿葉風。測試固定隨機值在 0.4 兩側，檢查 15 次傷害和未觸發的對照組。

## 技能傷害

比對 kROM 說明與測試基準，27 招共 158 個等級的基本倍率一致。黃龍陣依提供的滿級數值及專案公式另測。以下為每級基本百分比，尚未加入特性、精通、狀態、段數或敵方減傷。

|技能|Lv.1 起依序列出倍率（%）|比對來源|
|---|---|---|
|死靈淨化|150、300、450、600、750|[D 站 kROM](https://www.divine-pride.net/database/skill/5425/kROM)|
|黃龍陣|2400、3950、5500、7050、8600|使用者提供滿級資料及專案公式|
|鐵虎亂舞|800、1050、1300、1550、1800、2050、2300|[D 站 kROM](https://www.divine-pride.net/database/skill/5506/kROM)|
|鐵虎空心爪|4100、6750、9400、12050、14700、17350、20000|[D 站 kROM](https://www.divine-pride.net/database/skill/5435/kROM)|
|虎高空亂打|380、580、780、980、1180、1380、1580|[D 站 kROM](https://www.divine-pride.net/database/skill/5437/kROM)|
|鐵虎咆哮|1650、2700、3750、4800、5850、6900、7950|[D 站 kROM](https://www.divine-pride.net/database/skill/5436/kROM)|
|玄鹿砲|3700、5950、8200、10450、12700、14950、17200|[D 站 kROM](https://www.divine-pride.net/database/skill/5446/kROM)|
|玄鹿靈力發揮|550、750、950、1150、1350、1550、1750|[D 站 kROM](https://www.divine-pride.net/database/skill/5507/kROM)|
|玄鹿葉風|1400、2150、2900、3650、4400、5150、5900|[D 站 kROM](https://www.divine-pride.net/database/skill/5445/kROM)|
|四方五行陣|2500、4500、6500、8500、10500|[D 站 kROM](https://www.divine-pride.net/database/skill/5431/kROM)|
|玄武符|3750、5350、6950、8550、10150|[D 站 kROM](https://www.divine-pride.net/database/skill/5429/kROM)|
|青龍符|3900、6550、9200、11850、14500|[D 站 kROM](https://www.divine-pride.net/database/skill/5426/kROM)|
|四方神符|300、550、800、1050、1300|[D 站 kROM](https://www.divine-pride.net/database/skill/5430/kROM)|
|朱雀符|3800、5950、8100、10250、12400|[D 站 kROM](https://www.divine-pride.net/database/skill/5428/kROM)|
|竊魂平安符|1750、3000、4250、5500、6750|[D 站 kROM](https://www.divine-pride.net/database/skill/5424/kROM)|
|白虎符|1800、3000、4200、5400、6600|[D 站 kROM](https://www.divine-pride.net/database/skill/5427/kROM)|
|邪靈爆炸|500、600、700、800、900、1000、1100、1200、1300、1400|[D 站 kROM](https://www.divine-pride.net/database/skill/2600/kROM)|
|艾斯哈|5、10、15、20、25|[D 站 kROM](https://www.divine-pride.net/database/skill/2603/kROM)|
|艾斯帕|750、1000、1250、1500、1750、2000、2250、2500、2750、3000|[D 站 kROM](https://www.divine-pride.net/database/skill/2602/kROM)|
|艾斯核|1700、1900、2100、2300、2500、2700、2900、3100、3300、3500|[D 站 kROM](https://www.divine-pride.net/database/skill/2604/kROM)|
|狠咬|200|[D 站 kROM](https://www.divine-pride.net/database/skill/5019/kROM)|
|貓薄荷隕石|300、400、500、600、700|[D 站 kROM](https://www.divine-pride.net/database/skill/5028/kROM)|
|瘋兔胡蘿蔔重擊|300、400、500、600、700|[D 站 kROM](https://www.divine-pride.net/database/skill/5036/kROM)|
|小雞啄擊|300、400、500、600、700|[D 站 kROM](https://www.divine-pride.net/database/skill/5033/kROM)|
|白鼠創傷|100、200、300、400、500|[D 站 kROM](https://www.divine-pride.net/database/skill/5032/kROM)|
|抓傷|100、150、200|[D 站 kROM](https://www.divine-pride.net/database/skill/5021/kROM)|
|獼猴桃梗槍|700、700、700、700、700|[D 站 kROM](https://www.divine-pride.net/database/skill/5026/kROM)|
|野豬之魂|400、550、700、850、1000|[D 站 kROM](https://www.divine-pride.net/database/skill/5046/kROM)|

### 只保留學習前置

- 新基本技能　僅作學習前置。基本操作已直接開放。
- 躲藏　僅作學習前置。躲藏與敵方偵測尚未開放。
- 跳躍　僅作學習前置。指定落點跳躍尚未開放。
- 喵喵威武　僅作學習前置。恐懼與冰凍的持續時間及成功率待核對，尚未開放。
- 靈魂分裂　僅作學習前置。限 PvP 或攻城戰。
- 靈魂循環　僅作學習前置。將靈魂轉為 SP，單人模式無 SP。
- 靈魂引爆　僅作學習前置。限 PvP 或攻城戰。
- 凱渥特　僅作學習前置。回復 SP，單人模式無 SP。
- 神龜劇烈震盪　僅作學習前置。僅回復其他隊員的 AP，單人模式無有效目標。
