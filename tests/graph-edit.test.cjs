'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createSession,applyTransaction,refresh,isSerial}=require('../packages/project-engine/graph-edit.cjs');
const {compileGraph,migrateSerial}=require('../packages/project-engine/graph.cjs');

const legacy={version:1,name:'Legacy',toneHz:440,inputDb:-18,modules:[{id:'a',kind:'gain',value:6},{id:'b',kind:'gain',value:-6}]};
const v2={version:2,name:'V2',toneHz:440,inputDb:-18,modules:[{id:'a',kind:'gain',parameters:{value:6}},{id:'b',kind:'gain',parameters:{value:-6}}]};
const end=(node,port)=>({node,port});
const link=(a,b,port='in')=>({from:end(a,'out'),to:end(b,port)});
const connect=(a,b,port)=>({op:'connect',...link(a,b,port)});
const disconnect=(a,b,port)=>({op:'disconnect',...link(a,b,port)});
// Serial session node IDs come from A7 serialGraph: input, module_0, module_1, output.
const toParallel=[
 disconnect('input','module_0'),disconnect('module_0','module_1'),disconnect('module_1','output'),
 {op:'add',node:{kind:'split'},at:{x:200,y:120}},{op:'add',node:{kind:'merge',inputs:2},at:{x:520,y:120}},
 connect('input','split_1'),connect('split_1','module_0'),connect('split_1','module_1'),
 connect('module_0','merge_1','in0'),connect('module_1','merge_1','in1'),connect('merge_1','output'),
];

test('legacy serial project opens as A7 serial graph without changing the project',()=>{
 const before=JSON.stringify(legacy),s=createSession(legacy,2);
 assert.equal(JSON.stringify(legacy),before);
 assert.deepEqual(s.diagnostics,[]);assert.equal(s.summary.serial,true);assert.equal(s.summary.activeValid,true);
 assert.deepEqual(s.active,migrateSerial(legacy,2).graph);
 assert.deepEqual(s.summary.order,['input','module_0','module_1','output']);
 assert.deepEqual(Object.keys(s.view.positions).sort(),['input','module_0','module_1','output']);
 // Topology and positions are separate documents.
 assert.ok(!JSON.stringify(s.graph).includes('"x"'));
});

test('split, two branches and merge built through one atomic transaction',()=>{
 const s=applyTransaction(v2,createSession(v2,2),toParallel);
 assert.deepEqual(s.diagnostics,[]);assert.equal(s.summary.serial,false);assert.equal(s.revision,1);
 const plan=compileGraph(v2,s.graph);assert.deepEqual(s.active,plan.graph);
 assert.deepEqual(s.summary.order,['input','split_1','module_0','module_1','merge_1','output']);
 assert.deepEqual(plan.nodes.find(n=>n.id==='merge_1').inputs,[2,3]);
 assert.deepEqual(s.view.positions.split_1,{x:200,y:120});assert.deepEqual(s.view.positions.merge_1,{x:520,y:120});
});

test('incomplete drafts report diagnostics and keep the last valid graph active',()=>{
 let s=createSession(v2,2);const serial=s.active;
 for(const op of toParallel.slice(0,-1)){
  s=applyTransaction(v2,s,[op]);
  assert.equal(s.diagnostics[0].code,'draft-invalid');assert.match(s.diagnostics[0].message,/GRAPH:/);
  assert.deepEqual(s.active,serial,'last valid graph preserved after '+op.op);assert.equal(s.summary.serial,true);
 }
 s=applyTransaction(v2,s,[toParallel.at(-1)]);
 assert.deepEqual(s.diagnostics,[]);assert.equal(s.summary.serial,false);assert.deepEqual(s.active,compileGraph(v2,s.graph).graph);
 // Removing a branch node invalidates the draft; the parallel graph stays active.
 const parallel=s.active;s=applyTransaction(v2,s,[{op:'remove',node:'split_1'}]);
 assert.equal(s.diagnostics[0].code,'draft-invalid');assert.deepEqual(s.active,parallel);
 assert.ok(!s.graph.edges.some(e=>e.from.node==='split_1'||e.to.node==='split_1'));assert.ok(!Object.hasOwn(s.view.positions,'split_1'));
});

