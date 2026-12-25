import {ref,watch} from 'vue'
export function useProgress(report,w,initial,valid){
  const key=['macrolab','v1',report,w.id,w.revision].join(':')
  const state=ref(initial())
  const notice=ref('')
  try{
    const raw=localStorage.getItem(key)
    if(raw!==null){
      const saved=JSON.parse(raw)
      if(!valid(saved))throw Error()
      state.value=saved
    }
  }catch{notice.value='無法讀取先前進度，仍可使用。'}
  let clearing=false
  watch(state,()=>{
    if(clearing)return
    try{localStorage.setItem(key,JSON.stringify(state.value))}
    catch{notice.value='無法保存，進度僅在本頁有效。'}
  },{deep:true,flush:'sync'})
  function reset(){
    clearing=true
    state.value=initial()
    clearing=false
    try{localStorage.removeItem(key);notice.value=''}
    catch{notice.value='無法清除瀏覽器儲存，已重置本頁。'}
  }
  return {state,notice,reset}
}
