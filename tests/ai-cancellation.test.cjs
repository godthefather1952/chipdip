'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {makeTransport}=require('../packages/ai-engine/transport.cjs');
const {makeOllamaAdapter}=require('../packages/ai-engine/ollama.cjs');
const {createProposalEngine}=require('../packages/ai-engine/proposal-engine-v2.cjs');
test('pre-aborted local request never calls provider',async()=>{
 const c=new AbortController();c.abort();
 let calls=0;const request=makeTransport({baseUrl:'http://127.0.0.1:11434',fetchImpl:async()=>{calls++;return Response.json({});}});
 await assert.rejects(request('GET','/api/tags',undefined,5000,c.signal),{code:'AI_CANCELLED'});assert.equal(calls,0);
});
test('cancel in-flight Ollama request, release adapter busy lock, retain timeout semantics',async()=>{
 const c=new AbortController();let entered;const started=new Promise(r=>entered=r);let count=0;
 const adapter=makeOllamaAdapter({fetchImpl:async(_url,{signal})=>{
  if(++count===1){entered();return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));}
  return Response.json({model:'qwen2.5-coder:3b',done:true,response:'{}'});
 }});
 const pending=adapter.generateText('Test',{signal:c.signal});await started;c.abort();
 await assert.rejects(pending,{code:'AI_CANCELLED'});assert.equal(await adapter.generateText('Retry'),'{}');
});
test('cancelled proposal cannot be translated or enter repair loop even with an adapter that ignores signal',async()=>{
 const c=new AbortController();let calls=0;const engine=createProposalEngine({async generateText(){calls++;c.abort();return 'not JSON';}});
 await assert.rejects(engine.generate('Create gain',{signal:c.signal}),/AI_CANCELLED/);assert.equal(calls,1);
});
