import assert from 'node:assert/strict'
import {validate} from './validate.js'

// Initial publication is limited to the reviewed fictional data contract.
for(const {dir,data,meta} of validate()){
  assert(!meta.draft,dir+' 草稿不可隨公開倉庫發布')
  assert(data.market.every(q=>q.kind==='fictional'&&q.verification==='fictional'),dir+' 含非虛構行情')
  assert(data.components.every(w=>w.type!=='market-chart'||w.config.series.every(s=>s.kind==='fictional')),dir+' 含非虛構序列')
}
console.log('Fictional quote and series checks passed. Editorial review is still required.')
