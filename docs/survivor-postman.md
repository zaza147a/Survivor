# 天津郵差發獎

## 安裝

僅在目標專案的 Supabase SQL Editor 由資料庫管理員執行。已裝過的基礎腳本請跳過。

1. 既有雲端帳號、存檔及 survivor_private 架構就緒後，確認已安裝 `scripts/survivor-mail.sql`。
2. 執行一次 `scripts/survivor-postman.sql`，保留舊信件及領取紀錄。
3. 在專案根目錄以 `node scripts/build-survivor-mail-catalog.mjs dist` 從建置目錄產生 `survivor-mail-catalog.sql`（位於 dist 的上一層），在 SQL Editor 執行這份清單。新裝備或卡片開放後可重新產生及更新清單。已寄出的附件不受影響。
4. 發布相同版本的遊戲。不要把管理員連線資訊放進前端。

## 寄送範例

先確認玩家已有雲端角色。每封信使用唯一發放編號，重跑同一編號會被拒絕。將範例帳號、角色、獎勵及編號換成實際內容。

```sql
select survivor_private.send_reward(
  'event-001-alice-01', 'alice', '角色名稱', '活動獎勵',
  '{"zeny":100000,"mvpCapsules":5,"materials":{"985":10,"1001253":3},"cards":{"4001":1},"gear":[1102]}'::jsonb
);
```

未發放的類別可省略。Zeny 與 MVP 轉蛋券填正整數。材料與卡片填代碼和數量。裝備以 ID 陣列指定，每個 ID 一件，重複可寄多件。一般裝備以 +0、空卡槽、鎖定並指定角色發送，影子裝以 +0 放入影子庫存。數量類獎勵沿用帳號共用背包。角色名稱須完全相符。

```sql
select kind,code,label from survivor_private.mail_catalog
where label like '%能源石%' order by kind,code;

select dispatch,character_name,subject,summary,sent_at,claimed_at
from public.survivor_mail where dispatch='event-001-alice-01';
```

`gear` 和 `shadow` 都用 gear 發放。卡片用 cards。其餘代碼都填在 materials。收件人進天津找郵差，點選信件核對附件後按「領取附件」。若網路中斷，請先比對並載入最新雲端存檔，再查領取狀態。不要以新編號重寄未確認的獎勵。

## 開發驗收

- 在啟用雲端設定的建置上執行 `node scripts/test-survivor-town-browser.mjs dist`，使用測試角色及模擬郵件，確認開信、領取、進度同步和重新進城。測試需 Playwright 與 Chromium。
- 安裝 @electric-sql/pglite 後，以 `node scripts/test-survivor-postman.cjs survivor-mail-catalog.sql` 在記憶體資料庫驗證權限、附件、重複領取與存檔版本。測試不使用正式憑證。
- 天津使用 DATA.GRF 中 amatsu 的 GND、GAT、RSW。擷取範圍為 GND 左下角 (40, 62) 起的 36 × 36 格，對應 GAT 72 × 72 格。模型平移 (+210, 0, −10)，採靜態姿勢，水面沿用原主城的 type 0 水紋。大街兩側的燈籠移至外緣，避免遮住商人。地圖資源沿用 prontera_plaza 載入鍵，未更動關卡地圖。站位在 `scripts/prepare-solo-site.py` 的 rows，單格 32。
