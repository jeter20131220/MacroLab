import Ajv from 'ajv/dist/2020.js'
import formats from 'ajv-formats'
import {parseTree,printParseErrorCode} from 'jsonc-parser'
import {readFileSync} from 'node:fs'

export function ensure(ok,file,path,reason){
  if(!ok)throw Error(file+' '+(path||'/')+' — '+reason)
}
export function parseJSON(raw){
  const errors=[]
  const tree=parseTree(raw,errors,{disallowComments:true,allowTrailingComma:false})
  if(errors.length){
    const e=errors[0]
    ensure(false,'data.json','line '+raw.slice(0,e.offset).split('\n').length,printParseErrorCode(e.error))
  }
  function visit(node,path){
    if(node.type==='object'){
      const seen=new Set()
      for(const {children:[key,value]} of node.children){
        const next=path+'/'+key.value
        ensure(!seen.has(key.value),'data.json',next,'重複 JSON key')
        seen.add(key.value)
        visit(value,next)
      }
    }else if(node.type==='array')node.children.forEach((v,i)=>visit(v,path+'/'+i))
    else if(node.type==='number')ensure(Number.isFinite(node.value),'data.json',path,'非有限數值')
  }
  visit(tree,'')
  return JSON.parse(raw)
}
const ajv=formats(new Ajv({allErrors:true,discriminator:true}))
function compile(name,file){
  const schema=JSON.parse(readFileSync(new URL('../schemas/'+name+'.schema.json',import.meta.url)))
  // 保持磁碟上的 schema 為標準 oneOf，執行時依 type 限縮錯誤至對應分支。
  if(schema.$defs)schema.$defs.component.discriminator={propertyName:'type'}
  const validate=ajv.compile(schema)
  return input=>{
    if(validate(input))return
    throw Error(validate.errors.map(e=>{
      const key=e.params.missingProperty||e.params.additionalProperty||e.params.tag
      return file+' '+(e.instancePath||'/')+(key?'/'+key:'')+' — '+e.message
    }).join('\n'))
  }
}
export const frontSchema=compile('frontmatter','index.md')
export const dataSchema=compile('data','data.json')
