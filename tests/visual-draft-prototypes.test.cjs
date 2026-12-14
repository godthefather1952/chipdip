'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {migrateVisualDraft,validateVisualDraft,exportVisualDraftV3}=require('../packages/project-engine/visual-draft-v4.cjs');
const {validateLayout}=require('../packages/project-engine/layout.cjs');
const {inspectPng,parseSimpleSvg}=require('../packages/project-engine/visual-assets.cjs');
const {normalizedGesture}=require('../packages/project-engine/visual-gestures.cjs');
const {annotationToDraft}=require('../packages/ai-engine/visual-annotations.cjs');
const modules=[{id:'g',kind:'gain'}],legacy={version:1,width:640,height:360,background:'#101010',accent:'#abcdef',controls:[{moduleId:'g',type:'knob',label:'Gain',x:20,y:20}]};
test('AI draft migration keeps legacy geometry and binding; refuses silent native omission',()=>{
 const d=migrateVisualDraft(legacy,modules);assert.equal(d.elements[0].binding.key,'value');assert.equal(d.elements[0].id,'element-1');
 assert.deepEqual(exportVisualDraftV3(d,modules),validateLayout({ ...legacy,version:3,controls:[{...legacy.controls[0],key:'value',w:96,h:100}]},modules));
 assert.throws(()=>validateVisualDraft({...d,elements:[...d.elements,d.elements[0]]},modules),/identity/);
 const decoration={id:'rect',kind:'rectangle',x:0,y:0,w:10,h:10,label:'Panel',color:'#123456'};
 assert.throws(()=>exportVisualDraftV3({...d,elements:[...d.elements,decoration]},modules),/does not support/);
});
test('AJ safe SVG data subset rejects code and external references',()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect x="0" y="0" width="20" height="30" fill="#abcdef"/><circle cx="50" cy="50" r="10" fill="#123456"/></svg>';
 assert.equal(parseSimpleSvg(svg).shapes.length,2);
 assert.throws(()=>parseSimpleSvg(svg.replace('</svg>','<script>alert(1)</script></svg>')),/Unsupported/);
 assert.throws(()=>parseSimpleSvg(svg.replace('</svg>','<image href="https://example.com/x"/></svg>')),/Unsupported/);
 assert.throws(()=>inspectPng(Buffer.from('not png')),/PNG/);
});
test('AK normalized gestures preserve endpoints, direction and stepped semantics',()=>{
 assert.equal(normalizedGesture({kind:'vertical-fader',x:.5,y:0}),1);assert.equal(normalizedGesture({kind:'horizontal-fader',x:.5,y:.5,steps:4}),.5);
 assert.equal(normalizedGesture({kind:'rotary',x:.5,y:0}),.5);assert.equal(normalizedGesture({kind:'switch',x:.8,y:.5,steps:1}),1);
 assert.throws(()=>normalizedGesture({kind:'switch',x:.5,y:.5}),/binary/);
});
test('AM annotations are reviewable and unbound controls remain unresolved',()=>{
 const args={authorized:true,width:640,height:360,background:'#101010',accent:'#abcdef',annotations:[{kind:'knob',label:'Gain',x:.1,y:.1,w:.2,h:.3,binding:{moduleId:'g',key:'value'}},{kind:'slider',label:'Unknown',x:.5,y:.1,w:.1,h:.5}]};
 const r=annotationToDraft(args,modules);assert.equal(r.draft.elements.length,1);assert.equal(r.unresolved.length,1);assert.equal(r.requiresReview,true);
 assert.throws(()=>annotationToDraft({...args,authorized:false},modules),/authorized/);
});
