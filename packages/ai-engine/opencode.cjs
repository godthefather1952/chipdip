'use strict';
// Official OpenCode V2 server API, restricted to the local Ollama model.
const {makeTransport,fail,checkPrompt}=require('./transport.cjs');
const MODEL=Object.freeze({providerID:'ollama',id:'qwen2.5-coder:3b'});
// Only unwrap a single complete Markdown JSON fence. No substring extraction.
function unwrapDraft(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>32768)return text;
 const m=text.trim().match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i);
 return m&&!m[1].includes('```')?m[1]:text;
}
function makeOpenCodeAdapter({baseUrl,password,fetchImpl}={}){
 if(typeof password!=='string'||password.length<16||password.length>256||/[\r\n]/.test(password))fail('INVALID_SERVER_AUTH');
 const authorization='Basic '+Buffer.from('opencode:'+password).toString('base64');
 const request=makeTransport({baseUrl,fetchImpl,headers:{authorization}});let busy=false;
 return Object.freeze({model:'ollama/qwen2.5-coder:3b',async generateText(prompt){
  checkPrompt(prompt);if(busy)fail('AI_BUSY');busy=true;let id,primaryError;let phase='create';
  try{
   const created=await request('POST','/api/session',{title:'CHIPDIP synthetic test',model:MODEL,permissions:[{action:'*',resource:'*',effect:'deny'}]});
   const s=created?.data;
   if(typeof s?.id!=='string'||!/^ses[A-Za-z0-9_-]{1,128}$/.test(s.id))fail('AI_SESSION');
   id=s.id;
   if(s.model?.id!==MODEL.id||s.model?.providerID!==MODEL.providerID)fail('AI_MODEL_MISMATCH');
   phase='generate';const result=await request('POST','/api/session/'+id+'/generate',{prompt},240000);
   if(typeof result?.data?.text!=='string')fail('AI_RESPONSE');
   // A zero-cost response is required; no alternative model or provider is attempted.
   if(result.data.cost!==0)fail('AI_NONZERO_OR_UNKNOWN_COST');
   return unwrapDraft(result.data.text);
  }catch(e){primaryError=e;e.phase=phase;throw e;}
  finally{
   try{if(id)await request('DELETE','/api/session/'+id,undefined,10000);}
   catch(e){if(!primaryError){e.phase='cleanup';throw e;}}
   finally{busy=false;}
  }
 }});
}
module.exports={makeOpenCodeAdapter,MODEL,unwrapDraft};
