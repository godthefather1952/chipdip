'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createEngine}=require('../packages/ai-engine/engine.cjs');
const {proposalContract}=require('../packages/ai-engine/proposal.cjs');
const {makeOllamaAdapter,proposalSchema}=require('../packages/ai-engine/ollama.cjs');
const {makeOpenCodeAdapter}=require('../packages/ai-engine/opencode.cjs');
const {schema,project}=proposalContract(),raw=JSON.stringify({schema,project});
const json=x=>new Response(JSON.stringify(x),{headers:{'content-type':'application/json'}});
test('provider-independent generation validates real project schema and rejects extra commands',async()=>{
 assert.deepEqual(await createEngine({generateText:async prompt=>{assert.match(prompt,/Supported modules/);return raw;}}).generateProject('Test'),project);
 await assert.rejects(createEngine({generateText:async()=>JSON.stringify({schema,project,command:'run'})}).generateProject('Test'),/Unexpected proposal/);
 await assert.rejects(createEngine({generateText:async()=>raw}).generateProject('x'.repeat(4097)),/Invalid generation prompt/);
});
test('Ollama sends only a fixed local model and schema, checks completion',async()=>{
 const adapter=makeOllamaAdapter({fetchImpl:async(url,opts)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/generate');assert.equal(opts.redirect,'error');
  const body=JSON.parse(opts.body);assert.equal(body.model,'qwen2.5-coder:3b');assert.equal(body.stream,false);
  assert.deepEqual(body.format,proposalSchema());assert.equal(body.options.num_predict,1024);
  return json({model:'qwen2.5-coder:3b',done:true,done_reason:'stop',response:raw});
 }});
 assert.deepEqual(await createEngine(adapter).generateProject('Test'),project);
 await assert.rejects(makeOllamaAdapter({fetchImpl:async()=>json({model:'other',done:true,response:raw})}).generateText('Test'),{code:'AI_RESPONSE'});
 await assert.rejects(makeOllamaAdapter({fetchImpl:async()=>json({model:'qwen2.5-coder:3b',done:true,done_reason:'length',response:raw})}).generateText('Test'),{code:'AI_RESPONSE'});
});
test('rejects arbitrary hosts and bounded response overflow',async()=>{
 for(const baseUrl of ['https://example.com','http://localhost:11434','http://127.0.0.1:11434/path','http://127.0.0.1:11434/?x=1'])assert.throws(()=>makeOllamaAdapter({baseUrl}),{code:'INVALID_SERVER'});
 await assert.rejects(makeOllamaAdapter({fetchImpl:async()=>new Response('x'.repeat(262145))}).generateText('Test'),{code:'AI_RESPONSE_LIMIT'});
});
function openCodeFixture(cost=0,model={providerID:'ollama',id:'qwen2.5-coder:3b'}){
 const calls=[];const adapter=makeOpenCodeAdapter({baseUrl:'http://127.0.0.1:4096',password:'synthetic-test-password',fetchImpl:async(url,opts)=>{
  const route=new URL(url).pathname;calls.push([opts.method,route]);
  assert.equal(opts.headers.authorization,'Basic '+Buffer.from('opencode:synthetic-test-password').toString('base64'));
  if(opts.method==='POST'&&route==='/api/session'){
   const body=JSON.parse(opts.body);assert.deepEqual(body.model,{providerID:'ollama',id:'qwen2.5-coder:3b'});
   assert.deepEqual(body.permissions,[{action:'*',resource:'*',effect:'deny'}]);return json({data:{id:'ses_test',model}});
  }
  if(route==='/api/session/ses_test/generate'){assert.equal(opts.method,'POST');assert.equal(typeof JSON.parse(opts.body).prompt,'string');return json({data:{text:raw,cost}});}
  if(opts.method==='DELETE'&&route==='/api/session/ses_test')return new Response(null,{status:204});
  throw Error('Unexpected endpoint');
 }});
 return {adapter,calls};
}
test('OpenCode uses official session generation only, verifies zero cost, deletes session',async()=>{
 const {adapter,calls}=openCodeFixture();
 assert.deepEqual(await createEngine(adapter).generateProject('Test'),project);
 assert.deepEqual(calls,[['POST','/api/session'],['POST','/api/session/ses_test/generate'],['DELETE','/api/session/ses_test']]);
});
test('OpenCode rejects nonzero cost or different model, with cleanup and no fallback',async()=>{
 const a=openCodeFixture(1);await assert.rejects(a.adapter.generateText('Test'),{code:'AI_NONZERO_OR_UNKNOWN_COST'});assert.equal(a.calls.at(-1)[0],'DELETE');
 const b=openCodeFixture(0,{providerID:'other',id:'paid'});await assert.rejects(b.adapter.generateText('Test'),{code:'AI_MODEL_MISMATCH'});assert.equal(b.calls.length,2);
});
