'use strict';
const {makeTransport,fail,checkPrompt}=require('./transport.cjs');
const {proposalContract}=require('./proposal.cjs');
const MODEL='qwen2.5-coder:3b';
function proposalSchema(){
 const {schema,supportedModules}=proposalContract();
 return {type:'object',additionalProperties:false,required:['schema','project'],properties:{
  schema:{const:schema},project:{type:'object',additionalProperties:false,required:['version','name','toneHz','inputDb','modules'],properties:{
   version:{const:1},name:{type:'string',minLength:1,maxLength:100},toneHz:{type:'number',minimum:20,maximum:18000},inputDb:{type:'number',minimum:-60,maximum:-6},
   modules:{type:'array',maxItems:16,items:{oneOf:supportedModules.map(m=>({type:'object',additionalProperties:false,required:['id','kind','value'],properties:{id:{type:'string',minLength:1,maxLength:100},kind:{const:m.kind},value:{type:'number',minimum:m.min,maximum:m.max}}}))}}
  }}
 }};
}
function makeOllamaAdapter({baseUrl='http://127.0.0.1:11434',fetchImpl,proposalVersion=1}={}){
 if(![1,2].includes(proposalVersion))fail('INVALID_PROPOSAL_VERSION');
 const format=proposalVersion===1?proposalSchema():require('./proposal-engine-v2.cjs').proposalSchemaV2();
 const request=makeTransport({baseUrl,fetchImpl});let busy=false;
 return Object.freeze({model:MODEL,async generateText(prompt){
  checkPrompt(prompt);if(busy)fail('AI_BUSY');busy=true;
  try{
   const result=await request('POST','/api/generate',{model:MODEL,prompt,stream:false,format,options:{temperature:0,num_ctx:proposalVersion===1?4096:8192,num_predict:proposalVersion===1?1024:3072}},240000);
   if(result?.model!==MODEL||result.done!==true||result.done_reason==='length'||typeof result.response!=='string')fail('AI_RESPONSE');
   return result.response;
  }finally{busy=false;}
 }});
}
module.exports={makeOllamaAdapter,proposalSchema,MODEL};
