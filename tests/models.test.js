import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {policy,liquidity,inflation,returns,validateWidget,correct} from '../frontend/lib/model.js'
const data=JSON.parse(readFileSync('content/lab/showcase/data.json'))
const asks=[{price:100,quantity:2},{price:110,quantity:2}]
test('AD and AS intersect inside the domain at every half step',()=>{
 for(let s=-5;s<=5;s+=.5){
  const {intercept,equilibrium}=policy(s)
  assert.equal(equilibrium,100+5*s)
  assert.equal(intercept-equilibrium,equilibrium)
  assert(intercept<=250&&intercept>0)
 }
 for(const x of [-6,5.1,.1,null,undefined,'',NaN,Infinity])assert.throws(()=>policy(x))
})
test('inflation precision, bounds and deflation',()=>{
 assert.equal(inflation(100000,3,10).toFixed(2),'74409.39')
 assert.equal(inflation(100,3,0),100)
 assert.equal(inflation(0,100,100),0)
 assert.equal(inflation(100,-20,1),125)
 assert.equal(inflation(1e12,100,100),1e12/2**100)
 for(const a of [[-1,0,0],[1e12+1,0,0],[1,-21,1],[1,101,1],[1,0,-1],[1,0,.1],[1,0,101],[null,0,0],[Infinity,0,0]])assert.throws(()=>inflation(...a))
})
test('returns and finite results',()=>{
 assert.equal(returns(100,120).toFixed(2),'20.00')
 assert.equal(returns(100,0),-100)
 assert.equal(returns(1e12,1e12),0)
 for(const a of [[0,0],[-1,0],[1,-1],[NaN,1],[1,1e13],[Number.MIN_VALUE,1]])assert.throws(()=>returns(...a))
})
test('price priority and partial fills',()=>{
 const r=liquidity(asks,3)
 assert.deepEqual(r.trades,[2,1])
 assert.equal(r.avg,310/3)
 assert.equal(r.slippage.toFixed(2),'3.33')
 assert.equal(liquidity(asks,5).remaining,1)
 assert.equal(liquidity(asks,4).remaining,0)
 assert.equal(liquidity(asks,.5).cost,50)
 const book=Array.from({length:100},(_,i)=>({price:i+1,quantity:1}))
 assert.equal(liquidity(book,1e12).filled,100)
 for(const a of [[],book.concat(asks),asks.toReversed(),[asks[0],asks[0]],[{price:0,quantity:1}],[{price:1,quantity:Infinity}]])assert.throws(()=>liquidity(a,1))
 for(const n of [0,-1,null,NaN,1e13])assert.throws(()=>liquidity(asks,n))
})
test('multi choice requires an exact set',()=>{
 assert(correct(['b','a'],['a','b']))
 for(const ids of [[],['a'],['a','a'],['a','b','c']])assert(!correct(ids,['a','b']))
})
test('all examples including one node and fictional empty sources',()=>{
 for(const w of data.components)validateWidget(w,data)
})
for(const [name,id,change] of [
 ['cycle','causal-flow',c=>c.edges.push({from:'n2',to:'n0'})],
 ['dangling','causal-flow',c=>c.edges[0].to='absent'],
 ['empty edges','causal-flow',c=>c.edges=[]],
 ['single self loop','solo',c=>c.edges=[{from:'x',to:'x'}]],
 ['wrong answer','quiz',c=>c.questions[0].correct_ids=['x']],
 ['multiple no distractor','quiz',c=>c.questions[1].correct_ids=['a','b','c']],
 ['wrong boolean','quiz',c=>c.questions[2].options[0].id='yes'],
 ['duplicate checklist','checklist',c=>c.items.push(c.items[0])],
 ['duplicate quote','market-cards',c=>c.quote_ids[1]='q0'],
 ['missing quote','market-cards',c=>c.quote_ids[0]='x'],
 ['time order','line',c=>c.series[0].points.reverse()],
 ['NaN','line',c=>c.series[0].points[0].y=NaN],
 ['missing source','line',c=>c.series[0].kind='actual'],
 ['point limit','bar',c=>c.series[0].points=Array(5001).fill(null)],
 ['series limit','bar',c=>c.series=Array(9).fill(null)]
])test('reject '+name,()=>{
 const w=structuredClone(data.components.find(w=>w.id===id))
 change(w.config)
 assert.throws(()=>validateWidget(w,data))
})
test('decimal order quantities leave no phantom remainder',()=>{
 const r=liquidity([{price:1,quantity:.1},{price:2,quantity:.7}],.8)
 assert.equal(r.remaining,0)
 assert.equal(r.filled,.8)
 assert.deepEqual(r.trades,[.1,.7])
})
