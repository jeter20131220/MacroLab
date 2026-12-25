import {test,expect} from '@playwright/test'
import {readdirSync,readFileSync} from 'node:fs'
test('Pages assets, archive links, JSON, dynamic imports and 404',async({page,request,baseURL})=>{
 const prefix=new URL(baseURL).pathname
 const failures=[],assets=new Set()
 page.on('pageerror',e=>failures.push(e.message))
 page.on('response',r=>{
   const u=new URL(r.url())
   if(r.status()>=400||!u.pathname.startsWith(prefix))failures.push(r.url())
   assets.add(u.pathname)
 })
 for(const path of ['tags/','categories/','tags/cpi/','daily/','lab/showcase/']){
   expect((await page.goto(path)).status()).toBe(200)
 }
 await expect(page.locator('.chart canvas').first()).toBeVisible()
 expect([...assets].some(p=>p.includes('/MarketChart-'))).toBeTruthy()
 expect([...assets].some(p=>p.includes('/zrender-'))).toBeTruthy()
 const icon=await page.locator('link[rel=icon]').getAttribute('href')
 expect(icon).toBe(prefix+'mark.svg')
 expect((await request.get(new URL(icon,baseURL).href)).headers()['content-type']).toContain('image/svg+xml')
 for(const file of readdirSync('public',{recursive:true}).filter(p=>p.endsWith('/data.json'))){
   const res=await request.get(new URL(file,baseURL).href)
   expect(res.ok()).toBeTruthy()
   expect(await res.json()).toEqual(JSON.parse(readFileSync('content/'+file)))
 }
 expect(failures).toEqual([])
 const missing=await page.goto('not-a-real-report/')
 expect(missing.status()).toBe(404)
 await page.locator('main a').click()
 await expect(page).toHaveURL(baseURL+'daily/')
})
