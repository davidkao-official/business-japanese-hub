# Paddle Billing（30 日／90 日單次通行證）申請、過審與上線Runbook

> 適用分支：`feat/paddle-pass-checkout`（不影響既有 `main`、ECPay 程式與 `#313`/`#314` 驗收窗口）

---

## 1. Paddle 個人賣家申請與 Domain Review 逐格填寫指南

前往 [Paddle Billing 註冊頁](https://login.paddle.com/signup) 並依以下方式填寫：

1. **Entity Type（賣家身分）**：選 **Individual / Sole Trader（個人／獨資）**
   - 不需要台灣公司或日本法人登記文件（免 Business Verification）。
   - 準備個人護照／身分證＋近 3 個月英文地址證明（銀行帳單或信用卡帳單）通過 Sumsub KYC。
2. **Website URL（送審網域）**：`https://business-japanese-hub.pages.dev`（或你綁定的正式網域）
3. **Business / Product Description（產品說明——過審關鍵！）**：
   - ⚠️ **不要**寫成「賣電子書（ebooks）」或「線上顧問／一對一家教」。
   - ✅ 建議直接填寫：
     > *"Business Japanese Hub is an interactive consumer web application (SaaS) for post-JLPT N1 professionals preparing for Japanese corporate recruiting (SPI web-test practice with step-by-step analytics, interactive Japanese business reading with clickable glosses, personal wrong-answer review history, and an interactive workplace decision simulator). Customers purchase fixed-duration 30-day or 90-day non-renewing Plus Passes for full web-app access."*
4. **Paddle Catalog 設定（先在 Sandbox 建，過審後在 Live 建一次）**：
   - Product：`Business Japanese Hub Plus Pass`（Tax category：`Software as a Service (SaaS)`）
   - Price 1（30 天單次通行證）：One-time charge，**$9.99 USD**（開啟 Paddle 自動多幣別換算含 JPY / TWD）→ 記下 `pri_...` 作為 `PADDLE_PRICE_ID_30D`
   - Price 2（90 天單次通行證）：One-time charge，**$24.99 USD** → 記下 `pri_...` 作為 `PADDLE_PRICE_ID_90D`
5. **Webhook Notification 設定**：
   - URL：`https://<你的-SUPABASE-PROJECT-REF>.supabase.co/functions/v1/paddle-webhook`
   - 勾選事件：`transaction.completed`、`adjustment.created`
   - 記下 Signing Secret（`pdl_ntfset_...`）作為 `PADDLE_WEBHOOK_SECRET`
6. **Payout（出金設定）**：
   - 個人銀行電匯（台灣或日本個人帳戶）或 Payoneer。
   - 建議將 Payout Threshold 調至 **$500 USD 以上**，減少跨幣別 SWIFT 電匯費（約 $15 / 次）佔比。

---

## 2. 送審 Paddle 前「必改的 3 個網站項目」（避免 Domain Review 退件）

Paddle 審核員會實際打開網站檢查 `/legal/terms`、`/legal/privacy`、`/legal/refunds` 與 `/plus`：

1. **填上真實客服 Email 與賣家顯示名稱**（修改 `src/legal-content/model.ts`）：
   - 目前 `SELLER_DISCLOSURE.pending = true` 會顯示 `Support email pending confirmation`，**Paddle 必退件**。
   - 填入真實可用的客服信箱（例如 `support@<你的網域>` 或專責聯絡信箱）與營運名稱，並移除各頁底部的 `legal-review-pending`（ドラフト注記）區塊、將 `status` 改為 `'live'`。
2. **更新 `/legal/refunds` 與 `/legal/terms` 以符合 Paddle 強制 14 天退款條款**：
   - 目前條款寫著「原則上不接受退費」，**與 Paddle Buyer Terms 衝突**。
   - 改為明載：
     - *「Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns. Refunds may be requested within 14 days of purchase in accordance with Paddle's Buyer Terms.」*
     - 日文版對應：*「本サービスの決済および販売手続きは、オンラインリセラー（Merchant of Record）である Paddle.com によって行われます。返金申請は購入日から14日以内に Paddle の購入者規約に従って受け付けます。」*
3. **確認 `/plus` 頁面有公開可見的方案與價格**：
   - 確認 `/plus` 與免費試用入口（`/practice/web-test/spi`、`/read`）皆可正常運作無壞連結。

---

## 3. Supabase 部署與環境變數清單

將本分支合併並驗證後，依序執行：

1. 套用資料庫 Migration：`supabase/migrations/20261229090000_plus_membership_paddle_pass.sql`
2. 部署兩支新 Edge Functions：
   - `supabase functions deploy plus-paddle-checkout --no-verify-jwt`
   - `supabase functions deploy paddle-webhook --no-verify-jwt`
3. 設定 Supabase Secrets（先在 Staging 用 `sandbox`，正式站過審後再換 `live`）：
   - `DEPLOYMENT_ENV` = `staging`（正式站為 `production`）
   - `PADDLE_ENV` = `sandbox`（正式站為 `live`）
   - `PADDLE_API_KEY` = `pdl_sdbx_apikey_...`（正式站 `pdl_live_apikey_...`）
   - `PADDLE_WEBHOOK_SECRET` = `pdl_ntfset_...`
   - `PADDLE_CLIENT_TOKEN` = `test_...`（正式站 `live_...`）
   - `PADDLE_PRICE_ID_30D` = `pri_...`
   - `PADDLE_PRICE_ID_90D` = `pri_...`
   - `PLUS_CONSENT_REVISION` = `paddle-pass-v1`
   - `PADDLE_CHECKOUT_ADMITTED` = `true`（在完成 Sandbox E2E 與法務頁更新前，請維持未設定或 `false`，前台會自動 fail-closed）

---

## 4. 給合作夥伴的 `#166` 對齊回覆草稿（可直接複製修改後貼上）

> 感謝 12/29 的整理！回覆幾點確認與同步：
>
> 1. **第一批招募與金流方向**：
>    因為我目前人在東京、沒有台灣法人，ECPay 定期定額需要特約賣家審核與年費且一般戶無法收海外／日本卡；為了最快正式收費且讓**日本卡＋台灣卡＋全球學習者**都能直接買，我提案 Early Access 先走 **Paddle Billing（Merchant of Record，個人即可申請、包辦日本消費稅與全球 VAT）**，販售**不自動續扣的 30 天（$9.99 / 約 NT$299）與 90 天（$24.99 / 約 NT$799）單次通行證**。
>    我已經先在獨立分支 `feat/paddle-pass-checkout` 準備好 provider-neutral 的 Paddle 串接（完全不改 `main` 也不影響 #313/#314 驗收窗口，既有 ECPay 程式碼全部保留）。
> 2. **會員內容（#122 與 #253）**：
>    第一篇 `#122` Plus 原創商務閱讀文章（2027 経済・産業展望の読み方：AI 投資×電力・地政学制約，已通過 schema v2 驗證與 16 個互動語彙標註）已完成初稿，審閱後會放進 private content repo；接下來同步推進 SPI 題庫擴充（#253）。
> 3. **Paddle 審核前置**：
>    等 #313/#314 驗收完成後，我們補上正式客服信箱與符合 Paddle 14 天退款政策的 `/legal` 版本，即可送出 Paddle Domain Review。
