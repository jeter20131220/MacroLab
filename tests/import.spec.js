import {test,expect} from '@playwright/test'
import {readdirSync,readFileSync} from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
const days=readdirSync('content/daily').filter(d=>/^2026-12-2[345]$/.test(d)).sort()
const read=(day,f)=>readFileSync('content/daily/'+day+'/'+f,'utf8')
test('daily archive, previous and next links',async({page})=>{
 await page.goto('daily/')
 expect((await page.locator('#day option').allTextContents()).filter(d=>days.includes(d))).toEqual(days.toReversed())
 for(const [i,day] of days.entries()){
   await page.goto('daily/'+day+'/')
   for(const [dir,date] of [['上一篇',days[i-1]],['下一篇',days[i+1]]]){
     const link=page.locator('main a').filter({hasText:dir})
     if(date)await expect(link).toHaveAttribute('href','/MacroLab/daily/'+date+'/')

   }
   await expect(page.locator('article')).toContainText(i?days[i-1]:'沒有昨日報告')
 }
})
for(const day of days)test(day+' two file import',async({page})=>{
 const data=JSON.parse(read(day,'data.json'))
 const title=read(day,'index.md').match(/^title: (.*)$/m)[1]
 const tag=read(day,'index.md').match(/tags: \[([^,]+)/)[1]
 await page.goto('search/')
 await page.fill('[name=q]',title.slice(0,4))
 for(const t of [tag,'利率'])await page.check('[value="'+t+'"]')
 for(const name of ['from','to'])await page.fill('[name='+name+']',day)
 await page.click('form .cta')
 const result=page.locator('#results a')
 await expect(result).toHaveText(day+' · '+title)
 await result.click()
 await expect(page.locator('.mount[data-v-app]')).toHaveCount(9)
 await expect(page.locator('.fallback:visible')).toHaveCount(0)
 await expect(page.locator('.chart canvas')).toBeVisible()
 for(const [width,height] of [[375,812],[768,1024],[1024,768],[1440,900]]){
   await page.setViewportSize({width,height})
   for(const theme of ['dark','light']){
     await page.selectOption('#theme',theme)
     expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
   }
 }
 const input=page.locator('#monetary-policy input[type=number]')
 await expect(input).toHaveValue(String(data.components.find(w=>w.type==='monetary-policy').config.initial))
 await input.fill('1')
 await expect(page.locator('#monetary-policy .answer')).toContainText('105.00')
 const q=data.components.find(w=>w.type==='quiz').config.questions[0]
 await page.check('#practice input[value="'+q.correct_ids[0]+'"]')
 await page.click('#practice .cta')
 await expect(page.locator('#practice .answer')).toContainText('答對了')
})
test('intersection excludes articles with only one matching tag',async({page})=>{
 await page.goto('search/')
 await page.check('[value=CPI]')
 await page.check('[value=PMI]')
 await page.click('form .cta')
 await expect(page.locator('#results')).toContainText('沒有符合')
})
for(const path of ['./','daily/','search/','lab/showcase/',...days.map(d=>'daily/'+d+'/')]){
 test('axe '+path,async({page})=>{
   await page.goto(path)
   if(await page.locator('article').count())await expect(page.locator('canvas').first()).toBeVisible()
   for(const theme of ['light','dark']){
     await page.selectOption('#theme',theme)
     const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
     expect(result.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary])).toEqual([])
   }
 })
}
