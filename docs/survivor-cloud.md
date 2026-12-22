# Survivor 帳號與雲端存檔

## 主站切換至邀請制

部署只使用 `wrangler.json` 的 Worker。每一個靜態檔請求都先通過 Worker，`dist` 不得另外交給 Pages、公開儲存桶或其他靜態主機。公開登入頁位於 `gate/login.html`，沒有遊戲程式。登入成功後 Worker 使用 Supabase 驗證目前的 session，並發出僅限該網域的 HttpOnly Cookie。每次存取檔案都會查核 Durable Object，憑證最長 5 分鐘，遊戲每 2 分鐘重新驗證。遊戲登出會刪除這份授權並撤銷 Supabase 的當次登入。從外部撤銷 Supabase 登入後，既有檔案授權最多仍可能有效 5 分鐘。登入後曾下載的內容無法遠端收回。

### 正式切換順序

1. 備份既有 Supabase 專案並先讓玩家同步或轉移訪客進度。保留 `auth.users`、`survivor_saves` 和原有遊戲資料。換網址時瀏覽器不會自動搬移本機存檔或登入狀態。先在測試專案驗證流程。
2. 保留既有 `scripts/survivor-login.sql` 帳號格式檢查與密碼登入，在 Supabase Auth 關閉 Allow new users to sign up、匿名登入和其他登入提供者。只保留 Email 密碼登入，最低 8 字元。確認 Site URL 是新站。遊戲帳號使用 `@players.survivor.invalid` 內部識別碼。
3. 在 SQL Editor 執行一次 `scripts/survivor-gate.sql`。它以目前 zaza147a 的 UUID 綁定唯一管理員，帳號不存在時整筆回滾。之後新增 Auth 使用者必須帶有效邀請證明，包含後台手動新增。申請時 Worker 轉交 Supabase Edge Function，函式確認邀請碼後才可使用 Admin API，驗證碼只在建立時回傳一次，核銷時以資料庫時間及條件更新處理併發。確認 Data API 僅公開必要的 schema，勿公開 survivor_private。
4. Cloudflare 帳戶需支援 Workers Static Assets 和 SQLite Durable Objects。部署 `gate/register.ts` 為 Supabase Edge Function `survivor-register`，由函式自行驗證一次性邀請碼，關閉該函式的 verify_jwt。函式只在後端使用 Supabase 內建的服務金鑰取得註冊票證。Worker、GitHub 和瀏覽器均不需要 Supabase 管理權杖。執行 `node scripts/pack-worker-assets.mjs dist` 後再由 Wrangler 上傳。維持同一 Worker 名稱和正式網址，避免多個可存取的部署。
5. GitHub Actions Secrets 設置專用的 `CLOUDFLARE_ACCOUNT_ID` 和具部署權限的 `CLOUDFLARE_API_TOKEN`。原有流程在 Survivor 分支執行測試及建置，改由 Wrangler 發布。公開的 Supabase URL 和 publishable key 必須與 `wrangler.json` 一致。不要發布沒有雲端設定的單機建置。
6. 在正式切換前驗證既有帳號、角色與備份、管理員產碼及作廢、兩名玩家同碼同時申請只有一人成功、5 分鐘後無法使用、一般人無法調用管理 RPC。確認直接 POST 至 Supabase signup 遭拒。未登入或登出後，直接讀取 `/index.html`、主程式、素材和 Wiki 都必須回傳 401。登入後按「雲端存檔」可管理邀請碼。
7. 驗收後停用原 GitHub Pages 及其他公開副本，清理舊網域 DNS，將 GitHub 儲存庫設為私人並檢查既有公開分支、封存檔及預覽部署。舊站與公開原始碼仍可供人下載時，新站的保護無法涵蓋那些副本。

本機驗收使用 `node --test scripts/test-survivor-gate.mjs scripts/test-survivor-cloud.mjs`。安裝 `@electric-sql/pglite@0.3.14` 後，以 `node --test scripts/test-survivor-invites.cjs` 驗證資料庫權限及核銷。設定 `SURVIVOR_SUPABASE_URL` 和 `SURVIVOR_SUPABASE_PUBLISHABLE_KEY` 後，依序執行 `python scripts/prepare-solo-site.py --output dist`、`node scripts/test-survivor-built-client.mjs dist` 和 `node scripts/test-survivor-startup-browser.mjs dist`。瀏覽器測試需要 Playwright，使用模擬帳號與伺服器。

## 玩家操作與限制

帳號限 4～24 碼英數字或底線，英文不分大小寫。註冊後直接登入。密碼至少 8 個字元，最多 72 位元組。帳號無法更名，也沒有信箱重設密碼功能，請使用密碼管理工具保存登入資料。

從登入頁登入後自動比對進度，首次綁定有差異的存檔或兩邊都修改過才需選擇。每個帳號保存一份完整存檔，涵蓋所有角色、共用物品、設定與續戰資料。兩邊資料不會合併。雲端只保留最新版本，沒有歷史版本回復功能。

進度一致或完成同步後，角色、共用背包或設定變更會立即排入備份。每分鐘、一般戰鬥結算、進入主城、網路恢復、切換到背景及登出前也會檢查。資料沒變化時不會重新上傳或更新最後備份時間。登出前若備份失敗，可取消登出，或確認保留本機進度後登出。

瀏覽器關閉時請求可能中斷，換裝置前請回城確認雲端存檔的同步狀態和最後備份時間。若遇到其他裝置更新，請重新比對兩端進度，確認要保留的版本後再覆寫。若本機已沒有角色，系統會保留雲端進度。

登入憑證保存在瀏覽器的 localStorage，不儲存密碼。有效的舊分頁登入會在更新時移轉。分頁共用登入與續期，登出會清除憑證。登出後本機角色仍存在，共用裝置請使用各自的瀏覽器設定檔。存檔來自玩家裝置，資料庫只驗證擁有者、版本和基本格式，無法保證道具或數值未被玩家修改。

## 共用主城

新專案完成上述存檔與帳號設定後，依序執行 [房間權限](../scripts/survivor-party.sql) 、[私人邀請](../scripts/survivor-plaza.sql) 及 [雙方交易](../scripts/survivor-exchange.sql)。本次使用的東京專案已套用，不必重複執行。交易測試可在已安裝 `@electric-sql/pglite` 的環境從專案根目錄執行 `node scripts/test-survivor-trade.cjs`，使用記憶體內的測試資料庫。

登入進城後自動加入共用主城。目前只開放交易和單人副本。客戶端停用組隊，伺服器只轉送交易邀請、報價和確認通知。

同城玩家可直接從名單選擇交易對象，不需靠近。每人可放入一件未穿戴、未鎖定、未綁定的現有裝備與 Zeny，可單向贈送。雙方先按「確認內容」，再各按「交易確認」。修改報價後雙方需重新鎖定。兩分鐘內未成交會取消。伺服器檢查兩邊的存檔版本、物品、餘額及兩階段確認，再以同一筆資料庫交易更新兩份存檔。成交後會重載遊戲，回城後可重新交易。若網路異常導致成交狀態不明，請先比對並讀取雲端進度。

這個模式適合彼此信任的小團體。主城同步在線名單、外觀與狀態，廣場由各自裝置安排展示位置，不傳送移動座標。閒置時每五分鐘更新一次，正常進出城及交易狀態變更會立即通知。意外斷線的角色可能停留約五分半鐘。邀請及交易報價透過個人收件匣傳遞。手動還原或竄改瀏覽器資料仍可能複製裝備，請勿用於公開競技或有現金價值的交易。
