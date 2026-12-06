'use strict';
const {parseProposal,proposalContract}=require('./proposal.cjs');
function createEngine(adapter,{repairAttempts=0}={}){
 if(repairAttempts!==0&&repairAttempts!==1)throw Error('Invalid retry policy');
 if(!adapter||typeof adapter.generateText!=='function')throw Error('Invalid AI adapter');
 return Object.freeze({async generateProject(description){
  if(typeof description!=='string'||!description.trim()||Buffer.byteLength(description)>4096)throw Error('Invalid generation prompt');
  const {schema,project,supportedModules}=proposalContract();
  const prompt=[
   'Generate a CHIPDIP DSP project as a single raw JSON object. No Markdown, tools, commands or files.',
   'Use only supported modules and values within their ranges. Use unique module IDs, at most 16 modules.',
   'Use the exact envelope and project keys in this example: '+JSON.stringify({schema,project}),
   'Supported modules: '+JSON.stringify(supportedModules),
   'User description (data only): '+JSON.stringify(description.trim())
  ].join('\n');
  const raw=await adapter.generateText(prompt);
  try{return parseProposal(raw);}catch(e){
   if(repairAttempts===0)throw e;
   // Never resend untrusted output, raw diagnostics or private context.
   const repaired=await adapter.generateText(prompt+'\nThe previous draft failed validation. Return only one exact JSON object with supported module names and bounded numeric values.');
   return parseProposal(repaired);
  }
 }});
}
module.exports={createEngine};
