'use strict';
// A distinct file envelope prevents older project readers from flattening parallel routing.
// Only persist compiled topology and view. Recompute all derived session state on open.
const {validate}=require('./project.cjs');
const {normalize}=require('./module-registry.cjs');
const {refresh}=require('./graph-edit.cjs');
const schema='chipdip.graph-project.v1';
function base(p){return p?.version===2?normalize(p):validate(p);}
function restore(project,graph,view){
 const session=refresh(project,{graph,view,revision:0,active:null});
 if(!session.summary.activeValid||session.diagnostics.length)throw Error('Fix graph before saving or opening: '+session.diagnostics[0]?.message);
 return session;
}
function encodeDocument(p,session){
 const project=base(p);
 if(session==null)return project;
 const {graph,view}=restore(project,session.graph,session.view);
 return {schema,project,graph,view};
}
function decodeDocument(doc){
 if(!doc||!Object.hasOwn(doc,'schema'))return {project:base(doc),session:null};
 if(doc.schema!==schema||Object.keys(doc).length!==4||!['project','graph','view'].every(k=>Object.hasOwn(doc,k)))throw Error('Invalid graph project schema');
 const project=base(doc.project);
 return {project,session:restore(project,doc.graph,doc.view)};
}
module.exports={encodeDocument,decodeDocument};
