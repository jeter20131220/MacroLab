import './style.css'
const theme=document.querySelector('#theme')
theme.value=document.documentElement.dataset.theme||'system'
theme.onchange=()=>{
  document.documentElement.dataset.theme=theme.value
  try{localStorage.setItem('macrolab:theme',theme.value)}catch{}
}
const day=document.querySelector('#day')
if(day) day.onchange=()=>{if(day.value) location.assign(day.value)}
const form=document.querySelector('#search')
if(form){
  const results=document.querySelector('#results')
  let request=0
  form.onreset=()=>{request++;results.replaceChildren()}
  form.onsubmit=async e=>{
    e.preventDefault()
    const current=++request
    results.textContent='搜尋中…'
    try{
      const engine=await import(/* @vite-ignore */ form.dataset.url)
      const fields=new FormData(form)
      const tags=fields.getAll('tag')
      const response=await engine.search(fields.get('q').trim()||null,
        {filters:tags.length?{tag:{all:tags}}:{}})
      const pages=await Promise.all(response.results.map(r=>r.data()))
      if(current!==request)return
      results.replaceChildren()
      for(const {meta,url} of pages){
        if(meta.date<fields.get('from')||meta.date>(fields.get('to')||'9999')) continue
        const link=document.createElement('a')
        link.href=url
        link.className='row'
        link.textContent=meta.date+' · '+meta.title
        results.append(link)
      }
      if(!results.children.length)results.textContent='沒有符合的文章，請調整日期或標籤。'
    }catch{if(current===request)results.textContent='搜尋載入失敗，請重新整理。'}
  }
}

const article=document.querySelector('article[data-bundle]')
if(article) import('./components/registry.js').then(m=>m.mount(article))
