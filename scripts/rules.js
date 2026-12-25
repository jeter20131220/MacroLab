import {validateWidget} from '../frontend/lib/model.js'
import {parse} from 'yaml'
import MarkdownIt from 'markdown-it'
import {ensure,frontSchema,dataSchema} from './schema.js'

const sections='市場摘要 全球行情 重大新聞 總體經濟 核心資產觀察 昨日比較 未來七天事件 每日財經知識 今日結論'.split(' ')
const required='sp500 nasdaq sox taiex nikkei btc eth dxy us2y us10y usd-jpy usd-twd vix gold wti'.split(' ')
const mdParser=new MarkdownIt({html:true})
const time=Date.parse
const md=(ok,path,msg)=>ensure(ok,'index.md',path,msg)
const json=(ok,path,msg)=>ensure(ok,'data.json',path,msg)
function dayAt(date,timeZone){
  return new Intl.DateTimeFormat('sv-SE',{timeZone}).format(time(date))
}
function timestamp(value,zone,file,path){
  const instant=time(value)
  ensure(Number.isFinite(instant),file,path,'無效時間')
  if(zone){
    const local=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,dateStyle:'short',timeStyle:'medium'}).format(instant)
    ensure(local===value.slice(0,19).replace('T',' '),file,path,'時間偏移與 '+zone+' 不符')
  }
}
export function readMeta(raw){
  const match=raw.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]*)$/)
  md(match,'/frontmatter','須使用 YAML --- 分隔')
  let meta
  try{meta=parse(match[1],{maxAliasCount:0})}catch(e){md(false,'/frontmatter',e.message)}
  frontSchema(meta)
  return {meta,body:match[2]}
}
function checkMeta(m,day,path){
  if(path)md(m.report_id===path.replace('/','-'),'/report_id','須對應 '+path)
  let valid=false
  try{valid=!/^[+-]/.test(m.timezone)&&!!dayAt(m.date,m.timezone)}catch{}
  md(valid&&(!day||m.timezone==='Asia/Tokyo'),'/timezone','須為有效 IANA 時區，晨報固定 Asia/Tokyo')
  for(const field of ['date','updated_at','as_of'])timestamp(m[field],m.timezone,'index.md','/'+field)
  md(time(m.updated_at)>=time(m.date),'/updated_at','早於發表時間')
  md(time(m.as_of)<=time(m.updated_at),'/as_of','晚於更新時間')
  if(day)md(dayAt(m.date,m.timezone)===day&&m.report_id==='daily-'+day,'/date','日本報告日、資料夾及 report_id 不一致')
  let last=time(m.date)
  for(const [i,c] of (m.corrections||[]).entries()){
    const path='/corrections/'+i+'/at'
    timestamp(c.at,m.timezone,'index.md',path)
    md(time(c.at)>=last&&time(c.at)<=time(m.updated_at),path,'更正須依時間排序且介於發布與更新之間')
    last=time(c.at)
  }
}
function checkBody(body,data,day){
  const ids=[]
  const rest=body.replace(/{{< widget id="([a-z0-9-]+)" >}}/g,(_,id)=>{ids.push(id);return 'widget'})
  md(!/{{\s*[<%]|<\/?[a-z!]|\]\(\s*(?:javascript|data|file):/i.test(rest),'/body','禁止 HTML、危險連結或未知 shortcode')
  const tokens=mdParser.parse(body,{})
  for(const t of tokens){
    md(!['html_block','html_inline'].includes(t.type),'/body','禁止 raw HTML')
    if(['code_block','fence'].includes(t.type))md(!t.content.includes('{{'),'/body/widget','元件不可放在程式碼區塊')
  }
  const headings=[]
  for(const [i,t] of tokens.entries()){
    if(t.type==='heading_open'&&t.tag==='h2')headings.push({title:tokens[i+1].content,line:t.map[0]})
    for(const child of t.children||[]){
      md(child.type!=='html_inline'&&!(child.type==='code_inline'&&child.content.includes('{{')),'/body','禁止 HTML 或將元件當作程式碼')
      if(child.type==='link_open'){
        const href=child.attrGet('href')
        md(/^(https?:\/\/|#|\.\.?\/)/i.test(href),'/body/link','僅接受 HTTP(S)、錨點或站內相對連結')
        if(/^https?:/i.test(href))md(data.sources.some(s=>s.url===href),'/body/link','外部來源須登錄 sources：'+href)
      }
      md(child.type!=='image','/body','內容限文字及 widget')
    }
  }
  const expected=new Set(data.components.map(w=>w.id))
  for(const id of ids)md(expected.delete(id),'/body/widget/'+id,'不存在或重複引用')
  md(!expected.size,'/body/widget','未引用 '+[...expected].join(','))
  if(!day)return ''
  md(headings.length===9&&headings.every((h,i)=>h.title===sections[i]),'/body/H2','須依序列出九節：'+sections.join('、'))
  const lines=body.split(/\r?\n/)
  const parts=headings.map(({title,line},i)=>{
    const text=lines.slice(line+1,headings[i+1]?.line).join('\n').trim()
    md(text,'/body/'+title,'章節不可空白')
    return text
  })
  return parts[5]
}
function unique(items,path){
  const seen=new Set()
  items.forEach(({id},i)=>{
    json(!seen.has(id),path+'/'+i+'/id','重複 ID '+id)
    seen.add(id)
  })
}
function checkData(data,m,day){
  for(const key of ['sources','market','components'])unique(data[key],'/'+key)
  if(day)for(const id of required)json(data.market.some(q=>q.id===id),'/market','缺少 '+id)
  const sources=new Map(data.sources.map(s=>[s.id,s]))
  function references(item,p){
    const real=item.kind!=='fictional'
    json(!real||item.source_ids.length,p+'/source_ids','非虛構行情須提供來源')
    for(const id of item.source_ids){
      const source=sources.get(id)
      json(source,p+'/source_ids','找不到來源 '+id)
      json(!real||m.draft||source.rights==='approved',p+'/source_ids','來源未取得發布授權 '+id)
    }
  }
  for(const [i,s] of data.sources.entries()){
    const p='/sources/'+i
    const url=URL.canParse(s.url)&&new URL(s.url)
    json(url&&url.hostname&&!url.username&&!url.password,p+'/url','無效的公開 HTTP(S) 網址')
    json(time(s.accessed_at)<=time(m.updated_at),p+'/accessed_at','晚於更新時間')
    if(s.published_at)json(time(s.published_at)<=Math.min(time(s.accessed_at),time(m.as_of)),p+'/published_at','晚於存取或資料截止時間')
  }
  for(const [i,q] of data.market.entries()){
    const p='/market/'+i
    references(q,p)
    const fictional=q.kind==='fictional'
    json(fictional===(q.verification==='fictional'),p+'/verification','虛構標示與 kind 不一致')
    json((q.value===null||q.change===null)===(q.missing_reason!==null),p+'/missing_reason','有缺值須說明，無缺值請填 null')
    json(q.status!=='closed'||q.trading_date,p+'/trading_date','休市須標最近交易日')
    if(q.trading_date)json(q.trading_date<=dayAt(m.as_of,m.timezone),p+'/trading_date','交易日晚於截止日')
    if(!fictional){
      json(q.observed_at||q.value===null&&q.change===null,p+'/observed_at','真實數值須有時間')
      json(q.value===null?q.verification==='missing':q.verification==='verified'||m.draft&&q.verification==='unverified',p+'/verification','缺值或查核狀態不符')
    }
    if(q.observed_at)json(time(q.observed_at)<=time(m.as_of),p+'/observed_at','報價晚於資料截止')
  }
  for(const [i,w] of data.components.entries()){
    const p='/components/'+i+'/config',c=w.config
    if(w.type==='market-chart')for(const [j,s] of c.series.entries()){
      const sp=p+'/series/'+j
      references(s,sp)
      let last=-Infinity
      for(const [k,point] of s.points.entries()){
        const t=time(point.x)
        json(t>last&&t<=time(m.as_of),sp+'/points/'+k+'/x','時間須遞增且不得晚於資料截止')
        last=t
      }
    }
    for(const key of ['questions','nodes','items'])if(c[key])unique(c[key],p+'/'+key)
    if(c.edges)c.edges.forEach((e,j)=>{
      for(const key of ['from','to'])json(c.nodes.some(n=>n.id===e[key]),p+'/edges/'+j+'/'+key,'節點不存在')
    })
    if(c.questions)for(const [j,q] of c.questions.entries()){
      const qp=p+'/questions/'+j
      unique(q.options,qp+'/options')
      const multi=q.type==='multiple'
      json(q.options.length>=(multi?3:2)&&
        (q.type!=='boolean'||q.options.map(o=>o.id).sort().join(',')==='false,true'),qp+'/options','題型與選項數或是非題 ID 不符')
      json(multi?q.correct_ids.length>=2&&q.correct_ids.length<q.options.length:q.correct_ids.length===1,qp+'/correct_ids','答案數量與題型不符')
      json(q.correct_ids.every(id=>q.options.some(o=>o.id===id)),qp+'/correct_ids','正解不在選項內')
    }
    if(c.asks)c.asks.forEach((a,j)=>json(!j||a.price>c.asks[j-1].price,p+'/asks/'+j+'/price','賣價須嚴格遞增'))
    if(c.quote_ids)c.quote_ids.forEach((id,j)=>json(data.market.some(q=>q.id===id),p+'/quote_ids/'+j,'找不到行情 '+id))
    try{validateWidget(w,data)}catch(e){json(false,p+' ('+w.id+')',e.message)}
  }
}
export function check(raw,data,day,path){
  const {meta,body}=readMeta(raw)
  checkMeta(meta,day,path)
  dataSchema(data)
  checkData(data,meta,day)
  const comparison=checkBody(body,data,day)
  if(data.market.some(q=>q.kind==='fictional')||data.components.some(w=>w.config.series?.some(s=>s.kind==='fictional')))
    md(body.includes('虛構'),'/body','虛構行情須在正文明示')
  return {meta,comparison,day,data}
}
