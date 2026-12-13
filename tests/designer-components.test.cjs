'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {THEMES,theme,insert}=require('../apps/desktop/designer-components.js');
const {validateLayout}=require('../packages/project-engine/layout.cjs');
const {instantiate}=require('../packages/template-engine/index.cjs');
test('original themes preserve canonical controls and DSP settings',()=>{
 const {project:p}=instantiate('chipdip.gain-utility',{nonce:'theme-test'});
 const before=structuredClone(p);
 for(const t of THEMES){theme(p.layout,t.id);assert.equal(validateLayout(p.layout,p.modules).accent,t.accent);assert.deepEqual(p.modules,before.modules);assert.deepEqual(p.layout.controls,before.layout.controls);}
 assert.throws(()=>theme(p.layout,'unknown'));
});
test('component insertion uses an unbound native-supported parameter and nonoverlapping location',()=>{
 const {project:p}=instantiate('chipdip.gain-utility',{nonce:'component-test'});
 const c=p.layout.controls.pop(),slot={moduleId:c.moduleId,key:c.key,label:c.label};
 insert(p.layout,slot,'slider');assert.equal(p.layout.controls.length,2);validateLayout(p.layout,p.modules);
 const a=p.layout.controls[0],b=p.layout.controls[1];assert.ok(b.x+96<=a.x||b.x>=a.x+96||b.y+100<=a.y||b.y>=a.y+100);
 assert.throws(()=>insert(p.layout,slot,'knob'),/already bound/);
});
