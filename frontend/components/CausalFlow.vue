<script setup>
import {ref} from 'vue'
const {widget}=defineProps(['widget','data','report'])
const {nodes,edges}=widget.config
const focus=ref('')
const name=id=>nodes.find(n=>n.id===id).label
</script>
<template>
<p>選取節點查看相關條件。教學假設不代表必然因果。</p>
<button v-for="node in nodes" :key="node.id" :aria-pressed="focus===node.id" @click="focus=focus===node.id?'':node.id">{{ node.label }}</button>
<div aria-live="polite">
<p v-if="!edges.length">單一節點，無因果連線。</p>
<div class="chain" v-for="(e,i) in edges.filter(e=>!focus||[e.from,e.to].includes(focus))" :key="i">
<b>{{ name(e.from) }}</b><span>{{ e.label }}<svg viewBox="0 0 100 12" aria-hidden="true"><path d="M1 6H98L90 1M98 6L90 11" stroke="currentColor" fill="none" stroke-width="2"/></svg></span><b>{{ name(e.to) }}</b>
</div></div>
<button v-if="focus" @click="focus=''">重置</button>
</template>
