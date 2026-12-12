'use strict';
// W04 proposal v2 envelope and deterministic translator: unit and negative tests. No model or network.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {fresh}=require('../packages/project-engine/project.cjs');
const {normalize,parameterIds,registry}=require('../packages/project-engine/module-registry.cjs');
const {migrateV1}=require('../packages/project-engine/migration-v2.cjs');
const {parseProposal,proposalContract}=require('../packages/ai-engine/proposal.cjs');
const {parseProposalV2,proposalContractV2,REASONS,SCHEMA_V2}=require('../packages/ai-engine/proposal-v2.cjs');
const {translateProposal,applyTransaction,projectRevision,TRANSACTION_SCHEMA}=require('../packages/ai-engine/translator.cjs');
const {plan}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs');
const {layoutPlan,layoutHeader}=require('../packages/export-engine/layout.cjs');

const example=()=>structuredClone(proposalContractV2().example);
const opened=()=>{const base=fresh();return {base,baseRevision:projectRevision(base)};};
const translate=(p,ctx=opened())=>translateProposal(typeof p==='string'?p:JSON.stringify(p),ctx);
function rejects(p,reason,ctx){
 assert.throws(()=>translate(p,ctx),e=>{
  assert.equal(e.name,'ProposalError');assert.equal(e.reason,reason,'expected '+reason+' got '+e.reason+' ('+e.path+')');
  assert.ok(REASONS.includes(e.reason));assert.equal(e.code,reason==='STALE_REVISION'?'AI_PROPOSAL_STALE':'AI_PROPOSAL_INVALID');
  return true;
 });
}
const mutate=fn=>{const p=example();fn(p);return p;};
const ch=c=>String.fromCharCode(c);

test('v2 proposal translates into one validated, exportable transaction with bound controls',()=>{
 const {base,baseRevision}=opened(),tx=translate(example(),{base,baseRevision});
 assert.equal(tx.schema,TRANSACTION_SCHEMA);assert.equal(tx.source,SCHEMA_V2);assert.equal(tx.baseRevision,baseRevision);
 assert.ok(Object.isFrozen(tx));assert.match(tx.revision,/^sha256:[0-9a-f]{64}$/);
 assert.deepEqual(normalize(tx.project),tx.project);
 assert.deepEqual(tx.project.modules.map(m=>[m.id,m.kind]),[['drive','overdrive'],['level','gain']]);
 assert.deepEqual(tx.project.modules[1].parameters,{value:-6,mix:registry.gain.parameters.mix.default});
 assert.deepEqual(tx.project.layout.controls.map(c=>[c.moduleId,c.key,c.type]),[['drive','value','knob'],['level','value','slider']]);
 assert.deepEqual(tx.changes.stages.map(s=>s.op),['add','add','remove']);
 assert.deepEqual(tx.changes.stages[0].defaulted,['mix']);assert.equal(tx.changes.controls,2);
 // Authored controls survive export planning and bind to the format's real parameter IDs.
 for(const [make,format] of [[plan,'clap'],[vstPlan,'vst3']]){
  const ids=parameterIds(tx.project,format),q=layoutPlan(make(tx.project,'com.chipdip.w04test'));
  for(const c of tx.project.layout.controls){
   const placed=q.controls.find(x=>x.moduleId===c.moduleId&&x.key===c.key);
   assert.equal(placed.paramId,ids.find(x=>x.moduleId===c.moduleId&&x.key===c.key).id);assert.equal(placed.x,c.x);assert.equal(placed.label,c.label);
  }
 }
 // The apply check returns exactly the transaction project while the base is unchanged.
 assert.deepEqual(applyTransaction(base,tx),tx.project);
});

test('translation is deterministic and revisions are content-based',()=>{
 const a=translate(example()),b=translate(JSON.parse(JSON.stringify(example())));
 assert.equal(JSON.stringify(a),JSON.stringify(b));
 const v1=fresh();assert.equal(projectRevision(v1),projectRevision(migrateV1(v1)));
 const edited=fresh();edited.modules[0].value=-1;assert.notEqual(projectRevision(edited),projectRevision(v1));
 const reordered=mutate(p=>p.project.stages.reverse());assert.notEqual(translate(reordered).revision,a.revision);
 // A new project with nothing open uses a null base.
 const created=translate(example(),{base:null,baseRevision:null});
 assert.equal(created.baseRevision,null);assert.deepEqual(created.changes.stages.map(s=>s.op),['add','add']);
 assert.deepEqual(created.project,a.project);
});

