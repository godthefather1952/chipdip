'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {fresh}=require('../packages/project-engine/project.cjs');
const {normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {createSession,applyTransaction,refresh}=require('../packages/project-engine/graph-edit.cjs');
const {attachGraph,validateGraphDocument,restoreGraphSession,serialProjectForExecution}=require('../packages/project-engine/graph-document.cjs');
const project=()=>normalize({version:1,name:'Graph',toneHz:440,inputDb:-18,modules:[{id:'a',kind:'gain',value:-6},{id:'b',kind:'gain',value:-3}]});
const end=(node,port)=>({node,port});
const connect=(a,b,p='in')=>({op:'connect',from:end(a,'out'),to:end(b,p)});
const disconnect=(a,b)=>({...connect(a,b),op:'disconnect'});
function parallel(p){
 return applyTransaction(p,createSession(p),[
  disconnect('input','module_0'),disconnect('module_0','module_1'),disconnect('module_1','output'),
  {op:'add',node:{id:'split',kind:'split'},at:{x:80,y:24}},
  {op:'add',node:{id:'merge',kind:'merge',inputs:2},at:{x:512,y:80}},
  connect('input','split'),connect('split','module_0'),connect('split','module_1'),
  connect('module_0','merge','in0'),connect('module_1','merge','in1'),connect('merge','output')
 ]);
}
test('legacy serial document remains readable and ordinary normalization remains unchanged',()=>{
 const p=project();assert.deepEqual(validateGraphDocument(p),p);
 assert.deepEqual(serialProjectForExecution(p),p);assert.equal(restoreGraphSession(p),null);
 const v1=fresh();assert.deepEqual(validateGraphDocument(v1),normalize(v1));
});
test('parallel graph document survives JSON save/reopen with topology, view and IDs intact',()=>{
 const p=project(),s=parallel(p);assert.equal(s.summary.serial,false);assert.equal(s.diagnostics.length,0);
 const d=attachGraph(p,s),bytes=JSON.stringify(d),opened=validateGraphDocument(JSON.parse(bytes));
 assert.deepEqual(opened,d);assert.equal(JSON.stringify(opened),bytes);
 const restored=refresh(p,restoreGraphSession(opened));
 assert.deepEqual(restored.graph,d.graph.topology);assert.deepEqual(restored.view,d.graph.view);
 assert.equal(restored.summary.activeValid,true);assert.equal(restored.summary.serial,false);
 assert.deepEqual(parameterIds(p,'clap'),parameterIds(opened.modules?(({graph,...base})=>base)(opened):p,'clap'));
 assert.throws(()=>normalize(opened),/Invalid v2 project/);
 assert.throws(()=>serialProjectForExecution(opened),/will not flatten/);
});
test('serial position-only graph round trips and explicit serial projection preserves sound contract',()=>{
 const p=project(),s=applyTransaction(p,createSession(p),[{op:'move',node:'module_0',x:312,y:64}]);
 const d=attachGraph(p,s);assert.deepEqual(restoreGraphSession(d).view.positions.module_0,{x:312,y:64});
 assert.deepEqual(serialProjectForExecution(d),p);
 const mono=attachGraph(p,createSession(p,1));assert.throws(()=>serialProjectForExecution(mono),/channel routing/);
});
test('incomplete draft cannot save stale last valid active graph; source session unchanged',()=>{
 const p=project(),s=applyTransaction(p,createSession(p),[disconnect('input','module_0')]);
 assert.equal(s.summary.activeValid,true);assert.equal(s.diagnostics.length,1);
 const before=structuredClone(s);assert.throws(()=>attachGraph(p,s),/GRAPH:/);
 assert.deepEqual(s,before);
});
test('forged metadata, unknown graph versions, invalid positions and missing modules fail closed',()=>{
 const p=project(),d=attachGraph(p,parallel(p));
 for(const mutate of [
  q=>q.graph.version=9,q=>q.graph.active=q.graph.topology,
  q=>q.graph.view.positions.unknown={x:0,y:0},
  q=>q.graph.view.positions.split.x=-1,
  q=>q.graph.topology.edges.pop(),
  q=>q.modules.pop()
 ]){const q=structuredClone(d);mutate(q);assert.throws(()=>validateGraphDocument(q));}
 const s=parallel(p);s.summary={serial:true,activeValid:true};s.active=createSession(p).active;
 assert.throws(()=>serialProjectForExecution(attachGraph(p,s)),/will not flatten/);
});
