import {test,expect} from '@playwright/test'
const article='daily/2026-12-24/'
for(const [width,height] of [[375,812],[768,1024],[1024,768],[1440,900]]){
 test('layout '+width,async({page})=>{
  await page.setViewportSize({width,height})
  for(const path of ['./','daily/',article,'learn/','assets-research/','lab/','quiz/','search/']){
    expect((await page.goto(path)).ok()).toBeTruthy()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBeLessThanOrEqual(width)
    if(path===article){
      await expect(page.locator('article > h2')).toHaveCount(10)
      await expect(page.locator('#quotes tbody tr')).toHaveCount(15)
    }
  }
  if(width===375){
    await page.locator('header summary').press('Enter')
    await page.locator('header nav a').first().press('Enter')
    await expect(page.locator('.hero')).toBeVisible()
  }
 })
}
test('theme',async({page})=>{
 await page.emulateMedia({colorScheme:'dark'})
 await page.goto('./')
 await expect(page.locator('body')).toHaveCSS('background-color','rgb(16, 23, 34)')
 await page.selectOption('#theme','light')
 await page.reload()
 await expect(page.locator('body')).toHaveCSS('background-color','rgb(245, 247, 250)')
 await page.selectOption('#theme','dark')
 await expect(page.locator('body')).toHaveCSS('background-color','rgb(16, 23, 34)')
})
test('storage denied',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error()}}))
 await page.goto(article)
 await page.selectOption('#theme','dark')
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
})
test('search',async({page})=>{
 await page.goto('search/')
 await page.fill('[name=q]','購買力')
 await page.check('[value=CPI]')
 await page.check('[value=利率]')
 await page.fill('[name=to]','2026-12-24')
 await page.fill('[name=from]','2026-12-24')
 await page.click('form .cta')
 await expect(page.locator('#results a')).toHaveAttribute('href',/\/MacroLab\/daily\/2026-12-24\//)
 await page.fill('[name=from]','2026-12-25')
 await page.click('form .cta')
 await expect(page.locator('#results')).toContainText('沒有符合')
 await page.click('[type=reset]')
 await expect(page.locator('#results')).toBeEmpty()
})
test('static reading',async({browser,baseURL})=>{
 const page=await browser.newPage({javaScriptEnabled:false,baseURL})
 await page.goto('quiz/')
 await page.click('main a[href$="2026-12-24/#practice"]')
 await page.locator('#practice summary').last().press('Enter')
 await expect(page.getByText(/答案 A/)).toBeVisible()
 await page.close()
})
test('touch archive and learning links',async({browser,baseURL})=>{
 const page=await browser.newPage({baseURL,hasTouch:true,isMobile:browser.browserType().name()!=='firefox',viewport:{width:375,height:812}})
 await page.goto('./')
 await page.tap('header summary')
 await page.tap('header nav a[href$="/daily/"]')
 await page.selectOption('#day',{label:'2026-12-24'})
 await expect(page.locator('#quotes')).toBeAttached()
 await page.goto('lab/')
 await page.tap('main a[href$="2026-12-24/#power"]')
 await expect(page.locator('#power')).toBeInViewport()
 await page.goto('learn/')
 await page.locator('main a').first().tap()
 await expect(page.locator('article')).toBeVisible()
 await page.close()
})
