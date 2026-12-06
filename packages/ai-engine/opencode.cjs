'use strict';
// Official OpenCode V2 server API. Never call the free-model gateway directly.
const {makeTransport,fail,checkPrompt}=require('./transport.cjs');
const MODEL=Object.freeze({providerID:'opencode',id:'big-pickle'});
function makeOpenCodeAdapter({baseUrl,password,fetchImpl}={}){
 if(typeof password!=='string'||password.length<16||password.length>256||/[\r\n]/.test(password))fail('INVALID_SERVER_AUTH');
 const authorization='Basic '+Buffer.from('opencode:'+password).toString('base64');
 const request=makeTransport({baseUrl,fetchImpl,headers:{authorization}});let busy=false;
 return Object.freeze({model:'opencode/big-pickle',async generateText(prompt){
  checkPrompt(prompt);if(busy)fail('AI_BUSY');busy=true;let id;
  try{
   const created=await request('POST','/api/session',{title:'CHIPDIP synthetic test',model:MODEL,permissions:[{action:'*',resource:'*',effect:'deny'}]});
   const s=created?.data;
   if(typeof s?.id!=='string'||!/^ses[A-Za-z0-9_-]{1,128}$/.test(s.id))fail('AI_SESSION');
   id=s.id;
   if(s.model?.id!==MODEL.id||s.model?.providerID!==MODEL.providerID)fail('AI_MODEL_MISMATCH');
   const result=await request('POST','/api/session/'+id+'/generate',{prompt},180000);
   if(typeof result?.data?.text!=='string')fail('AI_RESPONSE');
   // A zero-cost response is required; no alternative model or provider is attempted.
   if(result.data.cost!==0)fail('AI_NONZERO_OR_UNKNOWN_COST');
   return result.data.text;
  }finally{
   try{if(id)await request('DELETE','/api/session/'+id,undefined,10000);}
   finally{busy=false;}
  }
 }});
}
module.exports={makeOpenCodeAdapter,MODEL};
