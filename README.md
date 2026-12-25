# MacroLab · 互動總經學習

[網站首頁](https://jeter20131220.github.io/MacroLab/) · [每日晨報](https://jeter20131220.github.io/MacroLab/daily/) · [互動展示](https://jeter20131220.github.io/MacroLab/lab/showcase/)

靜態研究筆記。全部示範行情、新聞、事件與練習均為虛構。禁止把此版本當作真實行情發布工具。

## 正式網站

[首次正式部署](https://github.com/jeter20131220/MacroLab/actions/runs/51730196057) 已通過驗收。使用 GitHub Pages 預設 HTTPS 網址與 `/MacroLab/` 路徑。正式站的 [歸檔](https://jeter20131220.github.io/MacroLab/daily/)、[搜尋](https://jeter20131220.github.io/MacroLab/search/) 與 [題庫](https://jeter20131220.github.io/MacroLab/quiz/) 可直接使用。詳見 [驗收紀錄](PROGRESS.md)。

## 每日更新

新增 `content/daily/YYYY-MM-DD/index.md` 與 `data.json`，執行 `npm run validate && npm test && npm run build`。先檢查兩檔和授權，再提交至 main。推送只會驗證，正式發布由管理者在 Actions → MacroLab Pages → Run workflow 選 main 並勾選 publish。詳見 [匯入指南](CONTENT_IMPORT_GUIDE.md)。

## 本機預覽

使用 Hugo Extended 0.91.2、Node 22.24.0、npm 10.9.9。版本記於 .hugo-version、.nvmrc 與 package-lock.json。E2E 使用已安裝的 Google Chrome，以及 npx playwright install firefox webkit 安裝的兩種瀏覽器。

```sh
npm ci --ignore-scripts
npm run validate
npm run test
npm run build
npm run test:e2e
npm run dev
```

開啟 http://127.0.0.1:1313/ 。dev 建置一次後只在本機提供靜態檔。修改後按 Ctrl+C 重啟。執行 E2E 前需釋放 1413 埠，測試自動重建並以 /MacroLab/ 預覽。指定其他路徑可跑 `BASE_URL=http://127.0.0.1:1313/demo/ npm run dev`。網址須有結尾斜線。

建置依序檢查內容、Vite/Tailwind、讀取 manifest、Hugo、Pagefind、檢查產物。舊版 Hugo 由腳本指定 hugo.toml。public/、static/dist/、data/vite.json 是產物，請勿手改。

## 內容交付

- [Finance Chat 生成指令](CONTENT_GENERATION_PROMPT.md)
- [每日匯入、驗證與更正](CONTENT_IMPORT_GUIDE.md)
- [虛構兩檔範本](CONTENT_TEMPLATE.zip)

## 新增本機示範

以 [晨報文章](content/daily/2026-12-24/index.md) 與 [資料](content/daily/2026-12-24/data.json) 為例。在 content/daily/YYYY-MM-DD/ 新增同名兩檔，更新日本報告日、report_id、時間、標籤、九節與行情。使用已到的日期及 draft 為 false 才會顯示。每個元件用一次 `{{< widget id="practice" >}}`，id 對應同頁 components。主題與資產透過 tags 關聯，題庫與實驗室從元件索引回原文。更正時在原路徑更新 updated_at 及 corrections。

本階段僅接受可信的人工審閱虛構示範。靜態文字由 fallback 提供，請人工核對數值，行情表和測驗解析由資料產生。四種模型共用 frontend/lib/model.js 產生靜態結果和互動計算。Draft 2020-12 Schema 位於 schemas/。執行上述驗證與預覽，檢查 Git 差異。禁止放入私人資料或未授權內容。

## 互動元件驗收

開啟 [九種互動元件展示](http://127.0.0.1:1313/lab/showcase/)，範例位於 content/lab/showcase/。請從目錄逐節檢查。圖表可操作圖例、縮放及展開完整表格。政策力度 0 與 2 應分別顯示均衡 100 和 110。流動性模擬買 5 應顯示成交 4，剩餘 1。測驗及清單可重整、重試或重置。

每個元件以 type 配對固定 Vue registry。變更題意或選項時提高 revision，舊進度會隔離。資料只保留於瀏覽器。圖表與繪圖套件依需求載入。停用 JavaScript 重新整理可驗收靜態版本。規格補充見 docs/CONTENT_SCHEMA.md、docs/COMPONENT_SPEC.md。

## 部署與回滾

詳見 [部署與回滾指南](DEPLOYMENT_GUIDE.md)。PR 與 main 推送只做檢查。正式發布須另獲授權，從 main 手動執行 MacroLab Pages 並勾選 publish。
