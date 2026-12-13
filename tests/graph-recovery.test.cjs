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

test('interrupted graph and layout save retains exact prior bytes and recovers intended topology',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-graph-fault-')),file=path.join(dir,'project.chipdip'),root=path.join(dir,'revisions');
 try{
  const project={...p,layout:{version:1,width:720,height:400,background:'#111111',accent:'#FFDD00',controls:[{moduleId:'a',type:'knob',label:'Gain',x:20,y:30},{moduleId:'b',type:'slider',label:'Output',x:200,y:30}]}};
  const before=encodeDocument(project,createSession(project,2)),after=encodeDocument(project,parallel());
  const normal=createRecoveryStore({root});await normal.saveProject(file,before);
  const priorBytes=await fs.readFile(file);
  const io={...fs,rename:async(a,b)=>{if(b===file)throw Object.assign(Error('injected graph rename failure'),{code:'EIO'});return fs.rename(a,b);}};
  await assert.rejects(createRecoveryStore({root,io}).saveProject(file,after),/injected graph rename failure/);
  assert.deepEqual(await fs.readFile(file),priorBytes);
  const past=new Date(Date.now()-60000);await fs.utimes(file,past,past);
  const relaunch=createRecoveryStore({root}),opened=await relaunch.openProject(file);
  assert.equal(opened.status,'ok');assert.deepEqual(opened.project,before);assert.ok(opened.newerRevision?.valid);
  assert.deepEqual(await relaunch.restoreRevision(file,opened.newerRevision.id),after);
  const restored=decodeDocument((await relaunch.openProject(file)).project);
  assert.equal(restored.session.summary.serial,false);assert.deepEqual(restored.project.layout,after.project.layout);
  assert.deepEqual(restored.session.view,after.view);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
