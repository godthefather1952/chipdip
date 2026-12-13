'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createProviderRouter}=require('../packages/ai-engine/provider-router.cjs');
const {proposalContract}=require('../packages/ai-engine/proposal.cjs');
test('local provider router preserves v1 generation and rejects unapproved providers without network calls',async()=>{
 let calls=0;
 const {schema,project}=proposalContract();
 const r=createProviderRouter({fetchImpl:async(url,opts)=>{calls++;assert.equal(url,'http://127.0.0.1:11434/api/generate');assert.equal(JSON.parse(opts.body).model,'qwen2.5-coder:3b');return Response.json({model:'qwen2.5-coder:3b',done:true,response:JSON.stringify({schema,project})});}});
 assert.deepEqual(r.list().map(x=>x.id),['ollama']);
 for(const id of ['openai','claude','custom','__proto__'])assert.throws(()=>r.engine(id,1),/AI_PROVIDER_UNAVAILABLE/);
 assert.throws(()=>r.engine('ollama',3),/AI_PROVIDER_UNAVAILABLE/);assert.equal(calls,0);
 assert.equal(r.engine('ollama',1),r.engine('ollama',1));
 assert.notEqual(r.engine('ollama',1),r.engine('ollama',2));
 assert.deepEqual(await r.engine('ollama',1).generateProject('test'),project);assert.equal(calls,1);
 const list=r.list();list[0].versions.push(3);assert.throws(()=>r.engine('ollama',3));
});