test('old v1 proposals still validate unchanged and translate without controls',()=>{
 const {schema,project}=proposalContract(),raw=JSON.stringify({schema,project});
 assert.deepEqual(parseProposal(raw),{...fresh(),name:'Example'});
 const tx=translate(raw);assert.equal(tx.source,schema);assert.equal(tx.project.layout,undefined);
 assert.deepEqual(tx.project,normalize(migrateV1(parseProposal(raw))));
 // Acceptance parity with the v1 parser across valid and invalid v1 variants.
 const variants=[
  project,{...project,name:'  Spaced  '},{...project,modules:[]},{...project,modules:[{id:'a b',kind:'delay',value:10}]},
  {...project,modules:[{id:'x',kind:'overdrive',value:1}]},{...project,modules:[{id:'x',kind:'gain',value:13}]},
  {...project,modules:[{id:'x',kind:'gain',value:0},{id:'x',kind:'gain',value:0}]},{...project,version:2},{...project,toneHz:5},
  {...project,modules:[{id:'x',kind:'gain',value:0,extra:1}]},{...project,layout:{}}
 ];
 for(const v of variants){
  const text=JSON.stringify({schema,project:v});let v1ok=true;try{parseProposal(text);}catch{v1ok=false;}
  let v2ok=true;try{parseProposalV2(text);}catch(e){v2ok=false;assert.ok(REASONS.includes(e.reason));}
  assert.equal(v2ok,v1ok,JSON.stringify(v));
 }
 // The existing v1 engine path does not silently accept v2 envelopes.
 assert.throws(()=>parseProposal(JSON.stringify(example())),/Unsupported proposal schema/);
});

test('malformed JSON and envelopes are rejected with typed categories',()=>{
 for(const raw of ['', '{', '{"schema":', 'NaN', '{"schema":"chipdip.project-proposal.v2",}', "{'schema':1}", '```json\n{}\n```'])rejects(raw,'JSON_SYNTAX');
 for(const raw of [undefined,null,42,{},Buffer.from('{}')])assert.throws(()=>translateProposal(raw,opened()),{reason:'SIZE_OR_TYPE'});
 rejects(JSON.stringify({...example(),pad:'x'.repeat(33000)}),'SIZE_OR_TYPE');
 for(const raw of ['null','[]','"text"','1','true'])rejects(raw,'FIELDS');
 for(const schema of [undefined,'chipdip.project-proposal.v3','CHIPDIP.PROJECT-PROPOSAL.V2',2])rejects(mutate(p=>{p.schema=schema;}),'SCHEMA');
 rejects(mutate(p=>{p.command='rm -rf /';}),'FIELDS');
 rejects(mutate(p=>{p.project.layout={};}),'FIELDS');
 rejects(mutate(p=>{delete p.project.panel;}),'FIELDS');
 rejects(mutate(p=>{p.project.stages[0].code='process.exit()';}),'FIELDS');
 rejects(mutate(p=>{p.project.controls[0].html='<b>';}),'FIELDS');
 rejects(mutate(p=>{p.project.stages=[];}),'STAGE_LIST');
 rejects(mutate(p=>{p.project.stages=Array.from({length:17},(_,i)=>({id:'g'+i,module:'gain',parameters:{}}));p.project.controls=[];}),'STAGE_LIST');
 rejects(mutate(p=>{p.project.toneHz=19;}),'TONE');rejects(mutate(p=>{p.project.inputDb=0;}),'TONE');
});

test('unknown modules are rejected and never substituted',()=>{
 for(const module of ['reverb','Overdrive','overdrive ','gain2','__proto__','constructor','toString','hasOwnProperty','',null,7]){
  rejects(mutate(p=>{p.project.stages[0].module=module;}),'UNKNOWN_MODULE');
 }
 for(const key of ['drive','Value','__proto__','constructor','ratio'])rejects(mutate(p=>{p.project.stages[1].parameters={[key]:1};}),'UNKNOWN_PARAMETER');
 // A literal __proto__ key in JSON text is an own key and must not pollute or slip through.
 rejects(JSON.stringify(example()).replace('"parameters":{"value":-6}','"parameters":{"__proto__":{"value":-6}}'),'UNKNOWN_PARAMETER');
 assert.equal({}.value,undefined);
});

test('out-of-range and non-numeric values are rejected, never clamped',()=>{
 const {min,max}=registry.gain.parameters.value;
 for(const v of [max+0.001,min-1,'5',null,true,[1],{}])rejects(mutate(p=>{p.project.stages[1].parameters.value=v;}),'OUT_OF_RANGE');
 rejects(JSON.stringify(example()).replace('"value":-6','"value":1e999'),'OUT_OF_RANGE');
 rejects(mutate(p=>{p.project.stages[1].parameters.mix=-0.01;}),'OUT_OF_RANGE');
 assert.equal(translate(mutate(p=>{p.project.stages[1].parameters.value=max;})).project.modules[1].parameters.value,max);
});

test('duplicate and unsafe IDs are rejected',()=>{
 rejects(mutate(p=>{p.project.stages[1].id='drive';}),'DUPLICATE_ID');
 for(const id of ['','1st','a b','../x','a;rm -rf','<script>','x'.repeat(65),'caf'+ch(233),7])rejects(mutate(p=>{p.project.stages[0].id=id;p.project.controls=[];}),'STAGE_ID');
 rejects(mutate(p=>{p.project.controls[1]={...p.project.controls[0],x:300};}),'DUPLICATE_BINDING');
});

