'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createSession,applyTransaction}=require('../packages/project-engine/graph-edit.cjs');
const {encodeDocument,decodeDocument}=require('../packages/project-engine/graph-document.cjs');
const {createRecoveryStore}=require('../packages/project-engine/project-recovery.cjs');
const p={version:1,name:'Graph recovery',toneHz:440,inputDb:-18,modules:[{id:'a',kind:'gain',value:-6},{id:'b',kind:'gain',value:-3}]};
const e=(a,b,port='in')=>({from:{node:a,port:'out'},to:{node:b,port}});
const op=(kind,a,b,port)=>({op:kind,...e(a,b,port)});
const parallel=()=>applyTransaction(p,createSession(p,2),[op('disconnect','input','module_0'),op('disconnect','module_0','module_1'),op('disconnect','module_1','output'),{op:'add',node:{kind:'split'},at:{x:200,y:120}},{op:'add',node:{kind:'merge',inputs:2},at:{x:520,y:120}},op('connect','input','split_1'),op('connect','split_1','module_0'),op('connect','split_1','module_1'),op('connect','module_0','merge_1','in0'),op('connect','module_1','merge_1','in1'),op('connect','merge_1','output')]);
test('graph envelope uses original atomic store and revision recovery without flattening',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-graph-recover-')),file=path.join(root,'project.chipdip');
 try{
  const store=createRecoveryStore({root:path.join(root,'revisions')});await store.saveProject(file,p);
  const doc=encodeDocument(p,parallel());await store.saveProject(file,doc);
  assert.deepEqual((await store.openProject(file)).project,doc);
  assert.equal(decodeDocument(doc).session.summary.serial,false);
  const bytes=await fs.readFile(file),revisions=await store.listRevisions(file);assert.equal(revisions.length,2);assert.ok(revisions.every(r=>r.valid&&r.name===p.name&&r.modules===2));
  const bad=structuredClone(doc);bad.graph.edges.pop();await assert.rejects(store.saveProject(file,bad));assert.deepEqual(await fs.readFile(file),bytes);
  await fs.writeFile(file,'{broken');const recovery=await store.openProject(file);assert.equal(recovery.status,'recovery');assert.equal(await fs.readFile(file,'utf8'),'{broken');
  assert.deepEqual(await store.restoreRevision(file,revisions[0].id),doc);assert.deepEqual(await fs.readFile(file),bytes);
  assert.deepEqual(decodeDocument((await store.openProject(file)).project).session.view,doc.view);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
