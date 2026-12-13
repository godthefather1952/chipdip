'use strict';
// W02 step 1: data-only graph edit transactions on the A7 graph-v1 document.
// The topology document is exactly A7's graph-v1 schema (no second graph representation);
// A7's compileGraph is the only compiler. Node positions live in a separate view document.
// A draft may be incomplete while the user edits; the last graph that compiled stays active.
const {compileGraph,serialGraph}=require('./graph.cjs');
const {normalize}=require('./module-registry.cjs');

const MAX_NODES=64,MAX_EDGES=128,MAX_OPS=32,MAX_COORD=4000,MAX_DEPTH=4;
const ID=/^[A-Za-z0-9_-]{1,64}$/;
const KEYS={input:['id','kind'],output:['id','kind'],split:['id','kind'],effect:['id','kind','moduleId'],merge:['id','kind','inputs'],group:['id','kind','graph']};
const fail=m=>{throw Error('GRAPH_EDIT: '+m);};
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const clone=x=>JSON.parse(JSON.stringify(x));
const coord=v=>Number.isInteger(v)&&v>=0&&v<=MAX_COORD;

function inPorts(n){return n.kind==='input'?[]:n.kind==='merge'?Array.from({length:n.inputs},(_,i)=>'in'+i):['in'];}
function outPorts(n){return n.kind==='output'?[]:['out'];}

// Structural checks that every draft must pass. Completeness (every port connected,
// every module used) is left to A7's compiler and reported as a diagnostic.
function checkDraft(graph){
 if(!exact(graph,['version','channels','nodes','edges'])||graph.version!==1||![1,2].includes(graph.channels))fail('graph must be {version:1,channels:1|2,nodes,edges}');
 if(!Array.isArray(graph.nodes)||!Array.isArray(graph.edges))fail('nodes and edges must be arrays');
 const ids=new Set();let total=0,edgeTotal=0;
 const scan=(g,depth)=>{
  if(depth>MAX_DEPTH)fail('group nesting deeper than '+MAX_DEPTH);
  for(const n of g.nodes){
   if(!n||typeof n!=='object'||!Object.hasOwn(KEYS,n.kind))fail('unsupported node kind');
   if(!exact(n,KEYS[n.kind]))fail('node '+String(n.id)+' has unsupported fields');
   if(typeof n.id!=='string'||!ID.test(n.id))fail('node IDs use 1-64 letters, digits, _ or -');
   if(ids.has(n.id))fail('duplicate node ID '+n.id);ids.add(n.id);
   if(++total>MAX_NODES)fail('more than '+MAX_NODES+' nodes');
   if(n.kind==='merge'&&(!Number.isInteger(n.inputs)||n.inputs<2||n.inputs>8))fail('merge '+n.id+' needs 2-8 inputs');
   if(n.kind==='effect'&&(typeof n.moduleId!=='string'||!n.moduleId.length||n.moduleId.length>100))fail('effect '+n.id+' needs a module ID');
   if(n.kind==='group'){if(!exact(n.graph,['nodes','edges'])||!Array.isArray(n.graph.nodes)||!Array.isArray(n.graph.edges))fail('group '+n.id+' graph');edgeTotal+=n.graph.edges.length;scan(n.graph,depth+1);}
  }
 };
 scan(graph,1);
 edgeTotal+=graph.edges.length;if(edgeTotal>MAX_EDGES)fail('more than '+MAX_EDGES+' edges');
 const roots=new Map(graph.nodes.map(n=>[n.id,n]));
 for(const kind of ['input','output'])if(graph.nodes.filter(n=>n.kind===kind).length!==1)fail('graph needs exactly one '+kind+' node');
 const writers=new Set(),next=new Map(graph.nodes.map(n=>[n.id,[]]));
 for(const e of graph.edges){
  if(!exact(e,['from','to'])||!exact(e.from,['node','port'])||!exact(e.to,['node','port']))fail('edge schema');
  const a=roots.get(e.from.node),b=roots.get(e.to.node);
  if(!a||!b)fail('edge references a missing node');
  if(!outPorts(a).includes(e.from.port))fail('node '+a.id+' has no output port '+String(e.from.port));
  if(!inPorts(b).includes(e.to.port))fail('node '+b.id+' has no input port '+String(e.to.port));
  if(a.id===b.id)fail('node '+a.id+' cannot connect to itself');
  const key=b.id+'\u0000'+e.to.port;if(writers.has(key))fail('input '+b.id+'.'+e.to.port+' is already connected');writers.add(key);
  next.get(a.id).push(b.id);
 }
 // Reject cycles at edit time; A7 rejects them again when compiling.
 const state=new Map();
 const visit=id=>{state.set(id,1);for(const t of next.get(id)){const s=state.get(t);if(s===1)fail('connection would create a cycle');if(!s)visit(t);}state.set(id,2);};
 for(const id of next.keys())if(!state.get(id))visit(id);
 return graph;
}

