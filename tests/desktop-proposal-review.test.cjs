'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createReview}=require('../apps/desktop/proposal-review.cjs');
const {fresh}=require('../packages/project-engine/project.cjs');
test('desktop review is separate, atomic and single-use',()=>{
 const r=createReview(),base=fresh(),before=structuredClone(base);
 const proposal=r.example(),{revision,changes}=r.preview(JSON.stringify(proposal),base);
 assert.deepEqual(base,before);
 assert.equal(changes.controls,2);
 changes.stages.length=0;
 const next=r.apply(base,revision);
 assert.equal(next.version,2);
 assert.equal(next.layout.controls.length,2);
 assert.equal(next.modules.length,proposal.project.stages.length);
 assert.throws(()=>r.apply(base,revision),/again/);
});
test('desktop rejects stale bases and discards previous proposals after failed validation',()=>{
 const r=createReview(),base=fresh(),raw=JSON.stringify(r.example());
 const {revision}=r.preview(raw,base);
 assert.throws(()=>r.apply({...base,name:'Other'},revision),/STALE_REVISION/);
 r.preview(raw,base);
 assert.throws(()=>r.preview('{}',base),/SCHEMA/);
 assert.throws(()=>r.apply(base,revision),/again/);
});
