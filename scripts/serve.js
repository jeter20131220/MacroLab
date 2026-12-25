import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
const port=Number(process.env.PORT||1313)
const prefix=new URL(process.env.BASE_URL || 'http://localhost:1313/').pathname
const types={'.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'}
createServer(async(req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve('public',path.slice(prefix.length)+(path.endsWith('/')?'index.html':''))
    if(!path.startsWith(prefix)||!file.startsWith(resolve('public')+sep)) throw Error()
    const body=await readFile(file)
    res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream')
    res.end(body)
  }catch{res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'}).end(await readFile('public/404.html').catch(()=>''))}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+prefix))
