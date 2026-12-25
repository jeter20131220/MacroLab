# MacroLab · 發布紀錄

## Phase 4 首次公開快照

本次僅包含虛構教學資料。以獨立根提交建立 main，網站由 Hugo、Vue、Vite 和 Pagefind 建置。每日新增兩檔，不必調整前端。

- 本機準備階段已通過 73 項內容與單元測試、90 項跨瀏覽器測試，並演練靜態檔案還原。
- 正式版需通過驗證、建立 Pages artifact，再由部署工作發布。以 [GitHub Actions](https://github.com/jeter20131220/MacroLab/actions/workflows/pages.yml) 的對應 SHA 和環境紀錄為準。
- 公開範圍不含真實行情或任何自動排程。

## Phase 4 首次部署及線上驗收 · 2026-12-25

- 公開分支以 GitHub noreply 署名。首次發布 [d925004](https://github.com/jeter20131220/MacroLab/commit/d925004424a56b798ad055b1c4766584d21e59e4)，[推送驗證](https://github.com/jeter20131220/MacroLab/actions/runs/51729572966) 成功且略過 deploy，[手動發布](https://github.com/jeter20131220/MacroLab/actions/runs/51730196057) 的 verify 與 deploy 均成功。
- [正式站](https://jeter20131220.github.io/MacroLab/) 已啟用 HTTPS。npm run validate 四篇內容通過，npm test 73/73，GitHub Linux Runner 三引擎測試 90/90。正式站另跑 Chrome 30/30，涵蓋首頁、三日歸檔、搜尋交集、日夜主題、各篇九元件、資料檔、404、鍵盤及無 JS 閱讀。
- 下載 GitHub Pages artifact 後逐檔比對，24 份 HTML 在內的 59 個檔案皆與線上內容相符。隔離副本把政策參數改成 9，npm run build 如預期退出 1 且未改動上次成功產物。還原正式 artifact 後 npm run verify:pages 成功，Chrome 復原測試 13/13。首次發布沒有舊線上版可切換，未對正式站製造故障。
- 文件更新涉及 README.md、DEPLOYMENT_GUIDE.md、PROGRESS.md。未做實體裝置測試或完整人工無障礙稽核。未發布真實財經資料。Phase 4 停於人工驗收。
