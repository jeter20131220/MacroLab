<script setup>
import {computed,ref} from 'vue'
import {fields,calculate,fmt} from '../lib/model.js'
const {widget}=defineProps(['widget','data','report'])
const {config,type,id}=widget
const input=ref({...config})
const result=computed(()=>{
  try{return calculate(type,input.value)}
  catch(e){return {error:e.message}}
})
const assumptions={
 'monetary-policy':'其他條件固定，正值寬鬆、負值緊縮。力度並非利率百分點。AD：P = 200 + 10s − Y，AS：P = Y。兩軸均為假設指數，非預測。',
 'inflation-calculator':'固定年通膨，無利息。購買力 = 本金 ÷ (1 + 年通膨率 / 100)ⁿ。',
 'liquidity-simulator':'依賣價由低至高成交，未計手續費。滑價以最佳賣價為基準。',
 'return-calculator':'（情境價格 ÷ 參考價格 − 1）× 100%。不假設持倉，未計費用。'
}
</script>
<template>
<p class="muted">{{ assumptions[type] }}</p>
<div v-for="[key,label,min,max,step] of fields[type]" :key="key" class="control">
<label>{{ label }}<input type="number" v-model.number="input[key]" :min="min??0" :max="max??1e12" :step="step||'any'" :aria-invalid="!!result.error" :aria-describedby="id+'-result'"></label>
<input v-if="type==='monetary-policy'||type==='inflation-calculator'" type="range" :aria-label="label+'滑桿'" :min="min" :max="max" :step="step||'any'" v-model.number="input[key]" :disabled="!!result.error" :aria-describedby="id+'-result'">
</div>
<div class="answer" :id="id+'-result'" aria-live="polite" :class="{down:result.error}">{{ result.error||result.text }}</div>
<svg v-if="type==='monetary-policy'&&!result.error" viewBox="0 0 320 310" role="img" :aria-label="result.text">
 <g transform="translate(40 270) scale(1 -1)" fill="none" stroke="currentColor">
  <path d="M0 250V0H250"/>
  <path d="M0 0L250 250" stroke-width="2"/>
  <path d="M0 200L200 0" stroke-dasharray="4 4"/>
  <line x1="0" :y1="result.intercept" :x2="result.intercept" y2="0" stroke="var(--blue)" stroke-width="3"/>
  <circle cx="100" cy="100" r="7"/><circle :cx="result.equilibrium" :cy="result.equilibrium" r="4" fill="var(--blue)"/>
 </g>
 <g fill="currentColor" font-size="13"><text x="8" y="24">250</text><text x="12" y="52">P</text><text x="28" y="286">0</text><text x="258" y="286">250 Y</text><text x="250" y="20">AS</text><text x="48" :y="265-result.intercept">AD</text></g>
</svg>
<p v-if="type==='monetary-policy'">○ 基準 (100, 100) · ● 新均衡 · 虛線為基準需求</p>
<table v-if="config.asks"><thead><tr><th>賣價</th><th>供給</th><th>成交量</th></tr></thead>
<tbody><tr v-for="(level,i) in config.asks" :key="level.price"><td>{{ fmt(level.price) }}</td><td>{{ level.quantity }}</td><td>{{ result.trades?.[i]??'—' }}</td></tr></tbody></table>
<button @click="input={...config}">重置</button>
</template>
