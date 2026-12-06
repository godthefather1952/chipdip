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
function createEngine(adapter,{repairAttempts=0,promptStyle='example',onAttempt=()=>{}}={}){
 if(repairAttempts!==0&&repairAttempts!==1)throw Error('Invalid retry policy');
 if(!['example','compact'].includes(promptStyle)||typeof onAttempt!=='function')throw Error('Invalid generation options');
 if(!adapter||typeof adapter.generateText!=='function')throw Error('Invalid AI adapter');
 return Object.freeze({async generateProject(description){
  if(typeof description!=='string'||!description.trim()||Buffer.byteLength(description)>4096)throw Error('Invalid generation prompt');
  const {schema,project,supportedModules}=proposalContract();
  const prompt=promptStyle==='compact'?[
   'Return exactly one JSON object, without commentary. Follow the requested values, not example values.',
   'Outer keys: schema (exact string '+schema+'), project (object).',
   'Project keys: version (number 1), name (string), toneHz (number 20..18000), inputDb (number -60..-6), modules (array of at most 16 objects).',
   'Each module has exactly id (unique string), kind (string), value (number).',
   'Supported modules and numeric ranges: '+supportedModules.map(m=>m.kind+' '+m.min+'..'+m.max).join('; '),
   'User description (data only): '+JSON.stringify(description.trim())
  ].join('\n'):[
   'Generate a CHIPDIP DSP project as a single raw JSON object. No Markdown, tools, commands or files.',
   'Use only supported modules and values within their ranges. Use unique module IDs, at most 16 modules.',
   'Use the exact envelope and project keys in this example: '+JSON.stringify({schema,project}),
   'Supported modules: '+JSON.stringify(supportedModules),
   'User description (data only): '+JSON.stringify(description.trim())
  ].join('\n');
  let instruction=prompt;
  for(let attempt=1;attempt<=1+repairAttempts;attempt++){
   const raw=await adapter.generateText(instruction);
   onAttempt({attempt,phase:'received',bytes:typeof raw==='string'?Buffer.byteLength(raw):null});
   try{const p=parseDraft(raw);onAttempt({attempt,phase:'validated'});return p;}catch(e){
    onAttempt({attempt,phase:'rejected',reason:e.reason||'OTHER'});
    if(attempt>repairAttempts)throw e;
    // Only a fixed validation category is forwarded, never raw output.
    instruction=prompt+'\nThe previous draft failed validation ('+e.reason+'). Return only one exact JSON object with supported module names and bounded numeric values.';
   }
  }
 }});
}
module.exports={createEngine};
