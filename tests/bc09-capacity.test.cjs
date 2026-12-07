'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {normalize,MAX_CHAIN_PARAMETERS,parameterTotal}=require('../packages/project-engine/module-registry.cjs');
const {plan,header}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs'),{auPlan}=require('../packages/export-engine/auv2.cjs'),{layoutPlan}=require('../packages/export-engine/layout.cjs');
const p={version:2,name:'Dynamics capacity',toneHz:440,inputDb:-18,modules:Array.from({length:16},(_,i)=>({id:'capacity-'+i,kind:'studio_compressor',parameters:{value:-18}}))};
test('actual variable parameter count at the full 96 DSP budget',()=>{
 assert.equal(MAX_CHAIN_PARAMETERS,96);assert.equal(parameterTotal(p.modules),96);
 assert.equal(parameterTotal([{kind:'gain'},{kind:'parametric_bell'},{kind:'studio_compressor'},{kind:'lookahead_limiter'}]),15);
 for(const x of [plan(p,'com.chipdip.capacity.full'),vstPlan(p,'com.chipdip.capacity.full'),auPlan(p,'com.chipdip.capacity.full','ChDp','D096')]){
  assert.equal(x.params.length,96);assert.equal(new Set(x.params.map(v=>v.id)).size,96);assert.equal(layoutPlan(x).controls.length,96);assert.match(header(x),/hasDynamics=true/);
 }
 assert.throws(()=>normalize({...p,modules:[...p.modules,{id:'overflow',kind:'gain',parameters:{value:0}}]}),/98 DSP parameters; maximum 96/);
 assert.equal(Math.floor(4096/96)*96,4032);
});
