'use strict';
// W04: deterministic proposal -> project transaction translator. Pure data in, pure data out:
// no model, network, filesystem, clock or randomness. Module and parameter IDs resolve only
// against the canonical project-engine registry; the result is re-validated by project-engine
// normalize() and checked for exported parameter-ID collisions before a transaction is returned.
// A transaction is a proposal for the project-engine to apply; it is never applied here implicitly.
const {createHash}=require('node:crypto');
const {registry,normalize,parameterIds,requireParameterBudget,MAX_CHAIN_PARAMETERS}=require('../project-engine/module-registry.cjs');
const {parseProposalV2,ProposalError}=require('./proposal-v2.cjs');

const TRANSACTION_SCHEMA='chipdip.project-transaction.v1';
const REVISION=/^sha256:[0-9a-f]{64}$/;
const reject=(reason,path)=>{throw new ProposalError(reason,path);};

function canonical(v){
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
 return JSON.stringify(v);
}
// Content revision of a project after canonical normalization (v1 input is compared in its v2 form).
// TODO(project-engine handoff): move to project-engine once it owns persisted revisions.
function projectRevision(project){
 return 'sha256:'+createHash('sha256').update(canonical(normalize(project))).digest('hex');
}
function checkBase(base,baseRevision){
 if(base===null){
  if(baseRevision!==null)reject('STALE_REVISION','baseRevision');
  return null;
 }
 if(typeof baseRevision!=='string'||!REVISION.test(baseRevision))reject('STALE_REVISION','baseRevision');
 let normalized;
 try{normalized=normalize(base);}catch{reject('BASE_PROJECT');}
 // The snapshot revision captured when generation started must still be the current revision.
 if(projectRevision(normalized)!==baseRevision)reject('STALE_REVISION','baseRevision');
 return normalized;
}
function toProject(proposal){
 const {name,toneHz,inputDb,stages,controls,panel}=proposal.project;
 // Unspecified parameters take the registry default; specified ones are kept exactly.
 const modules=stages.map(s=>({id:s.id,kind:s.module,parameters:Object.fromEntries(Object.entries(registry[s.module].parameters).map(([k,spec])=>[k,Object.hasOwn(s.parameters,k)?s.parameters[k]:spec.default]))}));
 const project={version:2,name,toneHz,inputDb,modules};
 try{requireParameterBudget(modules);}catch{reject('PARAMETER_BUDGET','project.stages');}
 if(panel)project.layout={version:2,width:panel.width,height:panel.height,background:panel.background,accent:panel.accent,
  controls:controls.map(c=>({moduleId:c.stage,key:c.parameter,type:c.type,label:c.label,x:c.x,y:c.y}))};
 return project;
}
function diff(before,after,proposal){
 const old=new Map((before?.modules||[]).map(m=>[m.id,m])),next=new Set(after.modules.map(m=>m.id));
 const stages=after.modules.map((m,i)=>{
  const prev=old.get(m.id),explicit=Object.keys(proposal.project.stages[i].parameters);
  const defaulted=Object.keys(m.parameters).filter(k=>!explicit.includes(k));
  if(!prev)return {op:'add',id:m.id,module:m.kind,defaulted};
  // A different module under the same ID is an explicit, visible replacement, never a silent swap.
  if(prev.kind!==m.kind)return {op:'replace',id:m.id,module:m.kind,previousModule:prev.kind,defaulted};
  const changed=Object.keys(m.parameters).filter(k=>prev.parameters[k]!==m.parameters[k]);
  return {op:changed.length?'update':'keep',id:m.id,module:m.kind,changed,defaulted};
 });
 for(const m of before?.modules||[])if(!next.has(m.id))stages.push({op:'remove',id:m.id,module:m.kind});
 const order=JSON.stringify((before?.modules||[]).filter(m=>next.has(m.id)).map(m=>m.id))!==JSON.stringify(after.modules.filter(m=>old.has(m.id)).map(m=>m.id));
 return {name:before?.name!==after.name,tone:before?.toneHz!==after.toneHz||before?.inputDb!==after.inputDb,order,stages,
  layout:canonical(before?.layout??null)!==canonical(after.layout??null),controls:after.layout?after.layout.controls.length:0};
}
// translateProposal(raw, {base, baseRevision})
//  raw: model text (JSON string) for proposal v1 or v2.
//  base: the current project (v1 or v2) or null when creating a project with nothing open.
//  baseRevision: trusted revision snapshot taken by the caller when the request was issued
//                (projectRevision(base) at that time), or null with base null. Never model output.
// Returns one transaction: {schema, source, baseRevision, revision, project, changes, parameterCount}.
function translateProposal(raw,{base,baseRevision}={}){
 if(base===undefined||baseRevision===undefined)throw TypeError('translateProposal requires base and baseRevision');
 const before=checkBase(base,baseRevision);
 const proposal=parseProposalV2(raw);
 const candidate=toProject(proposal);
 let project;
 try{project=normalize(candidate);}catch{reject('FIELDS','project');}
 try{for(const format of ['clap','vst3'])parameterIds(project,format);}catch{reject('EXPORT_ID_COLLISION','project.stages');}
 return Object.freeze({schema:TRANSACTION_SCHEMA,source:proposal.schema,baseRevision,revision:projectRevision(project),
  project,changes:diff(before,project,proposal),parameterCount:requireParameterBudget(project.modules),maxParameters:MAX_CHAIN_PARAMETERS});
}
// Atomic check for the eventual apply step: returns the next project only if the transaction is
// intact and the current project is still at its base revision; otherwise throws and changes nothing.
function applyTransaction(current,tx){
 if(!tx||tx.schema!==TRANSACTION_SCHEMA||!REVISION.test(tx.revision))reject('FIELDS','transaction');
 checkBase(current,tx.baseRevision);
 let project;
 try{project=normalize(tx.project);}catch{reject('FIELDS','transaction.project');}
 if(projectRevision(project)!==tx.revision)reject('FIELDS','transaction.revision');
 return project;
}
module.exports={translateProposal,applyTransaction,projectRevision,TRANSACTION_SCHEMA};
