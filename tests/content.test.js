import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {check} from '../scripts/rules.js'
const read=p=>readFileSync(p,'utf8')
const dir='content/daily/2026-12-24/'
const md=read(dir+'index.md')
const data=JSON.parse(read(dir+'data.json'))
const validate=(m,d)=>check(m,d,'2026-12-24')
test('daily bundle',()=>validate(md,data))
for(const [label,change] of Object.entries({
 version:d=>d.schema_version='2',
 unknown:d=>d.components[0].type='script',
 duplicate:d=>d.market.push(d.market[0]),
 coverage:d=>d.market.pop(),
 source:d=>d.market[0].source_ids=['missing'],
 url:d=>d.sources.push({id:'x',url:'javascript:void(0)'})
}))test(label,()=>{const d=structuredClone(data);change(d);assert.throws(()=>validate(md,d))})
for(const extra of ['<script>','{{< bad >}}','{{< widget id="practice" >}}'])test(extra,()=>assert.throws(()=>validate(md+extra,data)))
test('archive navigation and draft exclusion',t=>{
 const temp=mkdtempSync(tmpdir()+'/macro-')
 t.after(()=>rmSync(temp,{recursive:true,force:true}))
 for(const day of ['22','23','24']){
   const path=temp+'/content/daily/2026-12-'+day
   mkdirSync(path,{recursive:true})
   writeFileSync(path+'/index.md',md.replaceAll('2026-12-24','2026-12-'+day).replace('draft: false','draft: '+(day==='23')))
   writeFileSync(path+'/data.json',JSON.stringify(data))
 }
 writeFileSync(temp+'/config.toml',read('hugo.toml')+'\n[params]\nfixture=true\n')
 execFileSync('hugo',['--config',temp+'/config.toml','-c',temp+'/content','-d',temp+'/out','-b','http://localhost/test/'])
 const page=d=>temp+'/out/daily/2026-12-'+d+'/index.html'
 assert(!existsSync(page('23')))
 assert.match(read(page('22')),/24\/">下一篇/)
 assert.match(read(page('24')),/22\/">← 上一篇/)
})
test('text and change colors AA',()=>{
 const css=read('frontend/style.css')
 function luminance(hex){
  return hex.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
 }
 for(const [rule] of css.matchAll(/--bg:[^}]+/g)){
  const values=Object.fromEntries([...rule.matchAll(/--(\w+):#(\w+)/g)].map(([,k,v])=>[k,luminance(v.length===3?v+v:v)]))
  for(const bg of [values.bg,values.paper])for(const key of ['ink','blue','up','down','sub']){
   const ratio=(bg+.05)/(values[key]+.05)
   assert(Math.max(ratio,1/ratio)>=4.5,key)
  }
 }
})