function checkView(view,graph){
 if(!exact(view,['version','positions'])||view.version!==1||!view.positions||typeof view.positions!=='object'||Array.isArray(view.positions))fail('view must be {version:1,positions}');
 const ids=new Set(graph.nodes.map(n=>n.id)),positions={};
 for(const [id,p] of Object.entries(view.positions)){
  if(!ids.has(id))fail('position for unknown node '+id);
  if(!exact(p,['x','y'])||!coord(p.x)||!coord(p.y))fail('position for '+id+' must be integers 0-'+MAX_COORD);
  positions[id]={x:p.x,y:p.y};
 }
 return {version:1,positions};
}

function compile(project,graph){
 try{return {plan:compileGraph(project,graph),error:null};}
 catch(e){return {plan:null,error:String(e&&e.message||e)};}
}
// Serial when the compiled plan equals the serial chain plan for the same project.
function isSerial(project,graph){
 const p=normalize(project),a=compile(p,graph).plan,b=compile(p,serialGraph(p.modules.map(m=>m.id),graph.channels)).plan;
 if(!a||!b)return false;
 const shape=plan=>JSON.stringify(plan.nodes.map(n=>[n.kind,n.module,n.inputs]));
 return shape(a)===shape(b);
}
function summarize(project,session){
 const active=session.active?compile(project,session.active).plan:null;
 return {...session,summary:{activeValid:!!active,serial:!!active&&isSerial(project,session.active),order:active?active.nodes.map(n=>n.id):[],slotCount:active?active.slotCount:0}};
}
function settle(project,graph,view,previousActive,revision){
 const {plan,error}=compile(project,graph);
 const diagnostics=[];let active=previousActive;
 if(plan)active=plan.graph;
 else{
  diagnostics.push({code:'draft-invalid',message:error});
  if(active&&compile(project,active).error)active=null;
  if(!active)diagnostics.push({code:'no-active-graph',message:'No valid graph matches the current DSP chain. Fix the draft or reset to the serial chain.'});
 }
 return summarize(project,{graph,view,active,diagnostics,revision});
}

function defaultView(graph){
 const positions={};graph.nodes.forEach((n,i)=>{positions[n.id]={x:Math.min(MAX_COORD,40+i*160),y:120};});
 return {version:1,positions};
}
function createSession(project,channels=2){
 if(![1,2].includes(channels))fail('channels must be 1 or 2');
 const p=normalize(project),graph=serialGraph(p.modules.map(m=>m.id),channels);
 return settle(p,graph,defaultView(graph),null,0);
}
// A session crosses IPC from the renderer: never trust it, revalidate every field.
function readSession(project,session){
 if(!session||typeof session!=='object'||Array.isArray(session))fail('session');
 const graph=checkDraft(clone(session.graph)),view=checkView(clone(session.view),graph);
 const revision=Number.isInteger(session.revision)&&session.revision>=0?session.revision:fail('revision');
 let active=null;
 if(session.active!==null&&session.active!==undefined){const r=compile(project,clone(session.active));active=r.plan?r.plan.graph:null;}
 return {graph,view,active,revision};
}
function refresh(project,session){
 const p=normalize(project),s=readSession(p,session);
 return settle(p,s.graph,s.view,s.active,s.revision);
}