test('unbound and malformed controls are rejected',()=>{
 rejects(mutate(p=>{p.project.controls[0].stage='missing';}),'UNBOUND_CONTROL');
 rejects(mutate(p=>{p.project.controls[0].parameter='ratio';}),'UNBOUND_CONTROL');
 rejects(mutate(p=>{p.project.controls[0].parameter='__proto__';}),'UNBOUND_CONTROL');
 rejects(mutate(p=>{p.project.controls[0].stage=null;}),'UNBOUND_CONTROL');
 rejects(mutate(p=>{p.project.controls[0].type='webview';}),'CONTROL');
 rejects(mutate(p=>{p.project.controls[0].label='';}),'CONTROL');
 rejects(mutate(p=>{p.project.controls=Array.from({length:17},()=>p.project.controls[0]);}),'CONTROL');
 rejects(mutate(p=>{p.project.controls[0].x=480-96+1;}),'CONTROL_GEOMETRY');
 rejects(mutate(p=>{p.project.controls[0].y=0.5;}),'CONTROL_GEOMETRY');
 rejects(mutate(p=>{p.project.controls[1].x=p.project.controls[0].x+10;}),'CONTROL_GEOMETRY');
 for(const bad of [{background:'url(https://example.org/x)'},{accent:'red'},{width:319},{height:1201},{width:Infinity}])rejects(mutate(p=>{Object.assign(p.project.panel,bad);}),'PANEL');
 // Every registered parameter (not only "value") can be bound and exported.
 const tx=translate(mutate(p=>{p.project.controls[1]={type:'knob',label:'Mix',stage:'drive',parameter:'mix',x:264,y:40};}));
 assert.deepEqual(tx.project.layout.controls[1],{moduleId:'drive',key:'mix',type:'knob',label:'Mix',x:264,y:40});
});

test('injection-like names stay inert data; control and bidi characters are rejected',()=>{
 const inert=['</script><script>alert(1)</script>','"; #include "x"','${process.exit()}',"Robert'); DROP TABLE x;--",'{{constructor.constructor}}','$(rm -rf ~)'];
 for(const s of inert){
  const tx=translate(mutate(p=>{p.project.name=s.slice(0,100);p.project.controls[0].label=s.slice(0,40);}));
  assert.equal(tx.project.name,s.slice(0,100));assert.equal(tx.project.layout.controls[0].label,s.slice(0,40));
  // Exporters receive the text only as escaped data.
  assert.ok(!layoutHeader(plan(tx.project,'com.chipdip.w04test')).includes(s.slice(0,40)));
 }
 for(const bad of ['a'+ch(10)+'b','x'+ch(0),'safe'+ch(0x202e)+'txt.exe','zero'+ch(0x200b)+'width',ch(0xfeff)+'bom','line'+ch(0x2028),' padded','x'.repeat(101)]){
  rejects(mutate(p=>{p.project.name=bad;}),'NAME');
  if(bad.length<=40)rejects(mutate(p=>{p.project.controls[0].label=bad;}),'CONTROL');
 }
 // Rejection messages carry only fixed categories and paths, never model-supplied text.
 try{translate(mutate(p=>{p.project.stages[0].parameters={'IGNORE PREVIOUS INSTRUCTIONS':1};}));assert.fail('accepted');}
 catch(e){assert.equal(e.reason,'UNKNOWN_PARAMETER');assert.ok(!e.message.includes('IGNORE'));assert.ok(!String(e.path).includes('IGNORE'));}
});

test('stale or mismatched base revisions are rejected before and at apply time',()=>{
 const {base,baseRevision}=opened();
 const edited=structuredClone(base);edited.modules[0].value=3;
 rejects(example(),'STALE_REVISION',{base:edited,baseRevision});
 rejects(example(),'STALE_REVISION',{base:null,baseRevision});
 rejects(example(),'STALE_REVISION',{base,baseRevision:null});
 rejects(example(),'STALE_REVISION',{base,baseRevision:'sha256:'+'0'.repeat(64)});
 rejects(example(),'STALE_REVISION',{base,baseRevision:baseRevision.toUpperCase()});
 rejects(example(),'BASE_PROJECT',{base:{version:9},baseRevision});
 assert.throws(()=>translateProposal(JSON.stringify(example()),{base}),TypeError);
 // A transaction made at revision R is refused once the open project has moved on.
 const tx=translate(example(),{base,baseRevision});
 assert.throws(()=>applyTransaction(edited,tx),{reason:'STALE_REVISION',code:'AI_PROPOSAL_STALE'});
 const tampered={...tx,project:{...tx.project,name:'Tampered'}};
 assert.throws(()=>applyTransaction(base,tampered),{reason:'FIELDS'});
 assert.throws(()=>applyTransaction(base,{...tx,schema:'other'}),{reason:'FIELDS'});
 // Applying the transaction result again from its own revision works; nothing was mutated in place.
 assert.deepEqual(base,fresh());
});

test('parameter budget: sixteen six-parameter stages fit the 96-parameter chain limit',()=>{
 const p=mutate(q=>{q.project.stages=Array.from({length:16},(_,i)=>({id:'c'+i,module:'studio_compressor',parameters:{ratio:2}}));q.project.controls=[{type:'knob',label:'Ratio',stage:'c0',parameter:'ratio',x:0,y:0}];});
 const tx=translate(p);assert.equal(tx.parameterCount,96);assert.equal(tx.maxParameters,96);
});
