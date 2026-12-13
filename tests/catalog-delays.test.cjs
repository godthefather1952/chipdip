'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {registry,normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {plan,header}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs'),{auPlan}=require('../packages/export-engine/auv2.cjs'),{layoutPlan}=require('../packages/export-engine/layout.cjs');
const base={version:2,name:'Catalog delay',toneHz:440,inputDb:-18};
const make=(kind,value,extra={})=>({...base,modules:[{id:'time-fixture',kind,parameters:{value,mix:.5,...extra}}]});
test('A11 reserved feedback slot on new kinds only; legacy delay parameters unchanged',()=>{
 assert.deepEqual(Object.keys(registry).slice(46,49),['rotary_speaker','ping_pong_delay','feedback_delay']);
 for(const [kind,value] of [['feedback_delay',75],['ping_pong_delay',250],['rotary_speaker',1.5]]){
  const p=normalize(make(kind,value));const keys=kind==='rotary_speaker'?['value','mix']:['value','mix','feedback'];
  assert.deepEqual(Object.keys(p.modules[0].parameters),keys);
  const id='com.chipdip.a11.test';
  for(const [format,fn] of [['clap',plan],['standalone',plan],['vst3',vstPlan],['auv2',(p,id)=>auPlan(p,id,'ChDp','T007')]]){
   const q=fn(p,id);assert.deepEqual(q.params.map(v=>v.key),keys);
   const ids=parameterIds(p,format);for(const param of q.params)assert.equal(param.id,ids.find(x=>x.key===param.key).id);
   assert.equal(new Set(layoutPlan(q).controls.map(c=>c.paramId)).size,keys.length);
   assert.match(header(q),kind==='rotary_speaker'?/hasFeedback=false/:/hasFeedback=true/);
   if(kind!=='rotary_speaker'){const fb=q.params[2];assert.deepEqual([fb.min,fb.max,fb.defaultValue,fb.unit],[0,.95,.25,'ratio']);assert.match(header(q),/,17,0\.25,false\}/);}
  }
  if(kind!=='rotary_speaker'){for(const feedback of [-.01,.951,NaN,Infinity])assert.throws(()=>normalize(make(kind,value,{feedback})));assert.equal(normalize(make(kind,value,{feedback:0})).modules[0].parameters.feedback,0);}
  else assert.throws(()=>normalize(make(kind,value,{feedback:.25})));
 }
 // Owner decision: legacy `delay` keeps exactly its historical value/mix controls and fixed .25 feedback.
 assert.deepEqual(Object.keys(registry.delay.parameters),['value','mix']);
 assert.throws(()=>normalize(make('delay',75,{feedback:.25})));
 const v1={...base,version:1,modules:[{id:'time-fixture',kind:'delay',value:75}]};
 const migrated=normalize(v1);assert.deepEqual(migrated.modules[0].parameters,{value:75,mix:1});
 assert.equal(plan(v1,'com.chipdip.a11.legacy').params.length,1);
 const raw=createHash('sha256').update('time-fixture').digest().readUInt32LE(0);assert.equal(plan(migrated,'com.chipdip.a11.legacy').params[0].id,raw);
 for(const [format,fn] of [['clap',plan],['standalone',plan],['vst3',vstPlan],['auv2',(p,id)=>auPlan(p,id,'ChDp','T007')]]){const q=fn(make('delay',75),'com.chipdip.a11.legacy');assert.deepEqual(q.params.map(v=>v.key),['value','mix']);assert.match(header(q),/hasFeedback=false/);}
});
