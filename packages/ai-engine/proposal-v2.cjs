'use strict';
// W04: additive, versioned, data-only proposal envelope (chipdip.project-proposal.v2).
// Serial DSP stages with explicit parameter values, plus simple knob/slider controls bound to
// registry parameter IDs and expressed in the existing v2 layout model. No code, markup, paths,
// URLs, provider settings or execution. v1 proposals keep their own parser (proposal.cjs).
// Parsing never consults the network or a model and never substitutes one module for another.
const {registry}=require('../project-engine/module-registry.cjs');
const {kinds}=require('../project-engine/project.cjs');
const {WIDTH,HEIGHT}=require('../project-engine/layout.cjs');
const {parseProposal}=require('./proposal.cjs');

const SCHEMA_V1='chipdip.project-proposal.v1';
const SCHEMA_V2='chipdip.project-proposal.v2';
const MAX_BYTES=32768,MAX_STAGES=16,MAX_CONTROLS=16;
// Typed rejection categories. Only these fixed strings may be forwarded to a model repair prompt.
const REASONS=Object.freeze(['SIZE_OR_TYPE','JSON_SYNTAX','SCHEMA','FIELDS','NAME','TONE','STAGE_LIST','STAGE_ID','DUPLICATE_ID',
 'UNKNOWN_MODULE','UNKNOWN_PARAMETER','OUT_OF_RANGE','PARAMETER_BUDGET','PANEL','CONTROL','UNBOUND_CONTROL','DUPLICATE_BINDING',
 'CONTROL_GEOMETRY','EXPORT_ID_COLLISION','BASE_PROJECT','STALE_REVISION']);

class ProposalError extends Error{
 constructor(reason,path){
  super('AI proposal rejected: '+reason+(path?' at '+path:''));
  if(!REASONS.includes(reason))throw TypeError('Unknown proposal reason');
  this.name='ProposalError';this.code=reason==='STALE_REVISION'?'AI_PROPOSAL_STALE':'AI_PROPOSAL_INVALID';
  this.phase=reason==='STALE_REVISION'?'apply':'validation';this.reason=reason;
  // Paths use fixed field names and indices only, never model-supplied keys or values.
  if(path)this.path=path;
 }
}
const reject=(reason,path)=>{throw new ProposalError(reason,path);};
const isObject=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
function exact(o,required,optional=[],path){
 if(!isObject(o))reject('FIELDS',path);
 const keys=Object.keys(o);
 if(!required.every(k=>Object.hasOwn(o,k))||keys.some(k=>!required.includes(k)&&!optional.includes(k)))reject('FIELDS',path);
}
// Plain text only: no C0/C1 controls, bidirectional overrides, zero-width or BOM characters.
// Other characters (quotes, angle brackets, braces) stay inert data: every consumer escapes them.
const UNSAFE_TEXT=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;
function text(v,max,reason,path){
 if(typeof v!=='string'||!v.trim()||v.length>max||UNSAFE_TEXT.test(v)||v.trim()!==v)reject(reason,path);
 return v;
}
const ID=/^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const color=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v);

function readJson(raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>MAX_BYTES)reject('SIZE_OR_TYPE');
 try{return JSON.parse(raw);}catch{reject('JSON_SYNTAX');}
}
function tone(project,path){
 if(!finite(project.toneHz)||project.toneHz<20||project.toneHz>18000||!finite(project.inputDb)||project.inputDb<-60||project.inputDb>-6)reject('TONE',path);
}
function stage(s,i,seen){
 const path='project.stages['+i+']';
 exact(s,['id','module','parameters'],[],path);
 if(typeof s.id!=='string'||!ID.test(s.id))reject('STAGE_ID',path+'.id');
 if(seen.has(s.id))reject('DUPLICATE_ID',path+'.id');seen.add(s.id);
 // Exact registry match only; never fuzzy, case-folded or aliased.
 if(typeof s.module!=='string'||!Object.hasOwn(registry,s.module))reject('UNKNOWN_MODULE',path+'.module');
 if(!isObject(s.parameters))reject('FIELDS',path+'.parameters');
 const specs=registry[s.module].parameters,parameters={};
 for(const key of Object.keys(s.parameters)){
  if(!Object.hasOwn(specs,key))reject('UNKNOWN_PARAMETER',path+'.parameters');
  const v=s.parameters[key],spec=specs[key];
  // Bounded means rejected when out of range, never clamped.
  if(!finite(v)||v<spec.min||v>spec.max)reject('OUT_OF_RANGE',path+'.parameters');
  parameters[key]=v;
 }
 return {id:s.id,module:s.module,parameters};
}
function panel(p){
 exact(p,['width','height','background','accent'],[],'project.panel');
 if(!int(p.width,320,1200)||!int(p.height,240,1200)||!color(p.background)||!color(p.accent))reject('PANEL','project.panel');
 return {width:p.width,height:p.height,background:p.background.toLowerCase(),accent:p.accent.toLowerCase()};
}
function controls(list,stages,box){
 if(!Array.isArray(list)||list.length>MAX_CONTROLS)reject('CONTROL','project.controls');
 const byId=new Map(stages.map(s=>[s.id,s])),bindings=new Set(),placed=[];
 return list.map((c,i)=>{
  const path='project.controls['+i+']';
  exact(c,['type','label','stage','parameter','x','y'],[],path);
  if(c.type!=='knob'&&c.type!=='slider')reject('CONTROL',path+'.type');
  text(c.label,40,'CONTROL',path+'.label');
  if(typeof c.stage!=='string'||typeof c.parameter!=='string')reject('UNBOUND_CONTROL',path);
  const s=byId.get(c.stage);
  if(!s||!Object.hasOwn(registry[s.module].parameters,c.parameter))reject('UNBOUND_CONTROL',path);
  const binding=JSON.stringify([c.stage,c.parameter]);
  if(bindings.has(binding))reject('DUPLICATE_BINDING',path);bindings.add(binding);
  if(!int(c.x,0,box.width-WIDTH)||!int(c.y,0,box.height-HEIGHT))reject('CONTROL_GEOMETRY',path);
  if(placed.some(q=>c.x<q.x+WIDTH&&c.x+WIDTH>q.x&&c.y<q.y+HEIGHT&&c.y+HEIGHT>q.y))reject('CONTROL_GEOMETRY',path);
  placed.push({x:c.x,y:c.y});
  return {type:c.type,label:c.label,stage:c.stage,parameter:c.parameter,x:c.x,y:c.y};
 });
}
// v1 envelopes are validated by the unchanged v1 parser, so acceptance is identical to before;
// failures are only re-labelled with a typed category. They map to stages with no controls.
const V1_REASONS=Object.freeze({'Invalid proposal JSON':'JSON_SYNTAX','Unexpected proposal fields':'FIELDS','Unsupported proposal schema':'SCHEMA',
 'Invalid module list':'STAGE_LIST','Invalid tone or chain':'TONE'});
