'use strict';
// A7 graph-v1 compiler; no public project version allocation.
function compileTopology(moduleIds, graph) {
 const fail=(m)=>{throw Error('GRAPH: '+m)};
 const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
 const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
 if(!Array.isArray(moduleIds)||moduleIds.length>16||new Set(moduleIds).size!==moduleIds.length||moduleIds.some(x=>typeof x!=='string'||!x.length||x.length>100))fail('module IDs');
 if(!exact(graph,['version','channels','nodes','edges'])||graph.version!==1||![1,2].includes(graph.channels))fail('schema or channels');
 const all=new Map(), flat=new Map(), used=new Set();let edges=0;
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 function group(g,depth,root){
  if(depth>4||(!root&&!exact(g,['nodes','edges']))||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||g.nodes.length<2||g.nodes.length>64||g.edges.length>128)fail('group dimensions');
  const local=new Map();let input,output;
  for(const n of g.nodes){
   if(!n||!id(n.id)||all.has(n.id)||all.size>=64)fail('duplicate/invalid node ID or node cap');
   const k=n.kind,keys=k==='effect'?['id','kind','moduleId']:k==='merge'?['id','kind','inputs']:k==='group'?['id','kind','graph']:['id','kind'];
   if(!exact(n,keys)||!['input','output','effect','split','merge','group'].includes(k))fail('unsupported node or fields');
   all.set(n.id,n);local.set(n.id,{n,src:n.id,dst:n.id,arity:k==='input'?0:k==='merge'?n.inputs:1});
   if(k==='input'){if(input)fail('multiple inputs');input=n.id;}
   if(k==='output'){if(output)fail('multiple outputs');output=n.id;}
   if(k==='merge'&&(!Number.isInteger(n.inputs)||n.inputs<2||n.inputs>8))fail('merge arity');
   if(k==='effect'){if(!moduleIds.includes(n.moduleId)||used.has(n.moduleId))fail('missing or repeated effect module');used.add(n.moduleId);}
  }
  if(!input||!output)fail('one input and output required per group');
  for(const a of local.values()){
   const n=a.n;
   if(n.kind==='group'){const sub=group(n.graph,depth+1,false);a.dst=sub.input;a.src=sub.output;}
   else flat.set(n.id,{id:n.id,kind:!root&&(n.kind==='input'||n.kind==='output')?'relay':n.kind==='split'?'relay':n.kind,module:n.kind==='effect'?moduleIds.indexOf(n.moduleId):0,arity:!root&&n.kind==='input'?1:a.arity,inputs:[]});
  }
  for(const e of g.edges){
   if(++edges>128||!exact(e,['from','to'])||!exact(e.from,['node','port'])||!exact(e.to,['node','port']))fail('edge cap or schema');
   const a=local.get(e.from.node),b=local.get(e.to.node);
   if(!a||!b||a.n.kind==='output'||b.n.kind==='input'||e.from.port!=='out')fail('invalid port direction or group boundary');
   let port=0;if(b.n.kind==='merge'){if(typeof e.to.port!=='string'||!/^in[0-7]$/.test(e.to.port))fail('merge port');port=Number(e.to.port.slice(2));}
   else if(e.to.port!=='in')fail('input port');
   const node=flat.get(b.dst);if(port>=node.arity||Object.hasOwn(node.inputs,port))fail('duplicate or invalid fan-in');
   node.inputs[port]=a.src;
  }
  return {input,output};
 }
 const root=group(graph,1,true);
 if(used.size!==moduleIds.length)fail('unused module');
 const remaining=new Map(),followers=new Map();
 for(const n of flat.values()){if(n.inputs.length!==n.arity||Array.from({length:n.arity},(_,i)=>Object.hasOwn(n.inputs,i)).includes(false))fail('unconnected input');remaining.set(n.id,n.arity);followers.set(n.id,[]);}
 for(const n of flat.values())for(const source of n.inputs){if(!flat.has(source))fail('dangling source');followers.get(source).push(n.id);}
 for(const n of flat.values())if(n.id!==root.output&&!followers.get(n.id).length)fail('unconnected output');
 const ready=[...flat.keys()].filter(k=>remaining.get(k)===0).sort(cmp),order=[];
 while(ready.length){const k=ready.shift();order.push(k);for(const f of followers.get(k)){remaining.set(f,remaining.get(f)-1);if(remaining.get(f)===0){ready.push(f);ready.sort(cmp);}}}
 if(order.length!==flat.size||order[0]!==root.input||order.at(-1)!==root.output)fail('cycle or unreachable node');
 const index=new Map(order.map((k,i)=>[k,i]));
 const nodes=order.map(k=>{const n=flat.get(k);return {id:k,kind:n.kind,module:n.module,inputs:n.inputs.map(x=>index.get(x))};});
 // Lifetime analysis; never reuse a source slot until its final consumer completes.
 const last=nodes.map((n,i)=>i);for(let i=0;i<nodes.length;++i)for(const s of nodes[i].inputs)last[s]=i;
 const slots=[],busy=[];for(let i=0;i<nodes.length;++i){let s=busy.findIndex(x=>x<i);if(s<0)s=busy.length;busy[s]=last[i];slots.push(s);}
 const canonical=g=>({nodes:[...g.nodes].sort((a,b)=>cmp(a.id,b.id)).map(n=>n.kind==='group'?{id:n.id,kind:n.kind,graph:canonical(n.graph)}:n.kind==='effect'?{id:n.id,kind:n.kind,moduleId:n.moduleId}:n.kind==='merge'?{id:n.id,kind:n.kind,inputs:n.inputs}:{id:n.id,kind:n.kind}),edges:[...g.edges].map(e=>({from:{node:e.from.node,port:e.from.port},to:{node:e.to.node,port:e.to.port}})).sort((a,b)=>cmp(JSON.stringify(a),JSON.stringify(b)))});
 return {graph:{version:1,channels:graph.channels,...canonical(graph)},nodes,slots,slotCount:busy.length};
}
function serialGraph(moduleIds,channels) {
 const nodes=[{id:'input',kind:'input'},...moduleIds.map((moduleId,i)=>({id:'module_'+i,kind:'effect',moduleId})),{id:'output',kind:'output'}];
 const edges=nodes.slice(1).map((n,i)=>({from:{node:nodes[i].id,port:'out'},to:{node:n.id,port:'in'}}));
 return {version:1,channels,nodes,edges};
}
const {normalize,parameterIds}=require('./module-registry.cjs');
function compileGraph(project,graph){
 const p=normalize(project);
 const plan=compileTopology(p.modules.map(m=>m.id),graph);
 const bindings=Object.fromEntries(['clap','vst3','auv2','standalone'].map(f=>[f,parameterIds(p,f)]));
 return {...plan,project:p,bindings};
}
function migrateSerial(project,channels){
 const p=normalize(project);return compileGraph(p,serialGraph(p.modules.map(m=>m.id),channels));
}
// Data-only C++ initializer, numeric indices only; no source text or names from graph.
function nativePlanHeader(plan){
 const k={input:'input',output:'output',effect:'effect',relay:'relay',merge:'merge'};
 const checked=compileGraph(plan.project,plan.graph);
 return '#pragma once\n#include "graph_runtime.hpp"\nnamespace graph_generated {\ninline constexpr size_t channels='+checked.graph.channels+';\ninline constexpr std::array<chipdip::graph::Node,'+checked.nodes.length+'> nodes{{\n'+checked.nodes.map(n=>'{chipdip::graph::Kind::'+k[n.kind]+','+n.module+','+n.inputs.length+',{'+n.inputs.join(',')+'}}').join(',\n')+'\n}};\n}\n';
}
module.exports={compileGraph,compileTopology,migrateSerial,serialGraph,nativePlanHeader};
