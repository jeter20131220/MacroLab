<script setup>
import {useProgress} from '../lib/storage.js'
import {unique} from '../lib/model.js'
const {widget,report}=defineProps(['widget','report','data'])
const {items}=widget.config
const {state,notice,reset}=useProgress(report,widget,()=>[],a=>Array.isArray(a)&&unique(a)&&a.every(id=>items.some(i=>i.id===id)))
</script>
<template>
<p aria-live="polite">已完成 {{ state.length }} / {{ items.length }}</p>
<progress :max="items.length" :value="state.length" aria-label="完成進度"></progress>
<label class="choice" v-for="item in items" :key="item.id"><input type="checkbox" v-model="state" :value="item.id">{{ item.label }}</label>
<button @click="reset">重置</button><small role="status">{{ notice }}</small>
</template>