test('rejected edits are atomic: cycles, bad ports, dangling refs and duplicates',()=>{
 const base=createSession(v2,2),par=applyTransaction(v2,base,toParallel);
 const cases=[
  [base,[connect('module_1','module_0')],/occupied|already connected/],
  [base,[disconnect('input','module_0'),connect('module_1','module_0')],/cycle/],
  [base,[connect('module_0','module_0')],/itself|already/],
  [par,[disconnect('module_1','merge_1','in1'),connect('module_1','merge_1','in2')],/no input port in2/],
  [base,[disconnect('input','module_0'),{op:'connect',from:end('input','out'),to:end('input','in')}],/no input port/],
  [base,[{op:'connect',from:end('output','out'),to:end('module_0','in')}],/no output port/],
  [base,[disconnect('input','module_0'),connect('missing','module_0')],/missing node/],
  [base,[connect('input','module_0')],/already connected/],
  [base,[disconnect('input','module_1')],/no connection/],
  [base,[{op:'remove',node:'input'}],/cannot be removed/],
  [base,[{op:'add',node:{kind:'effect',moduleId:'nope'}}],/not in the DSP chain/],
  [base,[{op:'add',node:{kind:'effect',moduleId:'a'}}],/already placed/],
  [base,[{op:'add',node:{kind:'input'}}],/only split, merge and effect/],
  [base,[{op:'add',node:{kind:'merge',inputs:9}}],/2-8 inputs/],
  [base,[{op:'add',node:{kind:'split',id:'module_0'}}],/duplicate node ID/],
  [base,[{op:'add',node:{kind:'split',id:'bad id'}}],/node IDs/],
  [base,[{op:'move',node:'input',x:-1,y:0}],/position/],
  [base,[{op:'move',node:'input',x:1.5,y:0}],/position/],
  [base,[{op:'eval',code:'1'}],/unknown operation/],
  [base,[],/1-32 operations/],
  [base,Array.from({length:33},()=>({op:'move',node:'input',x:1,y:1})),/1-32 operations/],
  [base,[{op:'add',node:{kind:'split'},extra:1}],/add fields/],
 ];
 for(const [session,ops,pattern] of cases){
  const before=JSON.stringify(session);
  assert.throws(()=>applyTransaction(v2,session,ops),e=>/^GRAPH_EDIT: /.test(e.message)&&pattern.test(e.message),JSON.stringify(ops).slice(0,120));
  assert.equal(JSON.stringify(session),before);
 }
});

test('insert on an edge and remove keep compiler validation authoritative',()=>{
 let s=createSession(v2,2);
 s=applyTransaction(v2,s,[{op:'insert',node:{kind:'split'},edge:link('input','module_0'),at:{x:120,y:40}}]);
 assert.deepEqual(s.diagnostics,[]);assert.ok(s.summary.order.includes('split_1'));
 assert.deepEqual(s.graph.edges.filter(e=>e.from.node==='split_1'||e.to.node==='split_1'),[link('input','split_1'),link('split_1','module_0')]);
 // A relay-only change is reported conservatively as not plain serial.
 assert.equal(s.summary.serial,false);
 s=applyTransaction(v2,s,[{op:'remove',node:'split_1'}]);assert.equal(s.diagnostics[0].code,'draft-invalid');
 s=applyTransaction(v2,s,[connect('input','module_0')]);assert.deepEqual(s.diagnostics,[]);assert.equal(s.summary.serial,true);
 // Removing an effect and re-placing the same module is valid.
 s=applyTransaction(v2,s,[{op:'remove',node:'module_1'}]);assert.match(s.diagnostics[0].message,/GRAPH:/);
 s=applyTransaction(v2,s,[{op:'add',node:{kind:'effect',moduleId:'b',id:'B'}},connect('module_0','B'),connect('B','output')]);
 assert.deepEqual(s.diagnostics,[]);assert.equal(s.summary.serial,true);
});