function freshId(graph,kind){
 const ids=new Set();const walk=g=>{for(const n of g.nodes){ids.add(n.id);if(n.kind==='group')walk(n.graph);}};walk(graph);
 for(let i=1;;i++){const id=kind+'_'+i;if(!ids.has(id))return id;}
}
function makeNode(project,graph,spec){
 if(!spec||typeof spec!=='object')fail('node');
 const kind=spec.kind;if(!['split','merge','effect'].includes(kind))fail('only split, merge and effect nodes can be added');
 const id=spec.id===undefined?freshId(graph,kind):spec.id;
 if(kind==='split')return {id,kind};
 if(kind==='merge')return {id,kind,inputs:spec.inputs===undefined?2:spec.inputs};
 if(!project.modules.some(m=>m.id===spec.moduleId))fail('module '+String(spec.moduleId)+' is not in the DSP chain');
 const used=[];const walk=g=>{for(const n of g.nodes){if(n.kind==='effect')used.push(n.moduleId);if(n.kind==='group')walk(n.graph);}};walk(graph);
 if(used.includes(spec.moduleId))fail('module '+spec.moduleId+' is already placed in the graph');
 return {id,kind,moduleId:spec.moduleId};
}
function at(view,id,p){if(p===undefined)return;if(!exact(p,['x','y'])||!coord(p.x)||!coord(p.y))fail('position must be integers 0-'+MAX_COORD);view.positions[id]={x:p.x,y:p.y};}
function endpoint(e){if(!exact(e,['node','port'])||typeof e.node!=='string'||typeof e.port!=='string')fail('edge endpoint');return {node:e.node,port:e.port};}
function findEdge(graph,edge){
 if(!exact(edge,['from','to']))fail('edge');
 const from=endpoint(edge.from),to=endpoint(edge.to);
 const i=graph.edges.findIndex(e=>e.from.node===from.node&&e.from.port===from.port&&e.to.node===to.node&&e.to.port===to.port);
 if(i<0)fail('no connection '+from.node+' -> '+to.node+'.'+to.port);
 return i;
}
const OPS={
 add(p,g,v,op){if(!exact(op,['op','node',...(Object.hasOwn(op,'at')?['at']:[])]))fail('add fields');const n=makeNode(p,g,op.node);g.nodes.push(n);at(v,n.id,op.at);},
 remove(p,g,v,op){
  if(!exact(op,['op','node']))fail('remove fields');const n=g.nodes.find(x=>x.id===op.node);
  if(!n)fail('no node '+String(op.node));if(n.kind==='input'||n.kind==='output')fail('input and output nodes cannot be removed');
  g.nodes.splice(g.nodes.indexOf(n),1);g.edges=g.edges.filter(e=>e.from.node!==n.id&&e.to.node!==n.id);delete v.positions[n.id];
 },
 connect(p,g,v,op){if(!exact(op,['op','from','to']))fail('connect fields');g.edges.push({from:endpoint(op.from),to:endpoint(op.to)});},
 disconnect(p,g,v,op){if(!exact(op,['op','from','to']))fail('disconnect fields');g.edges.splice(findEdge(g,{from:op.from,to:op.to}),1);},
 insert(p,g,v,op){
  if(!exact(op,['op','node','edge',...(Object.hasOwn(op,'at')?['at']:[])]))fail('insert fields');
  const [e]=g.edges.splice(findEdge(g,op.edge),1),n=makeNode(p,g,op.node);g.nodes.push(n);
  g.edges.push({from:e.from,to:{node:n.id,port:n.kind==='merge'?'in0':'in'}},{from:{node:n.id,port:'out'},to:e.to});at(v,n.id,op.at);
 },
 move(p,g,v,op){if(!exact(op,['op','node','x','y']))fail('move fields');if(!g.nodes.some(n=>n.id===op.node))fail('no node '+String(op.node));at(v,op.node,{x:op.x,y:op.y});},
};
// Atomic: every op applies to a private copy and the result must pass structural checks,
// otherwise the transaction is rejected and the caller keeps its unchanged session.
function applyTransaction(project,session,ops){
 const p=normalize(project),s=readSession(p,session);
 if(!Array.isArray(ops)||!ops.length||ops.length>MAX_OPS)fail('a transaction has 1-'+MAX_OPS+' operations');
 const graph=clone(s.graph),view=clone(s.view);let topology=false;
 for(const op of ops){
  if(!op||typeof op!=='object'||!Object.hasOwn(OPS,op.op))fail('unknown operation');
  OPS[op.op](p,graph,view,op);if(op.op!=='move')topology=true;
 }
 checkDraft(graph);const checkedView=checkView(view,graph);
 // View-only edits keep topology, diagnostics and active graph exactly.
 if(!topology)return refresh(p,{...s,view:checkedView,revision:s.revision+1});
 return settle(p,graph,checkedView,s.active,s.revision+1);
}
module.exports={createSession,applyTransaction,refresh,checkDraft,checkView,isSerial,inPorts,outPorts,MAX_OPS,MAX_COORD};
