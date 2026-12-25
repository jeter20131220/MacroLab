import {calculate} from "../frontend/lib/model.js"
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=new URL(process.env.BASE_URL || 'http://localhost:1313/')
assert(base.pathname.endsWith('/'))
const entry=JSON.parse(readFileSync('static/dist/.vite/manifest.json'))['frontend/main.js']
entry.defaults={}
for(const file of readdirSync('content',{recursive:true}).filter(f=>f.endsWith('/data.json'))){
  const {components}=JSON.parse(readFileSync('content/'+file))
  const key=file.split('/').slice(0,-1).join('-')
  entry.defaults[key]=Object.fromEntries(components.map(w=>[w.id,calculate(w.type,w.config)?.text]))
}
mkdirSync('data',{recursive:true})
writeFileSync('data/vite.json',JSON.stringify(entry))
const run=(cmd,...args)=>execFileSync(cmd,args,{stdio:'inherit'})
run('hugo','--config','hugo.toml','--cleanDestinationDir','--baseURL',base.href)
run('pagefind','--site','public')
for(const file of ['pagefind/pagefind.js','dist/'+entry.file,...entry.css.map(c=>'dist/'+c),'index.html','daily/index.html','search/index.html']) assert(readFileSync('public/'+file).length)
for(const file of readdirSync('public',{recursive:true}).filter(f=>f.endsWith('.html'))){
  assert(!file.startsWith("dist/"),"Vite output contains HTML from an earlier build")
  const html=readFileSync('public/'+file,'utf8')
  assert(html.includes(base.pathname+'dist/'+entry.file),file)
}
console.log('Assets and HTML verified:',base.pathname)
await import('./verify-pages.js')
