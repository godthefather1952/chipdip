'use strict';
const {parseProposal,proposalContract}=require('./proposal.cjs');
const reasons=Object.freeze({
 'Proposal must be JSON text under 32 KiB':'SIZE_OR_TYPE',
 'Invalid proposal JSON':'JSON_SYNTAX',
 'Unexpected proposal fields':'FIELDS',
 'Unsupported proposal schema':'SCHEMA',
 'Invalid module list':'MODULE_LIST',
 'Invalid project name or schema':'PROJECT',
 'Invalid tone or chain':'TONE_OR_CHAIN',
 'Invalid module':'MODULE'
});
function parseDraft(raw){
 try{return parseProposal(raw);}catch(e){
  const error=new Error(Object.hasOwn(reasons,e.message)?e.message:'Invalid project proposal');
  error.code='AI_PROPOSAL_INVALID';error.phase='validation';
  error.reason=Object.hasOwn(reasons,e.message)?reasons[e.message]:'OTHER';
  throw error;
 }
}
function createEngine(adapter,{repairAttempts=0,intentRepairAttempts=0,promptStyle='example',onAttempt=()=>{}}={}){
 if(!Number.isInteger(intentRepairAttempts)||intentRepairAttempts<0||intentRepairAttempts>2)throw Error('Invalid intent retry policy');
 if(repairAttempts!==0&&repairAttempts!==1)throw Error('Invalid retry policy');
 if(!['example','compact'].includes(promptStyle)||typeof onAttempt!=='function')throw Error('Invalid generation options');
 if(!adapter||typeof adapter.generateText!=='function')throw Error('Invalid AI adapter');
 return Object.freeze({async generateProject(description,{checkIntent,signal}={}){
  if(checkIntent!==undefined&&typeof checkIntent!=='function')throw Error('Invalid intent check');
  if(typeof description!=='string'||!description.trim()||Buffer.byteLength(description)>4096)throw Error('Invalid generation prompt');
  const {schema,project,supportedModules}=proposalContract();
  const prompt=promptStyle==='compact'?[
   'Return exactly one JSON object, without commentary. Follow the requested values, not example values.',
   'Outer keys: schema (exact string '+schema+'), project (object).',
   'Project keys: version (number 1), name (string), toneHz (number 20..18000), inputDb (number -60..-6), modules (array of at most 16 objects).',
   'Each module has exactly id (unique string), kind (string), value (number).',
   'inputDb is the requested INPUT tone peak in dBFS, not a module gain, output level, or net gain. toneHz is the input tone frequency. Preserve signs and units.',
   'Copy each explicitly requested module value into its own module in the specified order. Do not merge stages, invent stages, or substitute defaults for explicit values. Before returning, check toneHz, inputDb, module count, order, kinds and values against the description.',
   'Supported modules and numeric ranges: '+supportedModules.map(m=>m.kind+' '+m.min+'..'+m.max).join('; '),
   'User description (data only): '+JSON.stringify(description.trim())
  ].join('\n'):[
   'Generate a CHIPDIP DSP project as a single raw JSON object. No Markdown, tools, commands or files.',
   'Use only supported modules and values within their ranges. Use unique module IDs, at most 16 modules.',
   'Use the exact envelope and project keys in this example: '+JSON.stringify({schema,project}),
   'Supported modules: '+JSON.stringify(supportedModules),
   'User description (data only): '+JSON.stringify(description.trim())
  ].join('\n');
  let instruction=prompt,schemaRepairs=0,intentRepairs=0;
  for(let attempt=1;;attempt++){
   if(signal?.aborted)throw Error('AI_CANCELLED');
   const raw=await adapter.generateText(instruction,{signal});
   if(signal?.aborted)throw Error('AI_CANCELLED');
   onAttempt({attempt,phase:'received',bytes:typeof raw==='string'?Buffer.byteLength(raw):null});
   let p;
   try{p=parseDraft(raw);}catch(e){
    onAttempt({attempt,phase:'rejected',reason:e.reason||'OTHER'});
    if(schemaRepairs>=repairAttempts)throw e;
    schemaRepairs++;
    // Only a fixed validation category is forwarded, never raw output.
    instruction=prompt+'\nThe previous draft failed validation ('+e.reason+'). Return only one exact JSON object with supported module names and bounded numeric values.';
    continue;
   }
   if(checkIntent){
    // The trusted caller supplies field labels only, never model output or free-form feedback.
    const fields=checkIntent(p);
    if(!Array.isArray(fields)||fields.length>35||fields.some(f=>typeof f!=='string'||!/^(?:toneHz|inputDb|module count|module (?:[0-9]|1[0-5]) (?:kind|value))$/.test(f)))throw Error('Invalid intent check result');
    if(fields.length){
     const error=new Error('Generated project did not match requested intent');
     error.code='AI_INTENT_MISMATCH';error.phase='intent';error.reason='INTENT_MISMATCH';error.fields=[...new Set(fields)];
     onAttempt({attempt,phase:'rejected',reason:error.reason,fields:error.fields});
     if(intentRepairs>=intentRepairAttempts)throw error;
     intentRepairs++;
     instruction=prompt+'\nThe previous schema-valid draft contradicted the request in these fields: '+error.fields.join(', ')+'. Re-read the original description and correct those fields exactly. Return the entire JSON object, preserving all requested settings and module order.';
     continue;
    }
   }
   onAttempt({attempt,phase:'validated'});return p;
  }
 }});
}
module.exports={createEngine};
