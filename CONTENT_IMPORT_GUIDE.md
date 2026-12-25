# 每日晨報本機匯入

在 MacroLab 專案根目錄操作。使用 Git、Hugo Extended 0.91.2、Node 22.24.0、npm 10.9.9，首次安裝執行 `npm ci --ignore-scripts`。瀏覽器回歸需 Google Chrome，另執行 `npx playwright install firefox webkit`。不要從陌生來源執行腳本。

## 每日兩檔

1. 將 CONTENT_GENERATION_PROMPT.md 提供給 Finance Chat，附日本報告日、截止時間、資料來源及昨天的報告狀態。需要更正時附原檔。人工審查行情、授權、新聞、推論、答案及個資。未授權的真實內容不可放進公開倉庫，也不可僅依賴 draft 保密。
2. 執行 `git status -sb`。確認分支及工作目錄，保留既有修改。新日期在 content/daily/YYYY-MM-DD/ 只放 index.md 和 data.json，UTF-8，不放外層程式碼圍欄。勿改前端。若資料夾已存在請依下節更正。
3. CONTENT_TEMPLATE.zip 內兩檔沿用已驗證的 2026-12-23 虛構晨報。先解到暫存目錄查看，勿直接覆蓋歷史檔。複用時要同步更新日期、report_id、截點、交易日、行情與序列、題解、標籤、昨日比較和未來事件。此範本使用自設教學數字，不能拿來填補真實行情。
4. 依序執行以下命令。驗證失敗時停止匯入。dev 會建置一次，在 http://127.0.0.1:1313/ 預覽；編輯後重新建置。Ctrl+C 停止自己啟動的伺服器。

```sh
npm run validate
npm run test
npm run build
npm run dev
```

檢查每日晨報歸檔、首頁、全文搜尋與標籤交集、前後篇、圖表缺值、公式、測驗、深淺色及手機寬度。draft 或未到發布時間的文章不會出現在一般預覽。不要為了預覽而解除未核准內容的草稿狀態。

```sh
npm run test:e2e
npm run build
```

E2E 另用 127.0.0.1:1413/MacroLab/，會重建同一份 public/，測試後以最後一行恢復根路徑。測試時先停止瀏覽預覽。自動化案例以專案內的既有示範資料為基準。

## 同日更正與歷史補入

保留原目錄、report_id、date 及舊 corrections，將 updated_at 提高到本次日本時間，並在 corrections 尾端新增記錄。以下僅示範欄位，勿覆蓋既有項目。

```yaml
updated_at: "2026-12-24T10:00:00+09:00"
corrections:
  - at: "2026-12-24T09:00:00+09:00"
    note: 補入前一日比較及六種教學元件。
  - at: "2026-12-24T10:00:00+09:00"
    note: 更正教學測驗解析。
```

測驗或清單 config 改變需提高該元件 revision。檢查隔日比較是否受影響，補入先前缺失日期時，隔日若仍寫「沒有昨日報告」，請對隔日另做有記錄的更正。歷史差異以目前 Git HEAD 對比工作樹（含暫存），務必在提交前執行 validate。不能據此認定過去已提交的修改皆經人工核准。

## 常見錯誤

| 訊息或現象 | 排查 |
|---|---|
| data.json /components/2/config/initial | 陣列索引從 0 開始。檢查第三個元件力度是否在 −5 到 5 且為 0.5 的倍數 |
| 重複 key、語法行號 | 去掉註解、尾逗號、重複欄位與非有限值。缺值用 null 和理由 |
| /date、/timezone、/as_of | 日本時區 +09:00，資料夾日期、report_id、發表日一致；觀測時間不可晚於截止 |
| /source_ids、/verification | 檢查來源 id、發表與存取時間、權利和核實狀態。不得冒填 approved 或 verified |
| /body/widget、/body/H2 | 每個元件只引用一次，章名與次序照範本，不得放 HTML 或其他 shortcode |
| /body/昨日比較 | 若無前一天的非草稿，明寫「沒有昨日報告」。有資料時用「相較昨日 YYYY-MM-DD」及具體比較 |
| /corrections、/revision | 保留所有舊記錄，加一筆時間較新的更正並檢查題目或清單版本 |
| 預覽搜尋失敗 | 用 HTTP 開啟，重建根路徑，確認 Pagefind 已索引。不要雙擊 public/index.html |

## 本機 Git 驗收

將下方日期換成這次的報告日。先確認暫存區沒有其他人的工作，審查差異只包含預期兩檔。新匯入應顯示兩筆 A。更正則顯示 M。切勿為通過驗證而重設工作樹。

```sh
day=YYYY-MM-DD
git status --short
git add -- "content/daily/$day/index.md" "content/daily/$day/data.json"
npm run validate
git diff --cached --check
git diff --cached --name-status
git diff --cached -- "content/daily/$day"
git commit -m "Add daily report $day" -- "content/daily/$day/index.md" "content/daily/$day/data.json"
git diff --name-status HEAD^ HEAD
```

只做本機提交。推送、部署、公開真實內容與修改排程都需要另行授權。
