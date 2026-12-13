'use strict';
const {makeTransport,fail,checkPrompt}=require('./transport.cjs');
const {proposalContract}=require('./proposal.cjs');
const MODEL='qwen2.5-coder:3b';
const BASIC_TIMEOUT_MS=240000,ADVANCED_TIMEOUT_MS=600000;
async function checkOllamaReady({baseUrl='http://127.0.0.1:11434',fetchImpl,signal}={}){
 const request=makeTransport({baseUrl,fetchImpl});
 const result=await request('GET','/api/tags',undefined,5000,signal);
 if(!Array.isArray(result?.models))fail('AI_RESPONSE');
 if(!result.models.some(m=>m?.name===MODEL||m?.model===MODEL))fail('AI_MODEL_MISSING');
 return {ready:true,model:MODEL};
}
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
 return Object.freeze({model:MODEL,async generateText(prompt,{signal}={}){
  checkPrompt(prompt);if(busy)fail('AI_BUSY');busy=true;
  try{
   const result=await request('POST','/api/generate',{model:MODEL,prompt,stream:false,format,options:{temperature:0,num_ctx:proposalVersion===1?4096:8192,num_predict:proposalVersion===1?1024:3072}},proposalVersion===1?BASIC_TIMEOUT_MS:ADVANCED_TIMEOUT_MS,signal);
   if(result?.model!==MODEL||result.done!==true||result.done_reason==='length'||typeof result.response!=='string')fail('AI_RESPONSE');
   return result.response;
  }finally{busy=false;}
 }});
}
module.exports={makeOllamaAdapter,proposalSchema,MODEL,checkOllamaReady,BASIC_TIMEOUT_MS,ADVANCED_TIMEOUT_MS};