test('moves change only the separate view document',()=>{
 const par=applyTransaction(v2,createSession(v2,2),toParallel),moved=applyTransaction(v2,par,[{op:'move',node:'merge_1',x:640,y:48}]);
 assert.deepEqual(moved.graph,par.graph);assert.deepEqual(moved.active,par.active);assert.deepEqual(moved.diagnostics,par.diagnostics);
 assert.deepEqual(moved.view.positions.merge_1,{x:640,y:48});assert.deepEqual(par.view.positions.merge_1,{x:520,y:120});
});

test('renderer-supplied sessions are revalidated and saved JSON round-trips',()=>{
 const par=applyTransaction(v2,createSession(v2,2),toParallel),saved=JSON.parse(JSON.stringify(par));
 const r=refresh(v2,saved);
 for(const k of ['graph','view','active','diagnostics','summary','revision'])assert.deepEqual(r[k],par[k],k);
 // A forged active graph is discarded, not trusted.
 const forged=structuredClone(par);forged.active={version:1,channels:2,nodes:[],edges:[]};forged.graph.edges.pop();
 const f=refresh(v2,forged);assert.equal(f.active,null);assert.equal(f.diagnostics.at(-1).code,'no-active-graph');
 const cyclic=structuredClone(par);cyclic.graph.edges.push(link('output','input'));
 assert.throws(()=>refresh(v2,cyclic),/GRAPH_EDIT/);
 const stray=structuredClone(par);stray.view.positions.ghost={x:1,y:1};assert.throws(()=>refresh(v2,stray),/unknown node/);
 const field=structuredClone(par);field.graph.nodes[0].x=4;assert.throws(()=>refresh(v2,field),/unsupported fields/);
 assert.throws(()=>refresh(v2,{...par,revision:-1}),/revision/);
});

test('chain edits outside the graph invalidate a stale active graph',()=>{
 const par=applyTransaction(v2,createSession(v2,2),toParallel);
 const shorter={...v2,modules:[v2.modules[0]]},r=refresh(shorter,par);
 assert.equal(r.active,null);assert.deepEqual(r.diagnostics.map(d=>d.code),['draft-invalid','no-active-graph']);assert.equal(r.summary.activeValid,false);
 const longer={...v2,modules:[...v2.modules,{id:'c',kind:'gain',parameters:{value:0}}]},l=refresh(longer,par);
 assert.equal(l.active,null);assert.match(l.diagnostics[0].message,/unused module/);
 assert.equal(isSerial(v2,createSession(v2,1).graph),true);assert.equal(isSerial(v2,par.graph),false);
});

const {encodeDocument,decodeDocument}=require('../packages/project-engine/graph-document.cjs');
test('W02 files preserve serial project shape and round-trip parallel edges and view',()=>{
 for(const p of [legacy,v2]){
  const plain=encodeDocument(p,null);
  assert.deepEqual(decodeDocument(plain),{project:plain,session:null});
  const s=applyTransaction(p,createSession(p),[...toParallel,{op:'move',node:'merge_1',x:272,y:144}]);
  const file=encodeDocument(p,s);
  assert.deepEqual(Object.keys(file),['schema','project','graph','view']);
  const restored=decodeDocument(JSON.parse(JSON.stringify(file)));
  assert.deepEqual(restored.session.graph,s.graph);
  assert.deepEqual(restored.session.view,s.view);
  assert.equal(restored.session.summary.serial,false);
  assert.equal(restored.session.revision,0);
  assert.deepEqual(restored.project,plain);
 }
});
test('W02 storage rejects invalid topology, stale active plans, malformed views and future versions',()=>{
 const s=createSession(v2);
 const draft=applyTransaction(v2,s,[disconnect('input','module_0')]);
 assert.ok(draft.active);
 assert.throws(()=>encodeDocument(v2,draft),/Fix graph/);
 const doc=encodeDocument(v2,s);
 assert.throws(()=>decodeDocument({...doc,schema:'chipdip.graph-project.v2'}),/schema/);
 assert.throws(()=>decodeDocument({...doc,summary:{serial:true}}),/schema/);
 assert.throws(()=>decodeDocument({...doc,view:{version:1,positions:{unknown:{x:1,y:2}}}}),/unknown/);
 doc.graph.edges.pop();
 assert.throws(()=>decodeDocument(doc),/Fix graph/);
});