function legacyProposal(raw,q){
 let v1;
 try{v1=parseProposal(raw);}catch(e){
  if(Object.hasOwn(V1_REASONS,e.message))reject(V1_REASONS[e.message]);
  if(e.message==='Invalid project name or schema')reject(q?.version!==1?'FIELDS':'NAME','project');
  const ids=new Set();
  if(Array.isArray(q?.modules))q.modules.forEach((m,i)=>{
   const path='project.stages['+i+']';
   if(typeof m?.id!=='string'||!m.id||m.id.length>100)reject('STAGE_ID',path+'.id');
   if(ids.has(m.id))reject('DUPLICATE_ID',path+'.id');ids.add(m.id);
   if(typeof m.kind!=='string'||!Object.hasOwn(kinds,m.kind))reject('UNKNOWN_MODULE',path+'.module');
   if(!finite(m.value)||m.value<kinds[m.kind].min||m.value>kinds[m.kind].max)reject('OUT_OF_RANGE',path+'.parameters');
  });
  reject('FIELDS','project');
 }
 return {schema:SCHEMA_V1,project:{name:v1.name,toneHz:v1.toneHz,inputDb:v1.inputDb,stages:v1.modules.map(m=>({id:m.id,module:m.kind,parameters:{value:m.value}})),controls:[],panel:null}};
}
// Returns a normalized, frozen-shape proposal: {schema, project:{name,toneHz,inputDb,stages,controls,panel|null}}.
function parseProposalV2(raw){
 const p=readJson(raw);
 if(!isObject(p))reject('FIELDS');
 if(p.schema!==SCHEMA_V2&&p.schema!==SCHEMA_V1)reject('SCHEMA','schema');
 exact(p,['schema','project'],[],'');
 const legacy=p.schema===SCHEMA_V1,q=p.project;
 if(legacy)return legacyProposal(raw,q);
 exact(q,['name','toneHz','inputDb','stages','controls','panel'],[],'project');
 text(q.name,100,'NAME','project.name');tone(q,'project');
 if(!Array.isArray(q.stages)||q.stages.length<1||q.stages.length>MAX_STAGES)reject('STAGE_LIST','project.stages');
 const seen=new Set(),stages=q.stages.map((s,i)=>stage(s,i,seen));
 const box=panel(q.panel);
 return {schema:SCHEMA_V2,project:{name:q.name,toneHz:q.toneHz,inputDb:q.inputDb,stages,controls:controls(q.controls,stages,box),panel:box}};
}
function proposalContractV2(){
 return {schema:SCHEMA_V2,limits:{bytes:MAX_BYTES,stages:MAX_STAGES,controls:MAX_CONTROLS,controlWidth:WIDTH,controlHeight:HEIGHT},
  example:{schema:SCHEMA_V2,project:{name:'Example',toneHz:440,inputDb:-18,
   stages:[{id:'drive',module:'overdrive',parameters:{value:registry.overdrive.parameters.value.default}},{id:'level',module:'gain',parameters:{value:-6}}],
   controls:[{type:'knob',label:'Drive',stage:'drive',parameter:'value',x:24,y:40},{type:'slider',label:'Level',stage:'level',parameter:'value',x:144,y:40}],
   panel:{width:480,height:240,background:'#202024',accent:'#dcef48'}}},
  modules:Object.entries(registry).map(([module,v])=>({module,parameters:Object.entries(v.parameters).map(([id,s])=>({id,min:s.min,max:s.max,default:s.default}))}))};
}
module.exports={parseProposalV2,proposalContractV2,ProposalError,REASONS,SCHEMA_V1,SCHEMA_V2};
