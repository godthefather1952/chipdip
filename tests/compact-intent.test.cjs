'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {expandCompactIntent,createCompactProposalEngine}=require('../packages/ai-engine/compact-intent.cjs');
const {translateProposal}=require('../packages/ai-engine/translator.cjs');
const q={name:'Vocal',toneHz:440,inputDb:-18,stages:[{module:'gain',parameters:{value:-6}},{module:'studio_compressor',parameters:{ratio:3}}],theme:'vintage',controls:[{stage:0,parameter:'value',type:'knob'},{stage:1,parameter:'ratio',type:'slider'}]};
test('compact intent expands deterministically with exact sound and canonical bindings',()=>{
 const raw=JSON.stringify(q),draft=expandCompactIntent(raw);
 assert.equal(draft,expandCompactIntent(raw));assert.ok(raw.length<draft.length);
 const tx=translateProposal(draft,{base:null,baseRevision:null});assert.equal(tx.project.modules[0].parameters.value,-6);assert.equal(tx.project.modules[1].parameters.ratio,3);assert.equal(tx.project.modules[1].parameters.value,-18);assert.deepEqual(tx.project.layout.controls.map(c=>c.moduleId),['stage_1','stage_2']);assert.equal(tx.project.layout.background,'#33281f');
});
test('compact input refuses invalid fields, unknown kinds, ranges, and duplicate bindings',()=>{
 for(const edit of [x=>x.code='bad',x=>x.stages[0].module='unknown',x=>x.stages[0].parameters.value=99,x=>x.controls[0].stage=2,x=>x.controls.push(x.controls[0]),x=>x.theme='__proto__']){const x=structuredClone(q);edit(x);assert.throws(()=>expandCompactIntent(JSON.stringify(x)));}
});
test('bounded repair and cancellation use the existing transaction engine',async()=>{
 let calls=0;const engine=createCompactProposalEngine({async generateText(){return ++calls===1?'{}':JSON.stringify(q);}});
 const r=await engine.generate('vocal');assert.equal(calls,2);assert.equal(r.transaction.project.name,'Vocal');
 const c=new AbortController();c.abort();await assert.rejects(engine.generate('vocal',{signal:c.signal}),/AI_CANCELLED/);assert.equal(calls,2);
});
