import {readdirSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {isDeepStrictEqual} from 'node:util'
import {check,readMeta} from './rules.js'
import {parseJSON,ensure} from './schema.js'
import {pathToFileURL} from 'node:url'

function read(path){
  try{return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path))}
  catch(e){throw Error(path+' / — '+e.message)}
}
export function checkHistory(current,prior){
  const {meta:m,data}=current
  const old=readMeta(prior.md).meta
  const past=old.corrections||[],notes=m.corrections||[]
  ensure(m.report_id===old.report_id,'index.md','/report_id','不可變更既有報告 ID')
  ensure(Date.parse(m.updated_at)>Date.parse(old.updated_at),'index.md','/updated_at','更正須晚於既有版本')
  ensure(notes.length>past.length&&isDeepStrictEqual(notes.slice(0,past.length),past)&&
    Date.parse(notes.at(-1).at)>Date.parse(old.updated_at),'index.md','/corrections','請保留歷史並新增本次更正')
  const previous=parseJSON(prior.json)
  for(const [i,w] of data.components.entries()){
    const oldWidget=previous.components.find(v=>v.id===w.id)
    if(!oldWidget)continue
    const changed=['quiz','checklist'].includes(w.type)&&!isDeepStrictEqual(w.config,oldWidget.config)
    ensure(w.revision>=oldWidget.revision+Number(changed),'data.json','/components/'+i+'/revision','版本不可倒退，題目或清單變動須提高版本')
  }
}
export function checkDays(reports){
  const byDate=new Map(),ids=new Set()
  for(const r of reports){
    const file=r.dir+'/index.md'
    ensure(!ids.has(r.meta.report_id),file,'/report_id','全站報告 ID 重複')
    ids.add(r.meta.report_id)
    if(!r.day)continue
    ensure(!byDate.has(r.day),file,'/date','重複報告日')
    byDate.set(r.day,r)
  }
  for(const {day,comparison,dir} of byDate.values()){
    const yesterday=new Date(Date.parse(day)-86400000).toISOString().slice(0,10)
    const previous=byDate.get(yesterday)
    const missing=/(?:缺少|沒有|無|未提供|缺乏|查無|找不到)(?:昨日|前一日|昨天)(?:的)?(?:報告|晨報|資料)/.test(comparison)
    const file=dir+'/index.md'
    const exists=previous&&!previous.meta.draft
    ensure(exists?!missing:missing,file,'/body/昨日比較',exists?'已有 '+yesterday+' 晨報，請實際比較':'請明示「沒有昨日報告」')
    for(const match of comparison.matchAll(/(?:昨日|對照|相較|相比|\.\.\/)\s*[(（]?([0-9]{4}-\d\d-\d\d)/g))
      ensure(match[1]===yesterday,file,'/body/昨日比較','應參照 '+yesterday)
  }
}
export function validate(root='content',history=true){
  const reports=[],dirs=new Set(),errors=[]
  for(const item of readdirSync(root,{recursive:true,withFileTypes:true})){
    const path=(item.parentPath||item.path)+'/'+item.name
    const rel=path.slice(root.length+1)
    if(item.name==='.DS_Store')continue
    if(item.isSymbolicLink()){errors.push(path+' / 禁止符號連結');continue}
    if(item.isDirectory()){
      if(rel.split('/').length===2)dirs.add(rel)
      continue
    }
    if(/^([^/]+)\/_index\.md$/.test(rel))continue
    if(!/^[^/]+\/[^/]+\/(index\.md|data\.json)$/.test(rel)){
      errors.push(path+' / 路徑應為 section/slug/{index.md,data.json}')
    }
  }
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore']})
  const base=process.env.VALIDATE_BASE||'HEAD'
  if(base!=='HEAD'&&!/^[0-9a-f]{40}$/.test(base))throw Error('Invalid VALIDATE_BASE')
  let changed=new Set()
  if(history){
    const tracked=git('diff','--no-renames','--diff-filter=MD','--name-only','-z',base,'--',root).split('\0').filter(Boolean)
    changed=new Set(tracked.map(f=>f.slice(0,f.lastIndexOf('/'))))
    for(const path of changed)if(path.startsWith(root+'/daily/')&&!dirs.has(path.slice(root.length+1)))errors.push(path+' / 不可刪除既有晨報')
  }
  for(const rel of dirs){
    const dir=root+'/'+rel
    try{
      const [section,slug]=rel.split('/')
      ensure(['daily','lab','assets-research','learn'].includes(section),dir+'/index.md','/section','未知內容區域')
      const raw=read(dir+'/index.md'),json=read(dir+'/data.json')
      const report=check(raw,parseJSON(json),section==='daily'?slug:null,rel)
      if(changed.has(dir))checkHistory(report,{md:git('show',base+':'+dir+'/index.md'),json:git('show',base+':'+dir+'/data.json')})
      reports.push({...report,dir})
    }catch(e){errors.push(e.message.split('\n').map(line=>line.startsWith(dir+'/')?line:dir+'/'+line).join('\n'))}
  }
  if(!errors.length)checkDays(reports)
  if(errors.length)throw Error(errors.join('\n'))
  return reports
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log('驗證通過：'+validate().length+' 篇')}
  catch(e){console.error(e.message);process.exitCode=1}
}
