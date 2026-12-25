<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import {use,init} from 'echarts/core'
import {LineChart,BarChart} from 'echarts/charts'
import {GridComponent,TooltipComponent,LegendComponent,DataZoomComponent} from 'echarts/components'
import {CanvasRenderer} from 'echarts/renderers'
import {fmt} from '../lib/model.js'
use([LineChart,BarChart,GridComponent,TooltipComponent,LegendComponent,DataZoomComponent,CanvasRenderer])
const {widget}=defineProps(['widget','report','data'])
const c=widget.config
const host=ref(null)
const hidden=ref([])
const times=[...new Set(c.series.flatMap(s=>s.points.map(p=>p.x)))].sort((a,b)=>Date.parse(a)-Date.parse(b))
const series=c.series.map((s,i)=>{
 const map=new Map(s.points.map(p=>[p.x,p.y]))
 return {id:String(i),name:s.name+(s.kind==='fictional'?'（虛構）':''),type:c.mode,connectNulls:false,data:times.map(t=>map.get(t)??null)}
})
let chart,resize,theme
const media=matchMedia('(prefers-color-scheme: dark)')
function render(reset=false){
 if(reset===true)hidden.value=[]
 const style=getComputedStyle(host.value)
 const token=k=>style.getPropertyValue('--'+k).trim()
 const color=token('ink')
 chart.setOption({
  animation:false,color:['blue','up','down'].map(token).concat(['#b57916','#9774ce','#168a9e','#bb6c9d','#888888']),
  textStyle:{color},legend:{type:'scroll',selectedMode:false,textStyle:{color}},
  tooltip:{trigger:'axis',renderMode:'richText',confine:true},
  grid:{top:50,left:12,right:20,bottom:c.zoom?75:32,containLabel:true},
  xAxis:{type:'category',data:times,axisLabel:{color,hideOverlap:true,formatter:x=>x.slice(5,16).replace('T',' ')}},
  yAxis:{type:'value',scale:true,axisLabel:{color},splitLine:{lineStyle:{color:token('line')}}},
  dataZoom:c.zoom?[{type:'slider',textStyle:{color}},{type:'inside'}]:[],series
 },reset===true)
}
onMounted(()=>{
 chart=init(host.value)
 render()
 resize=new ResizeObserver(()=>chart.resize())
 resize.observe(host.value)
 theme=new MutationObserver(()=>render())
 theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
 media.addEventListener('change',render)
})
onBeforeUnmount(()=>{
 resize?.disconnect()
 theme?.disconnect()
 media.removeEventListener('change',render)
 chart?.dispose()
})
function toggle(name){
 chart.dispatchAction({type:'legendToggleSelect',name})
 hidden.value=hidden.value.includes(name)?hidden.value.filter(n=>n!==name):[...hidden.value,name]
}
function zoom(){
 chart.dispatchAction({type:'dataZoom',start:25,end:75})
}
</script>
<template>
<p>{{ c.series.some(s=>s.kind==="fictional")?"含虛構資料":"歷史資料" }} · {{ c.unit }} · 缺值不補零</p>
<div aria-label="圖例" role="group">
<button v-for="(s,i) in series" :key="i" :aria-pressed="!hidden.includes(s.name)" @click="toggle(s.name)">{{ hidden.includes(s.name)?'顯示':'隱藏' }} {{ s.name }}</button>
</div>
<div ref="host" class="chart" role="img" :aria-label="widget.title+'，完整數值見下表'"></div>
<button v-if="c.zoom" @click="zoom">放大中段</button><button @click="render(true)">重置</button>
<details><summary>查看完整資料表</summary>
<div class="scroll" tabindex="0"><table><thead><tr><th>序列</th><th>時間</th><th>{{ c.unit }}</th></tr></thead>
<tbody><template v-for="(s,i) in c.series" :key="i"><tr v-for="p in s.points" :key="p.x"><td>{{ series[i].name }}</td><td>{{ p.x }}</td><td>{{ p.y===null?'缺值':fmt(p.y) }}</td></tr></template></tbody></table></div></details>
</template>
