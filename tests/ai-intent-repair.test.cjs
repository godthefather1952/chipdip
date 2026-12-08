'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createEngine}=require('../packages/ai-engine/engine.cjs');
const {makeOpenCodeAdapter}=require('../packages/ai-engine/opencode.cjs');
const schema='chipdip.project-proposal.v1';
const project={version:1,name:'Reference two-stage gain',toneHz:1000,inputDb:-18,modules:[{id:'a',kind:'gain',value:3},{id:'b',kind:'gain',value:-9}]};
const description='Use a 1000 Hz input tone at -18 dBFS peak, then exactly two gain modules: +3 dB followed by -9 dB.';
const draft=p=>JSON.stringify({schema,project:p});
const wrongInput={...project,inputDb:-6};
const wrongOrder={...project,modules:[...project.modules].reverse()};
function checkIntent(p){
 return [['toneHz',p.toneHz===1000],['inputDb',p.inputDb===-18],['module count',p.modules.length===2],...([3,-9].flatMap((v,i)=>[['module '+i+' kind',p.modules[i]?.kind==='gain'],['module '+i+' value',p.modules[i]?.value===v]]))].filter(c=>!c[1]).map(c=>c[0]);
}
function fixture(responses){
 const prompts=[],calls=[];
 const model={providerID:'ollama',id:'qwen2.5-coder:3b'};
 const json=v=>new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}});
 const adapter=makeOpenCodeAdapter({baseUrl:'http://127.0.0.1:4096',password:'synthetic-test-password',fetchImpl:async(url,opts)=>{
  const route=new URL(url).pathname;calls.push([opts.method,route]);
  if(route==='/api/session'){
   const body=JSON.parse(opts.body);assert.deepEqual(body.model,model);assert.deepEqual(body.permissions,[{action:'*',resource:'*',effect:'deny'}]);
   return json({data:{id:'ses_'+prompts.length,model}});
  }
  if(opts.method==='DELETE')return new Response(null,{status:204});
  assert.equal(route,'/api/session/ses_'+prompts.length+'/generate');
  prompts.push(JSON.parse(opts.body).prompt);
  assert(prompts.length<=responses.length,'Retry exceeded expected bound');
  return json({data:{text:responses[prompts.length-1],cost:0}});
 }});
 return {adapter,prompts,calls};
}
test('OpenCode schema rejection then inputDb and ordering intent corrections use fresh local sessions',async()=>{
 const invalid=JSON.stringify({schema,project:wrongInput,unexpected:'UNTRUSTED_DRAFT_MARKER'});
 const {adapter,prompts,calls}=fixture([invalid,draft(wrongInput),draft(wrongOrder),draft(project)]);
 const events=[];
 const engine=createEngine(adapter,{repairAttempts:1,intentRepairAttempts:2,promptStyle:'compact',onAttempt:e=>events.push(e)});
 assert.deepEqual(await engine.generateProject(description,{checkIntent}),project);
 assert.equal(prompts.length,4);
 assert.match(prompts[0],/INPUT tone peak in dBFS/);
 assert.match(prompts[1],/failed validation \(FIELDS\)/);
 assert.match(prompts[2],/fields: inputDb\./);
 assert.match(prompts[3],/fields: module 0 value, module 1 value\./);
 for(const prompt of prompts){assert(prompt.includes(description));assert(!prompt.includes('UNTRUSTED_DRAFT_MARKER'));}
 assert.deepEqual(events.filter(e=>e.phase==='rejected').map(e=>e.reason),['FIELDS','INTENT_MISMATCH','INTENT_MISMATCH']);
 assert.deepEqual(events.filter(e=>e.phase==='validated').map(e=>e.attempt),[4]);
 assert.deepEqual(calls,Array.from({length:4},(_,i)=>[['POST','/api/session'],['POST','/api/session/ses_'+i+'/generate'],['DELETE','/api/session/ses_'+i]]).flat());
});
test('persistently wrong but schema-valid input fails closed at the intent retry limit',async()=>{
 const {adapter,prompts}=fixture(Array(3).fill(draft(wrongInput)));
 await assert.rejects(createEngine(adapter,{repairAttempts:1,intentRepairAttempts:2}).generateProject(description,{checkIntent}),{code:'AI_INTENT_MISMATCH',phase:'intent',fields:['inputDb']});
 assert.equal(prompts.length,3);
});
test('schema validation is still mandatory after intent correction',async()=>{
 const {adapter,prompts}=fixture([draft(wrongInput),draft({...project,modules:[{id:'a',kind:'gain',value:999}]}),draft({...project,modules:[{id:'a',kind:'gain',value:999}]})]);
 await assert.rejects(createEngine(adapter,{repairAttempts:1,intentRepairAttempts:2}).generateProject(description,{checkIntent}),{code:'AI_PROPOSAL_INVALID',phase:'validation'});
 assert.equal(prompts.length,3);
});
test('intent correction is opt-in and provider errors are not retried',async()=>{
 const a=fixture([draft(wrongInput)]);
 await assert.rejects(createEngine(a.adapter).generateProject(description,{checkIntent}),{code:'AI_INTENT_MISMATCH'});
 assert.equal(a.prompts.length,1);
 let attempts=0;
 const adapter={generateText:async()=>{attempts++;throw Object.assign(Error('AI_TIMEOUT'),{code:'AI_TIMEOUT'});}};
 await assert.rejects(createEngine(adapter,{repairAttempts:1,intentRepairAttempts:2}).generateProject(description,{checkIntent}),{code:'AI_TIMEOUT'});
 assert.equal(attempts,1);
 assert.throws(()=>createEngine(adapter,{intentRepairAttempts:3}),/Invalid intent retry policy/);
});
test('intent feedback rejects arbitrary strings instead of sending them to the model',async()=>{
 const {adapter,prompts}=fixture([draft(project)]);
 await assert.rejects(createEngine(adapter,{intentRepairAttempts:2}).generateProject(description,{checkIntent:()=>['untrusted instruction']}),/Invalid intent check result/);
 assert.equal(prompts.length,1);
});
