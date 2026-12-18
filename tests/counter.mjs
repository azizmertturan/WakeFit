import assert from 'node:assert/strict'
import {Counter,diff} from '../assets/engine.mjs'
function pose(k,peak){
 const p=Array.from({length:33},()=>({x:.5,y:.5,visibility:1}))
 function at(i,x,y){Object.assign(p[i],{x,y})}
 at(0,.5,.19)
 for(let i=0;i<2;i++){
  let x=.4+i*.2
  at(11+i,x,.3);at(15+i,x,peak?.1:.52)
  at(23+i,x,.55);at(25+i,x,peak&&k===2?.55:.75)
  at(27+i,peak&&k===1?x+.19:peak&&k===3?.2+i*.6:x,.94)
  if(k===1&&peak)at(27+i,x+.2,.75)
 }
 return p
}
for(let k=0;k<4;k++){
 let t=0,count=0,c=new Counter(k)
 function hold(p,m=.08){for(let i=0;i<5;i++)if(c.step(p,t+=80,480,640,m))count++}
 const a=pose(k,false),b=pose(k,true)
 hold(b);hold(a);hold(a);assert.equal(count,0)
 hold(b);hold(b);assert.equal(count,0)
 hold(a);assert.equal(count,1)
 hold(b);hold(a);assert.equal(count,2)
 hold(b);hold([]);hold([]);hold([]);hold(a);assert.equal(count,2)
 c.reset();hold(a,0);hold(b,0);hold(a,0);assert.equal(count,2)
 console.log('OK',k)
}
assert.equal(diff([255,255,255,255],[0]).motion,1)
assert.equal(diff([20,20,20,255],[0]).motion,0)
