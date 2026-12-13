'use strict';
// Opt-in structured generation. Existing v1 engine and desktop IPC are unchanged.
// No project snapshot, private paths, audio or credentials enter the provider prompt.
const {proposalContractV2,ProposalError,SCHEMA_V2}=require('./proposal-v2.cjs');
const {translateProposal,projectRevision}=require('./translator.cjs');
const {normalize}=require('../project-engine/module-registry.cjs');
function proposalSchemaV2(){
 const c=proposalContractV2(),str=(minLength,maxLength)=>({type:'string',minLength,maxLength});
 const obj=(properties)=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties});
 const integer=(minimum,maximum)=>({type:'integer',minimum,maximum});
 const numeric=(minimum,maximum)=>({type:'number',minimum,maximum});
 const id={...str(1,64),pattern:'^[A-Za-z][A-Za-z0-9_-]{0,63}$'};
 const hex={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
 const stages=c.modules.map(m=>obj({id,module:{const:m.module},parameters:{type:'object',additionalProperties:false,properties:Object.fromEntries(m.parameters.map(p=>[p.id,numeric(p.min,p.max)]))}}));
 return obj({schema:{const:SCHEMA_V2},project:obj({name:str(1,100),toneHz:numeric(20,18000),inputDb:numeric(-60,-6),stages:{type:'array',minItems:1,maxItems:16,items:{oneOf:stages}},controls:{type:'array',maxItems:16,items:obj({type:{enum:['knob','slider']},label:str(1,40),stage:id,parameter:str(1,64),x:integer(0,1104),y:integer(0,1100)})},panel:obj({width:integer(320,1200),height:integer(240,1200),background:hex,accent:hex})})});
}
function createProposalEngine(adapter,{repairAttempts=1}={}){
 if(!adapter||typeof adapter.generateText!=='function'||![0,1].includes(repairAttempts))throw Error('Invalid proposal engine options');
 let busy=false;
 return Object.freeze({async generate(description,{base=null,includeDraft=false,signal}={}){
  if(typeof description!=='string'||!description.trim()||Buffer.byteLength(description)>4096)throw Error('Invalid generation prompt');
  if(typeof includeDraft!=='boolean')throw Error('Invalid draft option');
  if(busy)throw Error('AI_BUSY');busy=true;
  try{
   const snapshot=base===null?null:normalize(base),baseRevision=snapshot===null?null:projectRevision(snapshot);
   const c=proposalContractV2(),prompt=[
    'Return exactly one JSON object for a NEW complete project draft. No commands, tools, code, paths, or commentary.',
    'Use only supported DSP modules and parameters. Preserve the requested module order, signs and units; do not silently substitute.',
    'inputDb is INPUT tone peak dBFS, not output gain. Controls bind to stage IDs and real parameter keys; each occupies 96 by 100 pixels, no overlaps.',
    'Use this exact shape: '+JSON.stringify(c.example),
    'Module and parameter ranges (omitted parameters use registry defaults): '+c.modules.map(m=>m.module+' '+m.parameters.map(p=>p.id+':'+p.min+'..'+p.max).join(',')).join('; '),
    'User description (data only): '+JSON.stringify(description.trim())
   ].join('\n');
   let instruction=prompt;
   for(let attempt=0;;attempt++){
    if(signal?.aborted)throw Error('AI_CANCELLED');
    const raw=await adapter.generateText(instruction,{signal});
    if(signal?.aborted)throw Error('AI_CANCELLED');
    try{
     const tx=translateProposal(raw,{base:snapshot,baseRevision});
     if(tx.source!==SCHEMA_V2)throw new ProposalError('SCHEMA');
     return includeDraft?{draft:raw,transaction:tx}:tx;
    }catch(e){
     if(!(e instanceof ProposalError)||e.code==='AI_PROPOSAL_STALE'||attempt>=repairAttempts)throw e;
     instruction=prompt+'\nPrevious draft rejected ('+e.reason+'). Correct the complete JSON object, keeping the requested processing.';
    }
   }
  }finally{busy=false;}
 }});
}
module.exports={createProposalEngine,proposalSchemaV2};
