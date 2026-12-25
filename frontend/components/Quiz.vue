<script setup>
import {computed} from 'vue'
import {useProgress} from '../lib/storage.js'
import {correct,unique} from '../lib/model.js'
const {widget,report}=defineProps(['widget','report','data'])
const {questions}=widget.config
const multi=q=>q.type==='multiple'
const initial=()=>({submitted:false,answers:questions.map(q=>multi(q)?[]:'')})
const selected=(q,a)=>multi(q)?a:(a?[a]:[])
function valid(s){
  return typeof s?.submitted==='boolean'&&Array.isArray(s.answers)&&s.answers.length===questions.length&&questions.every((q,i)=>{
    const a=s.answers[i]
    if(multi(q)?!Array.isArray(a):typeof a!=='string')return false
    const ids=selected(q,a)
    return (!s.submitted||ids.length)&&unique(ids)&&ids.every(id=>q.options.some(o=>o.id===id))
  })
}
const {state,notice,reset}=useProgress(report,widget,initial,valid)
const complete=computed(()=>state.value.answers.every(a=>a.length>0))
const right=(q,i)=>correct(selected(q,state.value.answers[i]),q.correct_ids)
</script>
<template>
<fieldset v-for="(q,i) in questions" :key="q.id">
<legend>{{ i+1 }}. {{ q.prompt }}（{{ multi(q)?'多選':'單選' }}）</legend>
<label v-for="o in q.options" :key="o.id" class="choice">
<input :type="multi(q)?'checkbox':'radio'" :name="widget.id+'-'+i" :value="o.id" v-model="state.answers[i]" :disabled="state.submitted">{{ o.label }}
</label>
<details><summary>提示</summary>{{ q.hint }}</details>
<div aria-live="polite"><p v-if="state.submitted" class="answer">{{ right(q,i)?'答對了':'答錯了' }} · 正解為{{ q.options.filter(o=>q.correct_ids.includes(o.id)).map(o=>o.label).join('、') }}。{{ q.explanation }}</p></div>
</fieldset>
<button v-if="!state.submitted" class="cta" :disabled="!complete" @click="state.submitted=true">提交答案</button>
<button @click="reset">{{ state.submitted?'重試':'重置' }}</button>
<small role="status">{{ notice }}</small>
</template>
