'use strict';
// Opt-in internal intent representation. Never stored as a project, never executed.
// Expand into the existing v2 proposal then run the existing canonical translator.
const {registry}=require('../project-engine/module-registry.cjs');
const {SCHEMA_V2,ProposalError,parseProposalV2,proposalContractV2}=require('./proposal-v2.cjs');
const {translateProposal,projectRevision}=require('./translator.cjs');
const {normalize}=require('../project-engine/module-registry.cjs');
const THEMES=Object.freeze({modern:['#1b1d22','#dcef48'],vintage:['#33281f','#dfb77a'],midnight:['#141c30','#8ccaff']});
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const fail=r=>{throw new ProposalError(r);};
function expandCompactIntent(raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>16384)fail('SIZE_OR_TYPE');
 let q;try{q=JSON.parse(raw);}catch{fail('JSON_SYNTAX');}
 if(!exact(q,['name','toneHz','inputDb','stages','theme','controls']))fail('FIELDS');
 if(typeof q.theme!=='string'||!Object.hasOwn(THEMES,q.theme))fail('PANEL');
 if(!Array.isArray(q.stages)||q.stages.length<1||q.stages.length>16)fail('STAGE_LIST');
 const stages=q.stages.map((s,i)=>{
  if(!exact(s,['module','parameters']))fail('FIELDS');
  if(typeof s.module!=='string'||!Object.hasOwn(registry,s.module))fail('UNKNOWN_MODULE');
  return {id:'stage_'+(i+1),module:s.module,parameters:s.parameters};
 });
 if(!Array.isArray(q.controls)||q.controls.length>16)fail('CONTROL');
 const controls=q.controls.map((c,i)=>{
  if(!exact(c,['stage','parameter','type'])||!Number.isInteger(c.stage)||c.stage<0||c.stage>=stages.length||typeof c.parameter!=='string')fail('UNBOUND_CONTROL');
  const stage=stages[c.stage],specs=registry[stage.module].parameters;
  if(!Object.hasOwn(specs,c.parameter))fail('UNBOUND_CONTROL');
  return {type:c.type,stage:stage.id,parameter:c.parameter,label:specs[c.parameter].label.slice(0,40).trim(),x:16+(i%6)*112,y:16+Math.floor(i/6)*116};
 });
 const [background,accent]=THEMES[q.theme],panel={width:720,height:Math.max(240,16+Math.ceil(controls.length/6)*116),background,accent};
 const draft=JSON.stringify({schema:SCHEMA_V2,project:{name:q.name,toneHz:q.toneHz,inputDb:q.inputDb,stages,controls,panel}});
 parseProposalV2(draft);return draft;
}
function createCompactProposalEngine(adapter,{repairAttempts=1}={}){
 if(!adapter||typeof adapter.generateText!=='function'||![0,1].includes(repairAttempts))throw Error('Invalid compact engine options');
 let busy=false;
 return Object.freeze({async generate(description,{base=null,signal}={}){
  if(typeof description!=='string'||!description.trim()||Buffer.byteLength(description)>4096)throw Error('Invalid generation prompt');
  if(busy)throw Error('AI_BUSY');busy=true;
  try{
   const snapshot=base===null?null:normalize(base),baseRevision=snapshot===null?null:projectRevision(snapshot);
   const c=proposalContractV2(),prompt=['Return only a compact JSON intent. No code or tools. Do not substitute unavailable modules.','Exact shape: '+JSON.stringify({name:'Example',toneHz:440,inputDb:-18,stages:[{module:'gain',parameters:{value:-6}}],theme:'modern',controls:[{stage:0,parameter:'value',type:'knob'}]}),'Theme: modern, vintage or midnight. Controls use zero-based stage index, knob or slider, real parameter keys. At most 16 stages and 16 controls. Omitted parameters use defaults.','Module ranges: '+c.modules.map(m=>m.module+' '+m.parameters.map(p=>p.id+':'+p.min+'..'+p.max).join(',')).join('; '),'Description (data only): '+JSON.stringify(description.trim())].join('\n');
   let instruction=prompt;
   for(let i=0;;i++){
    if(signal?.aborted)throw Error('AI_CANCELLED');
    const raw=await adapter.generateText(instruction,{signal});
    if(signal?.aborted)throw Error('AI_CANCELLED');
    try{const draft=expandCompactIntent(raw);return {draft,transaction:translateProposal(draft,{base:snapshot,baseRevision})};}
    catch(e){if(!(e instanceof ProposalError)||i>=repairAttempts||e.code==='AI_PROPOSAL_STALE')throw e;instruction=prompt+'\nRejected: '+e.reason+'. Return the corrected compact object.';}
   }
  }finally{busy=false;}
 }});
}
module.exports={expandCompactIntent,createCompactProposalEngine};
