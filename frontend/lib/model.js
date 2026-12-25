export const fmt=n=>n==null?'—':n.toLocaleString('zh-TW',{minimumFractionDigits:2,maximumFractionDigits:2})
export function requireValue(ok,message){
  if(!ok) throw new RangeError(message)
}
const limit=1e12
function range(n,min,max,step){
  requireValue(Number.isFinite(n)&&n>=min&&n<=max&&(!step||Number.isInteger(n/step)),
    '請輸入 '+min+' 至 '+max+(step?'，間隔 '+step:'')+' 的有效數值')
}
function positive(n){
  requireValue(Number.isFinite(n)&&n>0&&n<=limit,'數值須大於 0 且不超過 10¹²')
}
export function policy(s){
  range(s,-5,5,.5)
  const intercept=200+10*s
  return {intercept,equilibrium:intercept/2}
}
export function inflation(principal,rate,years){
  range(principal,0,limit)
  range(rate,-20,100)
  range(years,0,100,1)
  return principal/(1+rate/100)**years
}
export function returns(reference,scenario){
  positive(reference)
  range(scenario,0,limit)
  const result=(scenario/reference-1)*100
  requireValue(Number.isFinite(result),'超過可計算範圍')
  return result
}
export function liquidity(asks,quantity){
  positive(quantity)
  requireValue(Array.isArray(asks)&&asks.length>=1&&asks.length<=100,'需要 1–100 層賣單')
  // 使用十進位最小單位逐層扣量，避免 0.8 - 0.1 - 0.7 留下微量未成交。
  const parts=n=>{
    const [m,e]=String(n).split('e')
    return [BigInt(m.replace('.','')),Number(e||0)-(m.split('.')[1]?.length||0)]
  }
  for(const level of asks)positive(level.quantity)
  const quantities=[quantity,...asks.map(l=>l.quantity)].map(parts)
  const scale=Math.min(...quantities.map(([,e])=>e))
  const [requested,...available]=quantities.map(([n,e])=>n*10n**BigInt(e-scale))
  const units=n=>Number(String(n)+'e'+scale)
  let left=requested,cost=0,last=0
  const trades=asks.map((level,i)=>{
    positive(level.price)
    requireValue(level.price>last,'賣價須嚴格遞增')
    last=level.price
    const filledUnits=left<available[i]?left:available[i]
    left-=filledUnits
    const take=units(filledUnits)
    cost+=take*level.price
    return take
  })
  const filled=units(requested-left),remaining=units(left)
  const avg=filled?cost/filled:null
  const slippage=filled?(avg/asks[0].price-1)*100:null
  requireValue(!filled||(avg>0&&Number.isFinite(slippage)),'超過可計算範圍')
  return {filled,cost,remaining,avg,slippage,trades}
}
export const fields={
  'monetary-policy':[['initial','寬鬆力度',-5,5,.5]],
  'inflation-calculator':[['principal','本金',0,limit],['rate','年通膨率（%）',-20,100],['years','年數',0,100,1]],
  'liquidity-simulator':[['quantity','買入數量']],
  'return-calculator':[['reference','參考價格'],['scenario','情境價格',0,limit]]
}
export function calculate(type,c){
  switch(type){
    case 'monetary-policy':{
      const p=policy(c.initial)
      return {...p,text:'均衡 Y = P = '+fmt(p.equilibrium)}
    }
    case 'inflation-calculator':return {text:'實質購買力 '+fmt(inflation(c.principal,c.rate,c.years))+' 元'}
    case 'return-calculator':return {text:'情境報酬率 '+fmt(returns(c.reference,c.scenario))+'%'}
    case 'liquidity-simulator':{
      const r=liquidity(c.asks,c.quantity)
      return {...r,text:[r.remaining?'部分成交':'全部成交','成交量 '+r.filled,'未成交 '+r.remaining,'總成本 '+fmt(r.cost),'均價 '+fmt(r.avg),'滑價 '+fmt(r.slippage)+'%'].join(' · ')}
    }
  }
}
export const unique=xs=>new Set(xs).size===xs.length
export const correct=(ids,key)=>ids.length===key.length&&unique(ids)&&ids.every(id=>key.includes(id))
function list(items,max,min=1){
  requireValue(Array.isArray(items)&&items.length>=min&&items.length<=max,'項目數須為 '+min+'–'+max)
}
function identified(items,max){
  list(items,max)
  requireValue(unique(items.map(x=>x.id))&&items.every(x=>typeof x.id==='string'&&/^[a-z0-9-]{1,64}$/.test(x.id)),'識別碼無效或重複')
}
export function validateWidget(w,data){
  const c=w.config
  requireValue(Number.isInteger(w.revision)&&w.revision>0&&w.title&&w.fallback,'標題、替代文字或版本錯誤')
  if(Object.hasOwn(fields,w.type))return calculate(w.type,c)
  switch(w.type){
    case 'market-cards':
      list(c.quote_ids,data.market.length)
      requireValue(unique(c.quote_ids)&&c.quote_ids.every(id=>data.market.some(q=>q.id===id)),'行情引用不存在或重複')
      break
    case 'market-chart':
      list(c.series,8)
      requireValue(['line','bar'].includes(c.mode)&&c.unit&&[true,false,undefined].includes(c.zoom),'圖表模式、單位或縮放設定錯誤')
      for(const series of c.series){
        requireValue(['fictional','actual'].includes(series.kind)&&Array.isArray(series.source_ids)&&(series.kind==='fictional'||series.source_ids.length>0)&&series.source_ids.every(id=>data.sources.some(s=>s.id===id)),'序列類型或來源引用無效')
        list(series.points,5000)
        let previous=-Infinity
        for(const {x,y} of series.points){
          const time=Date.parse(x)
          requireValue(typeof x==='string'&&time>previous&&(y===null||Number.isFinite(y)),'時間須嚴格遞增，數值須有限或為 null')
          previous=time
        }
      }
      break
    case 'checklist':identified(c.items,100);break
    case 'quiz':
      identified(c.questions,50)
      for(const q of c.questions){
        const multi=q.type==='multiple',bool=q.type==='boolean'
        requireValue(multi||bool||q.type==='single','題型錯誤')
        identified(q.options,bool?2:6)
        list(q.options,6,multi?3:2)
        const ids=q.options.map(o=>o.id)
        if(bool)requireValue(correct(ids,['true','false']),'是非題選項錯誤')
        list(q.correct_ids,multi?ids.length-1:1,multi?2:1)
        requireValue(unique(q.correct_ids)&&q.correct_ids.every(id=>ids.includes(id)),'答案須屬於選項且不重複')
      }
      break
    case 'causal-flow':{
      identified(c.nodes,30)
      list(c.edges,60,c.nodes.length===1?0:1)
      const graph=new Map(c.nodes.map(n=>[n.id,[]]))
      for(const {from,to} of c.edges){
        requireValue(graph.has(from)&&graph.has(to),'因果邊引用不存在的節點')
        graph.get(from).push(to)
      }
      const seen=new Set(),active=new Set()
      function visit(id){
        requireValue(!active.has(id),'因果圖含循環')
        if(seen.has(id))return
        active.add(id)
        graph.get(id).forEach(visit)
        active.delete(id)
        seen.add(id)
      }
      graph.forEach((_,id)=>visit(id))
      break
    }
    default:throw Error('未知元件類型')
  }
}
