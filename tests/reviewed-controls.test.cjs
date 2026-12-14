'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validateReviewedControls}=require('../packages/project-engine/reviewed-controls.cjs');
const p={version:2,name:'Review',toneHz:440,inputDb:-18,modules:[{id:'g',kind:'gain',parameters:{value:0}}]},r={draft:{version:4,width:640,height:360,background:'#101010',accent:'#abcdef'},unresolved:[{id:'a',label:'Gain',control:'knob',x:20,y:20,w:96,h:100},{id:'b',label:'Mix',control:'slider',x:140,y:20,w:96,h:100}]};
test('reviewed controls preserve DSP and reject unknown or duplicate bindings',()=>{const q=validateReviewedControls(p,r,[{id:'a',moduleId:'g',key:'value'}]);assert.equal(q.controls[0].key,'value');assert.equal(q.version,3);assert.equal(p.layout,undefined);assert.throws(()=>validateReviewedControls(p,r,[{id:'a',moduleId:'missing',key:'value'}]));assert.throws(()=>validateReviewedControls(p,r,[{id:'a',moduleId:'g',key:'value'},{id:'b',moduleId:'g',key:'value'}]));});
