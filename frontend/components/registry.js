import {createApp} from 'vue'
import {validateWidget} from '../lib/model.js'

const calculator=()=>import('./Calculator.vue')
const registry={
  'market-cards':()=>import('./MarketCards.vue'),
  'market-chart':()=>import('./MarketChart.vue'),
  'monetary-policy':calculator,
  'inflation-calculator':calculator,
  'liquidity-simulator':calculator,
  'return-calculator':calculator,
  quiz:()=>import('./Quiz.vue'),
  'causal-flow':()=>import('./CausalFlow.vue'),
  checklist:()=>import('./Checklist.vue')
}
export function mount(article){
  const data=JSON.parse(article.dataset.bundle)
  article.querySelectorAll('.widget').forEach(async section=>{
    const widget=data.components.find(w=>w.id===section.id)
    const target=section.querySelector('.mount')
    const fallback=section.querySelector('.fallback')
    const fail=()=>{
      fallback.hidden=false
      target.hidden=true
      const warning=document.createElement('p')
      warning.setAttribute('role','alert')
      warning.textContent='互動載入失敗，以下提供靜態內容。'
      section.prepend(warning)
    }
    try{
      if(!Object.hasOwn(registry,widget.type))throw Error()
      validateWidget(widget,data)
      const module=await registry[widget.type]()
      const app=createApp(module.default,{widget,data,report:article.dataset.report})
      app.config.errorHandler=fail
      app.mount(target)
      if(!target.hidden)fallback.hidden=true
      window.addEventListener('pagehide',event=>{if(!event.persisted)app.unmount()})
    }catch{fail()}
  })
}
