'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {fresh}=require('../packages/project-engine/project.cjs');
const {presetStore}=require('../packages/preset-engine/presets.cjs');
const {parseProposal,proposalContract}=require('../packages/ai-engine/proposal.cjs');
async function fixture(fn){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-presets-'));try{await fn(path.join(dir,'presets.json'));}finally{await fs.rm(dir,{recursive:true,force:true});}}
test('preset captures immutable settings, persists, restores and removes',()=>fixture(async file=>{
 const store=presetStore(file),project=fresh();project.modules[0].value=6;
 const pending=store.save('Vocal boost',project);project.modules[0].value=0;const [saved]=await pending;
 assert.equal(saved.project.modules[0].value,6);assert.equal(saved.source,'user-project-snapshot');
 assert.equal(saved.name,'Vocal boost');assert.deepEqual(await presetStore(file).list(),[saved]);
 await store.remove(saved.id);assert.deepEqual(await presetStore(file).list(),[]);
}));
test('concurrent writes serialize without dropping snapshots',()=>fixture(async file=>{
 const s=presetStore(file);await Promise.all([s.save('One',fresh()),s.save('Two',fresh())]);
 assert.deepEqual((await s.list()).map(r=>r.name),['Two','One']);
}));
test('invalid preset does not replace existing data',()=>fixture(async file=>{
 const s=presetStore(file);await s.save('Good',fresh());
 assert.throws(()=>s.save('',fresh()),/Invalid preset name/);
 assert.throws(()=>s.save('Bad',{...fresh(),inputDb:99}),/Invalid tone/);
 assert.equal((await s.list()).length,1);
 await fs.writeFile(file,'bad JSON');await assert.rejects(s.save('New',fresh()));assert.equal(await fs.readFile(file,'utf8'),'bad JSON');
}));
test('data-only project proposal round trips and advertises supported modules',()=>{
 const {schema,project,supportedModules}=proposalContract();
 assert.deepEqual(parseProposal(JSON.stringify({schema,project})),freshExample());
 assert.deepEqual(supportedModules.map(x=>x.kind),["gain","lowpass","saturation","highpass","compressor","limiter","gate","delay","tremolo","chorus","ambience"]);
 function freshExample(){return {...fresh(),name:'Example'};}
});
test('rejects arbitrary commands, unknown keys, unsupported DSP, invalid values and oversized proposals',()=>{
 const {schema,project}=proposalContract(),pack=p=>JSON.stringify({schema,project:p});
 for(const raw of ['not JSON','x'.repeat(32769),JSON.stringify({schema,project,command:'run'}),pack({...project,code:'exec'}),pack({...project,modules:[{id:'x',kind:'constructor',value:0}]}),pack({...project,modules:[{id:'x',kind:'gain',value:99}]}),pack({...project,modules:[{id:'x',kind:'gain',value:0,path:'/tmp/file'}]})])assert.throws(()=>parseProposal(raw));
});
