'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {makeOpenCodeAdapter}=require('../packages/ai-engine/opencode.cjs');
const {createEngine}=require('../packages/ai-engine/engine.cjs');
const {proposalContract}=require('../packages/ai-engine/proposal.cjs');
test('OpenCode reports phase and HTTP status without raw response or masking generation error',async()=>{
 const adapter=makeOpenCodeAdapter({baseUrl:'http://127.0.0.1:4096',password:'synthetic-test-password',fetchImpl:async(url,opts)=>{
  if(url.endsWith('/api/session'))return Response.json({data:{id:'ses_test',model:{providerID:'ollama',id:'qwen2.5-coder:3b'}}});
  return new Response('private diagnostic',{status:opts.method==='DELETE'?500:503});
 }});
 await assert.rejects(adapter.generateText('test'),e=>e.code==='AI_HTTP'&&e.phase==='generate'&&e.status===503&&e.message==='AI_HTTP');
});
test('explicit local retry policy repairs invalid draft without forwarding untrusted model output',async()=>{
 const {schema,project}=proposalContract();const prompts=[];
 const engine=createEngine({generateText:async p=>{prompts.push(p);return prompts.length===1?'PRIVATE BAD OUTPUT':JSON.stringify({schema,project});}},{repairAttempts:1});
 assert.deepEqual(await engine.generateProject('test'),project);assert.equal(prompts.length,2);
 assert.match(prompts[1],/failed validation/);assert.ok(!prompts[1].includes('PRIVATE BAD OUTPUT'));
});
test('retry is not used on transport errors and never exceeds one correction',async()=>{
 let n=0;const fail=createEngine({generateText:async()=>{n++;throw Error('offline');}},{repairAttempts:1});
 await assert.rejects(fail.generateProject('test'),/offline/);assert.equal(n,1);
 n=0;const bad=createEngine({generateText:async()=>{n++;return 'bad';}},{repairAttempts:1});
 await assert.rejects(bad.generateProject('test'));assert.equal(n,2);
});

test('OpenCode accepts only a complete single JSON fence before strict validation',async()=>{
 const {unwrapDraft}=require('../packages/ai-engine/opencode.cjs');
 const {parseProposal}=require('../packages/ai-engine/proposal.cjs');
 const {schema,project}=proposalContract(),raw=JSON.stringify({schema,project});
 const fence=String.fromCharCode(96).repeat(3),wrapped=fence+'json\n'+raw+'\n'+fence;
 assert.equal(unwrapDraft(wrapped),raw);assert.deepEqual(parseProposal(unwrapDraft(wrapped)),project);
 for(const s of ['extra\n'+wrapped,wrapped+'\nextra',wrapped+'\n'+wrapped])assert.throws(()=>parseProposal(unwrapDraft(s)));
 const bad=JSON.stringify({schema,project,command:'execute'});
 assert.throws(()=>parseProposal(unwrapDraft(fence+'json\n'+bad+'\n'+fence)),/Unexpected proposal/);
});
test('compact prompt keeps ranges and avoids conflicting example values; validation diagnostics are categorical',async()=>{
 const events=[],prompts=[];
 const {schema,project}=proposalContract();
 const engine=createEngine({generateText:async p=>{prompts.push(p);return prompts.length===1?'PRIVATE BAD JSON':JSON.stringify({schema,project});}},{promptStyle:'compact',repairAttempts:1,onAttempt:e=>events.push(e)});
 assert.deepEqual(await engine.generateProject('Create a -6 dB gain'),project);
 assert.match(prompts[0],/Supported modules and numeric ranges/);assert.match(prompts[0],/gain -36\.\.12/);
 assert.ok(!prompts[0].includes('"toneHz":440'));assert.match(prompts[1],/JSON_SYNTAX/);
 assert.deepEqual(events.map(e=>e.phase),['received','rejected','received','validated']);assert.equal(events[1].reason,'JSON_SYNTAX');
 assert.ok(!JSON.stringify(events).includes('PRIVATE BAD JSON'));
 await assert.rejects(createEngine({generateText:async()=>'{broken'}).generateProject('test'),{code:'AI_PROPOSAL_INVALID',phase:'validation',reason:'JSON_SYNTAX'});
});
