# MacroLab — COMPONENT_SPEC
v0.1.0｜九種元件｜介面以 CONTENT_SCHEMA 為準

## 共通契約
Vue registry 依 type 掛載，props 為已驗證 Component 與同頁 Data；輸出僅本機 UI，不送網路。每個元件有 title、fallback、reset（適用時）、可見錯誤、鍵盤與觸控操作；無效輸入不計算，不靜默 clamp。所有數字有限，計算不先四捨五入，顯示金額2位、百分比2位。主題共用 token，圖表有文字與資料表替代；無 JS 保留預設結果與假設。以下範圍及模型為本次設計基線，非真實預測。

| type | 介面、限制及行為 | 驗收例 |
|---|---|---|
| market-cards | quote_ids 非空且唯一；顯示名稱、值、單位、變動、基準、時間、交易狀態、來源及驗證狀態；null 顯示缺值原因 | 休市不標即時；0 與 null 不混淆 |
| market-chart | line/bar；每 series 1–5000點，最多8組，共用單位；tooltip、圖例、可選 zoom（預設 false），null 斷線；表格可查全部點 | 缺值不補0；resize/主題切換不改資料 |
| monetary-policy | initial -5至5，step 0.5，預設由資料提供；SVG 同一模型繪圖與均衡；見下 | 0→(100,100)，2→(110,110) |
| inflation-calculator | principal 0–1e12，rate -20至100%，years 整數0–100；輸入欄與滑桿；購買力 P/(1+r/100)^n | 100000,3,10→74409.39；0年等於本金 |
| liquidity-simulator | asks 1–100層，price/quantity >0且≤1e12，價格嚴格遞增；quantity >0且≤1e12；逐層成交，不足標部分成交 | 100×2、110×2，買3→均價103.33，滑價3.33% |
| return-calculator | reference >0且≤1e12，scenario 0–1e12；(scenario/reference−1)×100；不假設持倉、不含費用 | 100→120 為20%；100→0 為−100% |
| quiz | 1–50題，single 2–6選項且1正解；multiple 3–6選項且至少2正解及1錯；boolean 固定 true/false 兩選項且1正解；提交後解析、提示、重試；未答不可提交 | 多選完全集合相等才正確，順序無關；重試清除答案 |
| causal-flow | 1–30節點，單節點允許零條邊，多節點需1–60邊；有向無環，文字列出因果鏈及條件；不以圖形宣稱必然因果 | 缺節點或循環拒絕；窄螢幕可閱讀文字 |
| checklist | 1–100項，唯一 id；勾選、完成數、重置 | 重新整理保留；storage 失效仍可勾選 |

## 模型細節
MonetaryPolicy：教學用線性 AD: P=200+10s−Y；AS: P=Y。s 正值為寬鬆力度（非實際利率百分點），負值緊縮。均衡 Y=P=100+5s；Y 軸域（橫軸）0–250，P 縱軸0–250，曲線裁切至圖域；軸為假設指數。標基準及新均衡，其他條件固定，非預測。滑桿與數值欄同步。
LiquiditySimulator：依價格由低至高取 min(剩餘需求,層數量)，filled=sum 成交量，cost=sum(price×成交量)，avg=cost/filled，slippage=(avg/最佳賣價−1)×100；無成交時 avg/slippage=null。顯示剩餘量、部分成交、無手續費假設。
InflationCalculator：固定年通膨、無利息；負通膨可提高購買力。ReturnCalculator：價格情境而非實際收益。所有元件拒絕非有限結果。

## 狀態與可及性
初始值取 config，不提供隱藏預設（zoom 例外）；修改不回寫文章。Quiz/Checklist 按架構 storage key 保存，revision 變更隔離；重置只清本元件。測驗答案在靜態檔可見，非正式考試。無 JS 時測驗用 details 展開解析，checklist 顯示項目，模擬器顯示預設公式結果，圖表顯示資料表。輸入有 label、錯誤關聯、aria-live 結果、可見焦點；不得僅靠色彩。

## 測試
純函式單元測試涵蓋表中案例、上下界、空值、非法值、精度；互動測試涵蓋 reset、鍵盤、觸控、主題、resize、storage 損壞/禁用、JS 關閉。測驗解析語義由人工複核，程式只驗證答案集合及結構。

## Phase 2 已確認補充決策
- 虛構教學行情（Quote 與圖表 series）允許 source_ids 為 []，須明確標示虛構。Quote 的 kind、verification 皆為 fictional。真實行情仍需有效來源，既有權利及查核要求不變。
- CausalFlow 單一節點允許 edges 為 []。多節點仍須有邊，所有邊須連到現有節點且無循環。
