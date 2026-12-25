const baseURL='http://127.0.0.1:1413/MacroLab/'
export default {
 testMatch:'**/*.spec.js',workers:3,
 use:{baseURL},
 projects:[
   {name:'chrome',use:{browserName:'chromium',channel:'chrome'}},
   {name:'firefox',use:{browserName:'firefox'}},
   {name:'webkit',use:{browserName:'webkit'}}
 ],
 webServer:{command:process.env.TEST_BUILT_SITE==='1'?'node scripts/serve.js':'npm run dev',url:baseURL,env:{BASE_URL:baseURL,PORT:'1413'}}
}
