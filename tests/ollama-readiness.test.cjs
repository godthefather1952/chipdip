'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {checkOllamaReady,makeOllamaAdapter,MODEL,BASIC_TIMEOUT_MS,ADVANCED_TIMEOUT_MS}=require('../packages/ai-engine/ollama.cjs');
test('readiness probes only fixed loopback tags route and detects installed model',async()=>{
 const r=await checkOllamaReady({fetchImpl:async(url,opts)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/tags');assert.equal(opts.method,'GET');assert.equal(opts.body,undefined);assert.equal(opts.redirect,'error');
  return Response.json({models:[{name:MODEL}]});
 }});
 assert.deepEqual(r,{ready:true,model:MODEL});
});
test('readiness rejects missing model, malformed response, unavailable server and remote endpoint',async()=>{
 await assert.rejects(checkOllamaReady({fetchImpl:async()=>Response.json({models:[{name:'other'}]})}),{code:'AI_MODEL_MISSING'});
 await assert.rejects(checkOllamaReady({fetchImpl:async()=>Response.json({models:null})}),{code:'AI_RESPONSE'});
 await assert.rejects(checkOllamaReady({fetchImpl:async()=>{throw Error('private diagnostic');}}),{code:'AI_TRANSPORT'});
 await assert.rejects(checkOllamaReady({baseUrl:'https://example.com'}),{code:'INVALID_SERVER'});
});
test('advanced deadline is bounded and basic timeout unchanged',async()=>{
 assert.equal(BASIC_TIMEOUT_MS,240000);assert.equal(ADVANCED_TIMEOUT_MS,600000);
 for(const version of [1,2]){
  await makeOllamaAdapter({proposalVersion:version,fetchImpl:async(url,opts)=>{
   assert.equal(new URL(url).pathname,'/api/generate');
   assert.equal(opts.signal.aborted,false);
   return Response.json({model:MODEL,done:true,response:'{}'});
  }}).generateText('Test');
 }
});
