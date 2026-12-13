'use strict';
class AIError extends Error{constructor(code,status){super(code);this.name='AIError';this.code=code;if(Number.isInteger(status))this.status=status;}}
const fail=code=>{throw new AIError(code);};
function loopback(baseUrl){
 try{
  const u=new URL(baseUrl);
  if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.username||u.password||u.pathname!=='/'||u.search||u.hash)fail('INVALID_SERVER');
  return u.origin;
 }catch{fail('INVALID_SERVER');}
}
function makeTransport({baseUrl,headers={},fetchImpl=globalThis.fetch}){
 const origin=loopback(baseUrl);
 if(typeof fetchImpl!=='function')fail('INVALID_TRANSPORT');
 return async function request(method,route,body,timeout=15000,cancellation){
  const deadline=AbortSignal.timeout(timeout),signal=cancellation?AbortSignal.any([deadline,cancellation]):deadline;
  if(cancellation?.aborted)fail('AI_CANCELLED');
  try{
   const r=await fetchImpl(origin+route,{method,headers:{'content-type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body),signal,redirect:'error'});
   if(!r.ok){if(r.body)await r.body.cancel().catch(()=>{});throw new AIError(r.status===401||r.status===403?'AI_AUTH':r.status===429?'AI_RATE_LIMIT':'AI_HTTP',r.status);}
   if(r.status===204)return null;
   if(!r.body)fail('AI_RESPONSE');
   const reader=r.body.getReader();const chunks=[];let size=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>262144){await reader.cancel();fail('AI_RESPONSE_LIMIT');}chunks.push(Buffer.from(value));}}
   finally{reader.releaseLock();}
   if(cancellation?.aborted)fail('AI_CANCELLED');
   try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{fail('AI_RESPONSE');}
  }catch(e){if(cancellation?.aborted)fail('AI_CANCELLED');if(e instanceof AIError)throw e;fail(signal.aborted?'AI_TIMEOUT':'AI_TRANSPORT');}
 };
}
function checkPrompt(prompt){if(typeof prompt!=='string'||!prompt.trim()||Buffer.byteLength(prompt)>16384)fail('INVALID_PROMPT');}
module.exports={AIError,fail,makeTransport,checkPrompt};
