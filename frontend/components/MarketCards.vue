<script setup>
import {fmt} from '../lib/model.js'
const {widget,data}=defineProps(['widget','data','report'])
const quotes=widget.config.quote_ids.map(id=>data.market.find(q=>q.id===id))
const status={open:'開市',closed:'休市',continuous:'連續交易',unknown:'未知'}
const units={bp:' bp',pp:' 個百分點',percent:'%',absolute:''}
</script>
<template>
<p>行情快照 · 非即時</p>
<div class="cards">
<div v-for="q in quotes" :key="q.id" class="box">
<strong>{{ q.name }}</strong>
<div class="text-xl">{{ q.value===null?'缺值':fmt(q.value)+' '+q.unit }}</div>
<div v-if="q.change!==null" :class="{up:q.change>0,down:q.change<0}">{{ q.change>0?'上漲 +':q.change<0?'下跌 ':'持平 ' }}{{ fmt(q.change) }}{{ units[q.change_unit] }}</div>
<div v-if="q.value===null||q.change===null">缺值 · {{ q.missing_reason }}</div>
<small>{{ q.baseline }} · {{ status[q.status] }}<br>報價 {{ q.observed_at||'未提供' }}<br>交易日 {{ q.trading_date||'未提供' }}<br>{{ {fictional:"虛構",verified:"已核實",missing:"缺值",unverified:"未核實"}[q.verification] }} · {{ q.source_ids.map(id=>data.sources.find(s=>s.id===id).title).join('、')||'自設情境' }}</small>
</div></div>
</template>
