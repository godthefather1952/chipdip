'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fresh}=require('../packages/project-engine/project.cjs');
const {normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {parseProposal}=require('../packages/ai-engine/proposal.cjs');
const valid=()=>({...normalize(fresh()),layout:{version:2,width:720,height:400,background:'#111111',accent:'#ffdd00',controls:[{moduleId:'gain-1',key:'value',type:'knob',label:'Gain',x:10,y:20}]}});
function rejected(p,edit){const candidate=structuredClone(p);edit(candidate);const original=structuredClone(candidate);assert.throws(()=>normalize(candidate));assert.deepEqual(candidate,original);}
test('malformed V2 project fields and module payloads fail atomically',()=>{
 const p=valid();
 for(const edit of [q=>q.version=3,q=>q.inputDb=Infinity,q=>q.toneHz=NaN,q=>q.modules[0].kind='__proto__',q=>q.modules[0].parameters.value='0',q=>q.modules[0].parameters.value=Infinity,q=>q.modules[0].parameters.value=1e9,q=>q.modules[0].parameters.command='synthetic',q=>delete q.modules[0].parameters.value,q=>q.modules.push(structuredClone(q.modules[0])),q=>q.executable='synthetic',q=>q.modules=Array.from({length:17},(_,i)=>({...structuredClone(q.modules[0]),id:'gain-'+i}))])rejected(p,edit);
});
test('malformed V2 layouts fail atomically',()=>{
 const p=valid();
 for(const edit of [q=>q.layout.version=99,q=>q.layout.width=1e9,q=>q.layout.accent='url(example)',q=>q.layout.controls[0].key='__proto__',q=>q.layout.controls[0].moduleId='missing',q=>q.layout.controls[0].type='script',q=>q.layout.controls[0].x=-1,q=>q.layout.controls[0].y=Infinity,q=>q.layout.controls[0].label='bad\0label',q=>q.layout.controls[0].source='synthetic',q=>q.layout.controls.push(structuredClone(q.layout.controls[0]))])rejected(p,edit);
});
test('fixed seed invalid numeric mutation corpus preserves source and native IDs',()=>{
 const p=valid(),before=structuredClone(p),expected=Object.fromEntries(['clap','vst3','auv2','standalone'].map(f=>[f,parameterIds(p,f)]));let seed=0x13579bdf;
 for(let i=0;i<256;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=100000+seed;rejected(p,q=>q.modules[0].parameters.value=(i&1)?n:-n);}
 assert.deepEqual(p,before);for(const f of Object.keys(expected))assert.deepEqual(parameterIds(normalize(p),f),expected[f]);
});
test('untrusted proposal text cannot add execution or path fields',()=>{
 const good={schema:'chipdip.project-proposal.v1',project:fresh()};
 assert.deepEqual(parseProposal(JSON.stringify(good)),good.project);
 for(const edit of [q=>q.command='synthetic',q=>q.project.path='synthetic',q=>q.project.modules[0].code='synthetic',q=>q.project.modules[0].kind='constructor',q=>q.project.modules[0].value='0',q=>q.project.modules[0].value=1e9,q=>q.schema='unknown',q=>q.project.name='x'.repeat(101)]){
  const bad=structuredClone(good);edit(bad);assert.throws(()=>parseProposal(JSON.stringify(bad)));
 }
 for(const raw of ['{','null','[]',' '.repeat(32769),'{"schema":"chipdip.project-proposal.v1","project":{"__proto__":{}}}'])assert.throws(()=>parseProposal(raw));
});
