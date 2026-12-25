import assert from 'node:assert/strict'
import {lstatSync,readFileSync,readdirSync} from 'node:fs'
import {readMeta} from './rules.js'

const base=new URL(process.env.BASE_URL||'http://localhost:1313/')
assert(base.pathname.endsWith('/'),'BASE_URL must end with /')
const files=new Set()
for(const path of readdirSync('public',{recursive:true})){
  const info=lstatSync('public/'+path)
  assert(!info.isSymbolicLink(),'Symlink: '+path)
  if(info.isDirectory())continue
  assert(info.isFile()&&info.nlink===1,'Invalid Pages file: '+path)
  if(path.startsWith('dist/.vite/'))continue
  assert(!/(^|\/)\.|(^|\/)CNAME$|\.(pem|key|map|md|zip)$/i.test(path),'Unexpected public file: '+path)
  files.add(path.normalize())
}
function required(file,origin='output'){
  assert(files.has(file.normalize()),origin+' → missing '+file)
  assert(lstatSync('public/'+file).size>0,'Empty '+file)
}
function local(url,file,external=false){
  const target=new URL(url,new URL(file,base))
  if(external&&target.origin!==base.origin&&/^https?:$/.test(target.protocol))return
  assert(target.origin===base.origin&&target.pathname.startsWith(base.pathname),file+' → outside base path: '+url)
  const path=decodeURIComponent(target.pathname.slice(base.pathname.length))
  required(path+(target.pathname.endsWith('/')?'index.html':''),file)
}
for(const path of ['index.html','404.html','mark.svg','pagefind/pagefind.js','pagefind/pagefind-entry.json'])required(path)
const manifest=JSON.parse(readFileSync('static/dist/.vite/manifest.json'))
for(const entry of Object.values(manifest)){
  for(const path of [entry.file,...entry.css||[],...entry.assets||[]])required('dist/'+path)
  for(const key of [...entry.imports||[],...entry.dynamicImports||[]])assert(Object.hasOwn(manifest,key),'Missing chunk '+key)
}
let pages=0
for(const file of files){
  if(file.endsWith('.html')){
    const html=readFileSync('public/'+file,'utf8')
    pages++
    for(const [,tag,url] of html.matchAll(/<([a-z0-9]+)\b[^>]*?\s(?:href|src|data-url)="([^"]+)"/gi))
      local(url.replaceAll('&amp;','&'),file,tag==='a')
  }
  if(file.endsWith('.css')){
    const css=readFileSync('public/'+file,'utf8')
    for(const [,url] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g))if(!url.startsWith('data:'))local(url,file)
  }
}
let count=0
for(const path of readdirSync('content',{recursive:true}).filter(p=>p.endsWith('/data.json'))){
  const dir=path.slice(0,-9)
  const {meta}=readMeta(readFileSync('content/'+dir+'index.md','utf8'))
  if(meta.draft||Date.parse(meta.date)>Date.now()){
    assert(!files.has(path)&&!files.has(dir+'index.html'),'Unpublished bundle leaked: '+path)
    continue
  }
  required(dir+'index.html')
  required(path)
  assert.deepEqual(JSON.parse(readFileSync('public/'+path)),JSON.parse(readFileSync('content/'+path)),path)
  count++
}
const index=JSON.parse(readFileSync('public/pagefind/pagefind-entry.json'))
assert.equal(Object.values(index.languages).reduce((n,l)=>n+l.page_count,0),count,'Pagefind count mismatch')
console.log('Pages verified:',base.pathname,pages,'HTML,',count,'bundles,',files.size,'files')
