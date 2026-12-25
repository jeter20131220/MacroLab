# MacroLab — CONTENT_SCHEMA
v0.1.0｜schema_version = "1.0.0"（內容契約設計）

## 1. 格式
每篇 Hugo leaf bundle：index.md + data.json（無元件的知識文章可用空陣列）。UTF-8，YAML front matter；JSON 不接受註解、NaN、Infinity、重複 key。每日路徑 content/daily/YYYY-MM-DD/。報告 ID 全站唯一且穩定；同日更正覆蓋原 bundle，更新 updated_at 並記錄更正。歷史資料不可默默重寫。

| front matter 欄位 | 型別及限制 |
|---|---|
| title, description | 非空字串 |
| date, as_of, updated_at | RFC3339 含 offset；updated_at ≥ date；as_of ≤ updated_at |
| timezone | IANA timezone；daily 固定 Asia/Tokyo |
| tags, categories | 不重複非空字串陣列 |
| draft | boolean |
| schema_version | 固定字串 1.0.0 |
| report_id | 全站唯一，daily-YYYY-MM-DD；其他頁面 section-slug |
| corrections | 陣列 {at: RFC3339, note: 非空字串}，預設 [] |

## 2. JSON Schema 規範
實作階段將下列型別轉成 JSON Schema Draft 2020-12（additionalProperties:false，列出欄位均必填，? 為選填）；使用 discriminator type 的 oneOf；跨欄位規則另由 validator 執行。本文件是規範而非已執行的 schema 檔。
```
Data = {schema_version:"1.0.0", sources:Source[], market:Quote[], components:Component[]}
Source = {id:ID, title:string, url:http(s) URL, accessed_at:timestamp, published_at:timestamp|null, rights:"approved"|"pending"|"restricted"}
Quote = {id:ID, name:string, value:number|null, unit:string, change:number|null, change_unit:"percent"|"pp"|"bp"|"absolute", baseline:string, observed_at:timestamp|null, trading_date:YYYY-MM-DD|null, status:"open"|"closed"|"continuous"|"unknown", source_ids:ID[], verification:"verified"|"unverified"|"missing"|"fictional", kind:"actual"|"expected"|"inference"|"fictional", missing_reason:string|null}
Component = {id:ID, type:Type, title:string, revision:positive integer, fallback:string, config:Config}
```
ID 為小寫英數與連字號，1–64 字元；同類陣列唯一，component id 同頁唯一。timestamp 同 RFC3339；數值有限；百分比 3 表示 3%，pp 為百分點，bp 為基點。缺值 null 且 missing_reason 非空，不用 0；真實數值須有 observed_at、source_ids，休市須 trading_date。fictional 明確標示且不偽造來源。來源 id 必須存在。公開真實行情須 verified 且來源 rights approved；人工審核仍必要。

## 3. 元件 config（與 COMPONENT_SPEC 共用）
```
market-cards: {quote_ids:ID[]}
market-chart: {mode:"line"|"bar", unit:string, series:[{name:string, points:[{x:timestamp,y:number|null}], source_ids:ID[], kind:"actual"|"fictional"}], zoom?:boolean}
monetary-policy: {initial:number}
inflation-calculator: {principal:number, rate:number, years:integer}
liquidity-simulator: {asks:[{price:number,quantity:number}], quantity:number}
return-calculator: {reference:number, scenario:number}
quiz: {questions:[{id:ID,type:"single"|"multiple"|"boolean",prompt:string,options:[{id:ID,label:string}],correct_ids:ID[],hint:string,explanation:string}]}
causal-flow: {nodes:[{id:ID,label:string}],edges:[{from:ID,to:ID,label:string}]}
checklist: {items:[{id:ID,label:string}]}
```
各 config 數值範圍與行為見 COMPONENT_SPEC；所有陣列非空（Data 頂層陣列、下述虛構來源與單節點邊集合例外），圖表時間嚴格遞增、缺值斷線，真實 series 有來源；測驗選項/題目 id 唯一，答案為選項子集；因果圖不得有循環或懸空邊。fallback 為純文字，另由 Hugo 依 config 生成資料表、預設計算及折疊答案。禁止額外 config 欄位。

## 4. 每日內容與範例
每日 Markdown 九個 H2 依 SPEC 順序：市場摘要、全球行情、重大新聞、總體經濟、核心資產觀察、昨日比較、未來七天事件、每日財經知識、今日結論。來源以 Markdown 連結列在相關段落；文字標註事實/預期/推論/虛構。每日 market 必須覆蓋 SPEC 的15項（固定 id 見下），缺值仍保留項目。
`sp500,nasdaq,sox,taiex,nikkei,btc,eth,dxy,us2y,us10y,usd-jpy,usd-twd,vix,gold,wti`。NASDAQ 具體指數、黃金/WTI 報價口徑 TBD，正式資料前須明確標註，不混用。

以下為知識頁完整最小範例（不是完整每日晨報）：
```yaml
---
title: 通膨練習
description: 虛構教學情境
date: "2026-12-25T08:00:00+09:00"
as_of: "2026-12-25T08:00:00+09:00"
updated_at: "2026-12-25T08:00:00+09:00"
timezone: Asia/Tokyo
tags: [通膨]
categories: [總經]
draft: false
schema_version: "1.0.0"
report_id: learn-inflation
corrections: []
---
## 購買力
虛構情境：假設通膨固定。
{{< widget id="inflation" >}}
```
```json
{"schema_version":"1.0.0","sources":[],"market":[],"components":[{"id":"inflation","type":"inflation-calculator","title":"通膨計算器","revision":1,"fallback":"假設固定年通膨3%，十年後十萬元購買力約74409元。","config":{"principal":100000,"rate":3,"years":10}}]}
```

## 5. 驗證與更正
CI 檢查 front matter、JSON、版本、日期路徑、唯一性、九節、行情覆蓋、引用雙向一致（每元件恰好一次）、來源、數值範圍及公式、禁止 raw HTML/非白名單 shortcode。所有錯誤列檔案/欄位/原因並非零退出；不自動修資料。人工檢查來源真實性、權利、隱私、新聞與答案語義；未通過不發布。未知版本拒絕；未來遷移須保留原資料與明確 migration。每日生成器只輸出兩檔，不生成前端程式。

## Phase 2 已確認補充決策
- 虛構教學行情（Quote 與圖表 series）允許 source_ids 為 []，須明確標示虛構。Quote 的 kind、verification 皆為 fictional。真實行情仍需有效來源，既有權利及查核要求不變。
- CausalFlow 單一節點允許 edges 為 []。多節點仍須有邊，所有邊須連到現有節點且無循環。
