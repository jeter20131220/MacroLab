# MacroLab 部署與回滾

網站使用預設專案路徑 /MacroLab/。本倉庫的 main 使用 GitHub noreply 署名及獨立發布歷史。首發範圍限虛構教學資料，沒有自訂網域。

## 首次發布基準

- [正式網站](https://jeter20131220.github.io/MacroLab/) · [首次發布 d925004](https://github.com/jeter20131220/MacroLab/commit/d925004424a56b798ad055b1c4766584d21e59e4) · [成功的手動執行](https://github.com/jeter20131220/MacroLab/actions/runs/51730196057)
- 已啟用 HTTPS，github-pages 環境限 main。push 僅驗證，文件更新不會自動改變正式站。日常更新請直接使用第 4 節。
- 目前的復原基準是首次成功的發布 SHA。成品有保存期限，過期後應使用已核准的來源版本重建。Pagefind 的索引檔名可能因建置平台而異，請整套還原，勿混用兩次建置的搜尋檔。
- 首次驗收以隔離副本測試非法資料並還原實際 Pages artifact，未將正式站切換到其他修訂。若需回滾，按第 5 節操作。

## 1. 發布前審查

只從已核對的公開分支發布。先檢查 git status、remote、署名及本次提交差異，避免合併未審查的歷史。不要把密鑰、個資、真實持倉、未獲授權資料或私人草稿提交到公開倉庫。檢查文章、附件及 ZIP，並使用 Gitleaks 等工具檢查。自動掃描不能取代人工審閱。

## 2. 本機核驗

使用 .nvmrc 的 Node 22.24.0（本機驗證 npm 10.9.9）、.hugo-version 的 Hugo Extended 0.91.2、package-lock.json 固定的 npm 套件。工作流程在 ubuntu-24.04 以官方 SHA-256 核對 Hugo Linux x64 發行檔，使用 npm ci，不執行 npm 安裝生命週期腳本。需有 Google Chrome、unzip 以及 Playwright 的 Firefox 與 WebKit。下列命令在專案根目錄執行，驗收網址採保留的示例網域，不連到實站。

```sh
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install playwright install firefox webkit
npm run validate
npm test
(
  export BASE_URL=https://example.invalid/MacroLab/
  npm run build &&
  TEST_BUILT_SITE=1 npm run test:e2e &&
  npm run verify:pages &&
  node scripts/release-check.js
)
```

使用 1413 埠的測試服務直接讀取剛完成的 public/。瀏覽器會驗證 URL、JSON、SVG、404、搜尋交集、互動元件、主題、鍵盤、觸控模擬及 axe。若想手動檢查此成品，可執行 `BASE_URL=http://127.0.0.1:1413/MacroLab/ PORT=1413 node scripts/serve.js`，開啟 http://127.0.0.1:1413/MacroLab/ 。停止後執行 `npm run build` 恢復根路徑預覽。不得直接上傳工作目錄或 node_modules。

## 3. 首次發布（授權後）

1. 在已批准的發布工作目錄確認 main、origin、提交身分、可見性和空倉檢查。根據批准的歷史方案再次執行第 2 節。空倉首次推送使用 `git push -u origin main`。本指令只限已授權的目錄及版本，不加 force。推送後確認預設分支是 main。
2. 到 Settings → Actions → General 允許本專案使用的 GitHub 官方 Actions。Settings → Pages → Build and deployment → Source 選 GitHub Actions。Custom domain 留空。Settings → Environments → github-pages 限 main，若方案支援可加審核者。不要發放個人部署金鑰。
3. 在 Actions → MacroLab Pages 查看 main 的 verify，確認對應 SHA 成功。PR、push 和未勾選 publish 的手動執行只驗證。正式發布時先確認 SHA 與授權範圍，選 Run workflow → main → 勾選 publish → Run workflow。若設有環境審核，核對 SHA 後再核准。
4. verify 從 GitHub 環境變數取得擁有者與倉庫名。在上傳前依序檢查內容、單元測試、Vite/Tailwind、Hugo、Pagefind、靜態產物、三引擎與虛構行情。只上傳 public/。deploy 依賴 verify，獨立取得 pages:write、id-token:write，使用 github-pages 環境並序列化部署。任何必要驗證失敗都不進入部署，不會先刪除上一版。
5. 檢查 deploy 回報的 page_url 和 Pages 設定。驗收首頁、三篇晨報、展示頁、歸檔、分類及前後篇、深淺色、圖表縮放、測驗、搜尋日期與多標籤交集、data.json、404 回站連結。留意網路面板有無根路徑錯誤或 404。記錄生效 SHA、時間與 run URL。

## 4. 日常更新與查詢

依 [匯入指南](CONTENT_IMPORT_GUIDE.md) 新增兩檔。提交前執行 validate 核對更正，審查 diff，取得推送授權後提交 PR 或更新 main。PR 以基底 SHA、一般推送以先前 SHA、手動執行以父提交作歷史比對，首次根提交無前版可比。確認 verify 成功後按第 3 節手動發布。初版 release-check 會阻擋草稿和非虛構行情或圖表；未來真實資料須另行核准授權、署名及流程，不能為通過檢查而改標虛構。

在 GitHub → Actions → MacroLab Pages 依分支、事件、提交 SHA 查看每個 job 和步驟的記錄。若已安裝並登入 gh，可使用以下唯讀命令。

```sh
gh run list --workflow pages.yml --branch main
gh run view RUN_ID
gh run view RUN_ID --log-failed
```

| 現象 | 處理 |
|---|---|
| npm ci 或 Hugo 校驗失敗 | 檢查版本、下載來源及 lockfile，勿略過校驗。Hugo 升級需一起更新版本與 Linux 校驗值 |
| content 驗證失敗 | 依路徑與欄位修正，保留更正紀錄。舊版未被替換 |
| 測試找不到 Chrome 或瀏覽器 | 檢查 runner 映像、Playwright 瀏覽器與系統依賴，勿跳過必要測試 |
| 連結、JSON、CSS、圖表或索引缺失 | 核對 BASE_URL 結尾斜線、大小寫、Vite manifest、Pagefind 頁數，從乾淨工作目錄重建 |
| deploy 未執行或 403 | 先辨識是否只觸發驗證；再檢查 Pages Source、方案、main、環境審核、權限與 artifact。不要擴大 token 權限來碰運氣 |
| 部署後頁面異常 | 檢查目前生效版本和快取，必要時按下節回滾 |

## 5. 回滾

若只驗證失敗，無須回滾。若已發布版本有問題，先在 Actions 和 Environments → github-pages 找出上一個驗收成功的 **發布** SHA 與 workflow run。停止啟動其他發布，確定授權範圍後，對該次手動發布選 Re-run all jobs，從原 SHA 重建、重新驗證並發布；不可只重跑缺失 artifact 的 deploy。核對環境保護、工作流程版本和原輸入仍符合要求。

若舊 run 不可重跑或不符合現行保護規則，從目前 main 建修復分支，針對故障提交以 git revert 或明確更正恢復已知正確內容，保留歷史與更正紀錄，重新走 PR、驗證及授權發布。不可強推或重設遠端分支。最後重查網址、版本、索引、動態檔與 404。機密若已公開，回滾不等於撤銷洩漏，須另行撤銷憑證及處理歷史。

## 6. 未來自訂網域（目前不設定）

另獲授權後，先驗證網域所有權，依 GitHub 官方指引在 Pages 登記網域、設定 DNS，再啟用 HTTPS。專案站若改由網域根路徑提供，將工作流程 BASE_URL 改讀已確認的 Pages URL 或 repository variable，同步調整 Playwright 的本機模擬前綴及測試斷言。保留 /MacroLab/ 回歸。重新檢查根路徑、搜尋及 404，不必重寫每篇報告。移除網域時一併清理 DNS。現有工作流程不設定 CNAME。

參考 [GitHub Pages 官方工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)、[Pages 網址規則](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)、[管理自訂網域](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)。
