'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {validate,fresh}=require('../packages/project-engine/project.cjs');
const {parseProposal,proposalContract}=require('../packages/ai-engine/proposal.cjs');
function example(){return {...fresh(),layout:{version:1,width:640,height:360,background:'#202024',accent:'#DCEF48',controls:[{moduleId:'gain-1',type:'knob',label:'Gain',x:24,y:48}]}};}
test('optional versioned layout round trips and preserves DSP binding',()=>{
 const old=fresh();assert.deepEqual(validate(old),old);
 const p=example(),copy=validate(JSON.parse(JSON.stringify(p)));
 assert.equal(copy.layout.accent,'#dcef48');assert.deepEqual(copy.modules,p.modules);
 assert.deepEqual(validate(copy),copy);p.layout.controls[0].x=88;assert.equal(copy.layout.controls[0].x,24);
});
test('reject unsafe layout fields, unknown modules, duplicate bindings and off-canvas coordinates',()=>{
 for(const mutation of [
 p=>p.layout.background='url(https://example.org/a)',
 p=>p.layout.html='<script>',
 p=>p.layout.width=Infinity,
 p=>p.layout.controls[0].moduleId='missing',
 p=>p.layout.controls.push({...p.layout.controls[0]}),
 p=>p.layout.controls[0].x=545,
 p=>p.layout.controls[0].y=261,
 p=>p.layout.controls[0].label='a\nb',
 p=>p.layout.controls[0].type='webview',
 p=>p.layout.controls[0].x=.5,
 p=>p.modules=[]
 ]){const p=example();mutation(p);assert.throws(()=>validate(p),/Invalid interface/);}
});
test('AI proposals remain DSP-only; optional layouts require manual design',()=>{
 const {schema,project}=proposalContract();assert.throws(()=>parseProposal(JSON.stringify({schema,project:{...project,layout:example().layout}})),/Unexpected proposal fields/);
});
