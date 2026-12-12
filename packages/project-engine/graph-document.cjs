'use strict';
// Persistence boundary for the existing A7 graph-v1 document and W02 view.
// A graph-bearing v2 document is deliberately NOT accepted by ordinary normalize().
// Until the shared preview/export pipeline consumes the compiled graph, only an
// explicitly checked serial projection is executable. No stale active plan is saved.
const {normalize}=require('./module-registry.cjs');
const {compileGraph}=require('./graph.cjs');
const {checkDraft,checkView,isSerial}=require('./graph-edit.cjs');
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const fail=m=>{throw Error('GRAPH_DOCUMENT: '+m);};
const clone=v=>structuredClone(v);
function attachGraph(project,session){
 if(!session||typeof session!=='object')fail('missing graph session');
 const p=normalize(project);
 const graph=checkDraft(clone(session.graph)),view=checkView(clone(session.view),graph);
 // Compile the actual edited draft. Never fall back to session.active or trust
 // the renderer-provided summary, diagnostics, slots or revision.
 const compiled=compileGraph(p,graph);
 return {...p,graph:{version:1,topology:compiled.graph,view}};
}
function readGraphDocument(document){
 if(!document||typeof document!=='object'||Array.isArray(document))fail('invalid document');
 if(!Object.hasOwn(document,'graph'))return {project:normalize(document),attachment:null};
 const {graph:attachment,...project}=document;
 if(project.version!==2||!exact(attachment,['version','topology','view'])||attachment.version!==1)fail('unsupported graph attachment');
 const p=normalize(project),g=checkDraft(clone(attachment.topology)),view=checkView(clone(attachment.view),g),plan=compileGraph(p,g);
 return {project:p,attachment:{version:1,topology:plan.graph,view}};
}
function validateGraphDocument(document){
 const {project,attachment}=readGraphDocument(document);
 return attachment?{...project,graph:attachment}:project;
}
function restoreGraphSession(document){
 const {project,attachment}=readGraphDocument(document);
 if(!attachment)return null;
 return {graph:attachment.topology,view:attachment.view,active:attachment.topology,revision:0};
}
function serialProjectForExecution(document){
 const {project,attachment}=readGraphDocument(document);
 if(attachment&&(!isSerial(project,attachment.topology)||attachment.topology.channels!==2))fail('graph runtime required; will not flatten or change channel routing');
 return project;
}
module.exports={attachGraph,readGraphDocument,validateGraphDocument,restoreGraphSession,serialProjectForExecution};
