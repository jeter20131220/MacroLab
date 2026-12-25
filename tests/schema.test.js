import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {check} from '../scripts/rules.js'
import {parseJSON} from '../scripts/schema.js'
import {checkDays,checkHistory,validate} from '../scripts/validate.js'
const day='2026-12-24',path='daily/'+day
const md=readFileSync('content/'+path+'/index.md','utf8')
const json=readFileSync('content/'+path+'/data.json','utf8')
const run=(text=md,data=parseJSON(json))=>check(text,data,day,path)
test('all daily samples cover nine types',()=>{
 const reports=validate().filter(r=>/^2026-12-2[345]$/.test(r.day))
 assert(reports.length>=2)
 for(const r of reports)assert.equal(new Set(r.data.components.map(w=>w.type)).size,9)
})
for(const [label,input] of Object.entries({
 duplicate:'{"key":{"x":0,"\\u0078":1}}',comment:'{/*comment*/}',overflow:'[1e999]',trailing:'[1,]',nan:'[NaN]'
}))test('strict JSON '+label,()=>assert.throws(()=>parseJSON(input),/data.json/))
for(const [label,find,replace] of [
 ['timezone','Asia/Tokyo','Asia/Taipei'],['offset','+09:00','+08:00'],['invalid day','12-24T','02-30T'],
 ['too early','T09:00','T06:00'],['cutoff','07:30','10:30'],['report id','daily-','learn-'],
 ['duplicate tags','CPI, 利率','CPI, CPI'],['extra key','draft:','unknown: 3\ndraft:'],
 ['extra heading','## 今日結論','## 今日結論\n## 更多'],['duplicate shortcode','## 今日結論','{{< widget id="quotes" >}}\n## 今日結論'],
 ['raw html','## 今日結論','<iframe>'],['unsafe link','## 今日結論','[x](javascript:alert)'],
 ['untagged',/虛構/g,'模擬']
])test('markdown '+label,()=>assert.throws(()=>run(md.replace(find,replace)),/index.md/))
for(const [label,mutate,field] of [
 ['version',d=>d.schema_version='1',/schema_version/],
 ['invalid value',d=>d.market[0].value='100',/market\/0\/value/],
 ['null',d=>d.market[0].value=null,/missing_reason/],
 ['closed',d=>Object.assign(d.market[0],{status:'closed',trading_date:null}),/trading_date/],
 ['late',d=>d.market[0].observed_at='2026-12-24T07:31:00+09:00',/observed_at/],
 ['fiction',d=>d.market[0].verification='verified',/verification/],
 ['foreign id',d=>d.market[0].source_ids=['x'],/source_ids/],
 ['real no source',d=>d.market[0].kind='actual',/source_ids/],
 ['series',d=>d.components[1].config.series[0].kind='actual',/source_ids/],
 ['extra option',d=>d.components[1].config.option={},/option/],
 ['time ordering',d=>d.components[1].config.series[0].points.reverse(),/points\/1\/x/],
 ['bad ref',d=>d.components[0].config.quote_ids[0]='absent',/quote_ids/],
 ['policy',d=>d.components[2].config.initial=.25,/initial/],
 ['quiz',d=>d.components[6].config.questions[0].correct_ids=['z'],/correct_ids/],
 ['flow',d=>d.components[7].config.edges.push({from:'n2',to:'n0',label:'循環'}),/循環/],
 ['invalid config',d=>d.components[8].config.items[0].label='',/label/],
 ['not a URL',d=>d.sources.push({id:'s',title:'test',url:'file:///test',rights:'approved',accessed_at:d.market[0].observed_at,published_at:null}),/url/]
])test('data '+label,()=>{
 const data=parseJSON(json)
 mutate(data)
 assert.throws(()=>run(md,data),field)
})
test('synthetic source permissions and time',()=>{
 const d=parseJSON(json)
 const s={id:'s',title:'測試佔位',url:'https://example.invalid/',rights:'pending',published_at:null,accessed_at:d.market[0].observed_at}
 d.sources.push(s)
 Object.assign(d.market[0],{kind:'actual',verification:'verified',source_ids:['s']})
 assert.throws(()=>run(md,d),/授權/)
 s.rights='approved'
 run(md,d)
 s.published_at='2026-12-25T01:00:00Z'
 assert.throws(()=>run(md,d),/published_at/)
})
test('history and date consistency',()=>{
 const report=run()
 assert.throws(()=>checkHistory(report,{md,json}),/updated_at/)
 assert.throws(()=>checkDays([report,report]),/report_id/)
 assert.throws(()=>checkDays([report]),/昨日比較/)
 const prev={day:'2026-12-23',meta:{report_id:'daily-2026-12-23'},comparison:'沒有昨日報告'}
 assert.throws(()=>checkDays([prev,{...report,comparison:'昨日 2026-12-21'}]),/2026-12-23/)
})
test('ZIP and Finance Chat examples validate against the checked-in schemas',async()=>{
 const {execFileSync}=await import('node:child_process')
 const zip=(...args)=>execFileSync('unzip',args,{encoding:'utf8'})
 const names=zip('-Z1','CONTENT_TEMPLATE.zip').trim().split('\n')
 assert.deepEqual(names,['index.md','data.json'])
 const [text,raw]=names.map(name=>zip('-p','CONTENT_TEMPLATE.zip',name))
 const example=check(text,parseJSON(raw),'2026-12-23','daily/2026-12-23')
 checkDays([example])
 const prompt=readFileSync('CONTENT_GENERATION_PROMPT.md','utf8')
 assert(prompt.includes(text)&&prompt.includes(raw))
 for(const name of ['frontmatter','data']){
   const schema=JSON.parse(readFileSync('schemas/'+name+'.schema.json'))
   assert(prompt.includes(JSON.stringify(schema)))
 }
})
