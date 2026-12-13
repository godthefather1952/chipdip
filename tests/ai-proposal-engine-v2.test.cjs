'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createProposalEngine,proposalSchemaV2}=require('../packages/ai-engine/proposal-engine-v2.cjs');
const {proposalContractV2}=require('../packages/ai-engine/proposal-v2.cjs');
const {applyTransaction}=require('../packages/ai-engine/translator.cjs');
const {makeOllamaAdapter,proposalSchema,MODEL}=require('../packages/ai-engine/ollama.cjs');
const {makeOpenCodeAdapter}=require('../packages/ai-engine/opencode.cjs');
const {fresh}=require('../packages/project-engine/project.cjs');
const example=()=>JSON.stringify(proposalContractV2().example);
const response=data=>new Response(JSON.stringify(data),{status:200});
test('v2 Ollama uses a registry-derived schema; v1 remains unchanged',async()=>{
 const bodies=[];
 const fetchImpl=async(url,options)=>{assert.equal(url,'http://127.0.0.1:11434/api/generate');bodies.push(JSON.parse(options.body));return response({model:MODEL,done:true,response:example()});};
 await makeOllamaAdapter({fetchImpl}).generateText('legacy');
 const tx=await createProposalEngine(makeOllamaAdapter({fetchImpl,proposalVersion:2})).generate('drive then gain');
 assert.deepEqual(bodies[0].format,proposalSchema());
 assert.deepEqual(bodies[1].format,proposalSchemaV2());
 assert.equal(tx.project.modules[1].parameters.value,-6);
 assert.equal(tx.project.layout.controls.length,2);
});
test('OpenCode local adapter uses structured prompt and denies tools',async()=>{
 let calls=[];const fetchImpl=async(url,options)=>{
 calls.push([url,options.method,options.body?JSON.parse(options.body):null]);
 if(options.method==='DELETE')return new Response(null,{status:204});
 if(url.endsWith('/api/session'))return response({data:{id:'sesFixture',model:{providerID:'ollama',id:MODEL}}});
 return response({data:{text:example(),cost:0}});
 };
 const a=makeOpenCodeAdapter({baseUrl:'http://127.0.0.1:4096',password:'synthetic-password',fetchImpl});
 const tx=await createProposalEngine(a).generate('drive then gain');
 assert.equal(tx.project.modules.length,2);assert.equal(calls.length,3);
 assert.deepEqual(calls[0][2].permissions,[{action:'*',resource:'*',effect:'deny'}]);
 assert.match(calls[1][2].prompt,/chipdip.project-proposal.v2/);assert.equal(calls[2][1],'DELETE');
});
test('repair is bounded, fixed-category only, and never applies implicitly',async()=>{
 const prompts=[],base=fresh();base.name='PRIVATE_BASE_NAME';
 const e=createProposalEngine({async generateText(p){prompts.push(p);return prompts.length===1?'invalid private output':example();}});
 const tx=await e.generate('new draft',{base});
 assert.equal(prompts.length,2);assert.match(prompts[1],/JSON_SYNTAX/);
 assert.ok(prompts.every(p=>!p.includes('PRIVATE_BASE_NAME')&&!p.includes('invalid private output')));
 assert.equal(base.name,'PRIVATE_BASE_NAME');assert.equal(applyTransaction(base,tx).modules.length,2);
 const changed=structuredClone(base);changed.name='changed';assert.throws(()=>applyTransaction(changed,tx),{reason:'STALE_REVISION'});
 let attempts=0;await assert.rejects(createProposalEngine({async generateText(){attempts++;return '{}';}}).generate('draft'));assert.equal(attempts,2);
});
test('busy and transport failures do not trigger retries or hosted fallbacks',async()=>{
 let release;const pending=new Promise(r=>release=r);const e=createProposalEngine({generateText:()=>pending});
 const first=e.generate('draft');await assert.rejects(e.generate('second'),/AI_BUSY/);release(example());await first;
 let calls=0;await assert.rejects(createProposalEngine({async generateText(){calls++;throw Error('AI_TRANSPORT');}}).generate('draft'),/AI_TRANSPORT/);assert.equal(calls,1);
});

test('desktop draft option returns only validated provider text and keeps base untouched',async()=>{
 const base=fresh(),before=structuredClone(base),raw=example();
 const e=createProposalEngine({async generateText(){return raw;}});
 const result=await e.generate('new draft',{base,includeDraft:true});
 assert.equal(result.draft,raw);assert.equal(result.transaction.source,'chipdip.project-proposal.v2');assert.deepEqual(base,before);
 assert.equal(applyTransaction(base,result.transaction).modules.length,2);
 await assert.rejects(e.generate('draft',{base,includeDraft:'true'}),/Invalid draft option/);
});
