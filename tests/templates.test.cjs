'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const templates=require('../packages/template-engine/index.cjs');
const {normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {plan,exportSource:exportClap}=require('../packages/export-engine/clap.cjs');
const {vstPlan,exportVst3}=require('../packages/export-engine/vst3.cjs');
const {exportSource:exportStandalone}=require('../packages/export-engine/standalone.cjs');
const binary=path.join(__dirname,'../build/native/bin',process.platform==='win32'?'chipdip-render.exe':'chipdip-render');
const dir=path.join(__dirname,'../packages/template-engine/templates');
const onDisk=()=>fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
const raw=id=>structuredClone(onDisk().find(t=>t.id===id));

// Same argument mapping as apps/desktop/main.cjs dspArgs for V2 projects (the native CLI contract).
const defaults={gain:0,q:Math.SQRT1_2,ratio:4,attack:10,release:100,makeup:0,range:80,frequency:6000};
function render(p){
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-tpl-'));
 try{
  const args=[path.join(out,'t.wav'),String(p.toneHz),String(p.inputDb),'--v2-advanced',...p.modules.flatMap(m=>[m.kind,...['value','mix','gain','q','ratio','attack','release','makeup','range','frequency'].map(k=>String(m.parameters[k]??defaults[k]))])];
  return JSON.parse(execFileSync(binary,args,{encoding:'utf8',timeout:10000}));
 }finally{fs.rmSync(out,{recursive:true,force:true});}
}
const make=(id,nonce='n1')=>templates.instantiate(id,{nonce}).project;
const mod=(p,kind)=>p.modules.find(m=>m.kind===kind);
const fr=(r,hz)=>r.analysis.frequencyResponse.find(x=>x.hz===hz).fundamentalGainDb;
const lvl=(r,db)=>r.analysis.levelResponse.find(x=>x.inputPeakDb===db).outputRmsDb;

test('three shipped templates, each a valid canonical project with original CC0-1.0 provenance',()=>{
 assert.match(fs.readFileSync(path.join(dir,'..','LICENSE-TEMPLATES.md'),'utf8'),/CC0-1\.0[\s\S]*does not license the CHIPDIP/);
 const all=onDisk();
 assert.deepEqual(all.map(t=>t.id).sort(),['chipdip.gain-utility','chipdip.studio-compressor','chipdip.three-band-eq']);
 assert.deepEqual(templates.list().map(t=>t.id).sort(),all.map(t=>t.id).sort());
 for(const t of all){
  assert.equal(templates.validateManifest(structuredClone(t)).id,t.id);
  assert.deepEqual(normalize(t.project),t.project,t.id+' is canonical under the project-engine validator');
  assert.equal(t.provenance.origin,'original');
  assert.equal(t.provenance.license,'CC0-1.0');
  assert.ok(t.project.layout.controls.length>=2,t.id+' has bound controls');
  for(const target of t.exportTargets)assert.ok(parameterIds(t.project,target).length>0);
 }
});

test('instantiation is deterministic, independent and leaves the source template untouched',()=>{
 for(const {id} of templates.list()){
  const before=structuredClone(templates.get(id));
  assert.ok(Object.isFrozen(templates.get(id).project.modules[0].parameters));
  const a=make(id,'nonce-a'),b=make(id,'nonce-b'),a2=make(id,'nonce-a');
  assert.deepEqual(a,a2,'same nonce gives the same project');
  assert.deepEqual(normalize(a),a);assert.deepEqual(normalize(b),b);
  assert.equal(a.layout.version,3);assert.ok(a.layout.controls.every(c=>c.w===96&&c.h===100));
  const ida=new Set(a.modules.map(m=>m.id)),idb=new Set(b.modules.map(m=>m.id)),idt=new Set(before.project.modules.map(m=>m.id));
  for(const x of ida){assert.ok(!idb.has(x),'fresh IDs per instance');assert.ok(!idt.has(x),'instance IDs differ from template roles');}
  // Every binding points to a module of its own instance and the same parameter as the template.
  for(const [p] of [[a],[b]]){
   const own=new Map(p.modules.map((m,i)=>[m.id,i]));
   p.layout.controls.forEach((c,i)=>{const t=before.project.layout.controls[i];assert.ok(own.has(c.moduleId));assert.equal(own.get(c.moduleId),before.project.modules.findIndex(m=>m.id===t.moduleId));assert.equal(c.key,t.key);});
  }
  const pa=new Set(parameterIds(a,'clap').map(x=>x.id));
  for(const x of parameterIds(b,'clap'))assert.ok(!pa.has(x.id),'export parameter IDs are independent');
  // Mutating one instance affects neither the other nor the template.
  const snapshotB=structuredClone(b);a.modules[0].parameters.value=a.modules[0].parameters.value===0?1:0;a.layout.controls[0].label='Changed';
  assert.deepEqual(b,snapshotB);assert.deepEqual(templates.get(id),before);
  assert.deepEqual(templates.get(id),onDisk().find(t=>t.id===id),'source file content unchanged');
  // Save/reopen round trip as the desktop does (JSON then the canonical validator).
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(b,null,2))),b);
  assert.equal(templates.instantiate(id,{nonce:'x',name:'My plugin'}).project.name,'My plugin');
 }
});

test('instances pass the CLAP/VST3 planners and generate source for every declared target',async()=>{
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-tpl-src-'));
 try{
  for(const {id,exportTargets} of templates.list()){
   const p=make(id),slug=id.slice(8),identity='com.chipdip.'+slug.replace(/-/g,'');
   assert.ok(plan(p,identity).params.length>=p.layout.controls.length);assert.ok(vstPlan(p,identity).params.length>=p.layout.controls.length);
   const writers={clap:d=>exportClap(p,identity,d),vst3:d=>exportVst3(p,identity,d),standalone:d=>exportStandalone(p,identity,d)};
   for(const t of exportTargets){const d=path.join(out,slug+'-'+t);await writers[t](d);assert.ok(fs.readdirSync(d).length>3,id+' '+t);}
  }
 }finally{fs.rmSync(out,{recursive:true,force:true});}
});

test('native render: gain utility measures its set gain',()=>{
 const p=make('chipdip.gain-utility');
 let r=render(p);assert.ok(Math.abs(r.outputRmsDb-r.inputRmsDb)<1e-4,'unity by default');
 mod(p,'gain').parameters.value=-6;r=render(normalize(p));
 assert.ok(Math.abs(r.outputRmsDb-r.inputRmsDb+6)<1e-3,'measured '+(r.outputRmsDb-r.inputRmsDb));
 assert.ok(r.analysis.frequencyResponse.every(x=>Math.abs(x.fundamentalGainDb+6)<1e-3));
 mod(p,'gain').parameters.mix=0;r=render(normalize(p));assert.ok(Math.abs(r.outputRmsDb-r.inputRmsDb)<1e-3,'mix 0 is dry');
});

test('native render: studio compressor reduces gain above threshold only',()=>{
 const p=make('chipdip.studio-compressor');
 const r=render(p),c=mod(p,'studio_compressor').parameters;assert.equal(c.value,-18);
 const below=lvl(r,-30)-lvl(r,-36),above=lvl(r,-6)-lvl(r,-12);
 assert.ok(Math.abs(below-6)<0.05,'linear below threshold: '+below);
 assert.ok(above<3,'compressed above threshold: '+above);
 c.ratio=1;const flat=render(normalize(p));assert.ok(Math.abs(lvl(flat,-6)-lvl(flat,-12)-6)<0.05,'ratio 1 is linear');
 c.ratio=4;c.makeup=6;const up=render(normalize(p));assert.ok(Math.abs(lvl(up,-36)-lvl(r,-36)-6)<0.05,'makeup adds 6 dB');
 assert.ok(lvl(r,-6)<lvl(flat,-6)-3,'at least 3 dB of gain reduction at -6 dBFS');
});

test('native render: three-band EQ is flat by default and each band boosts or cuts',()=>{
 const p=make('chipdip.three-band-eq');
 const flat=render(p);assert.ok(flat.analysis.frequencyResponse.every(x=>Math.abs(x.fundamentalGainDb)<0.01),'flat by default');
 mod(p,'parametric_bell').parameters.gain=6;let r=render(normalize(p));
 assert.ok(Math.abs(fr(r,1000)-6)<0.1,'mid +6 at 1 kHz: '+fr(r,1000));assert.ok(Math.abs(fr(r,20))<0.2&&Math.abs(fr(r,18000))<0.2);
 mod(p,'parametric_bell').parameters.gain=0;mod(p,'low_shelf').parameters.gain=6;mod(p,'high_shelf').parameters.gain=-6;r=render(normalize(p));
 assert.ok(Math.abs(fr(r,20)-6)<0.3,'low shelf +6: '+fr(r,20));assert.ok(Math.abs(fr(r,18000)+6)<0.6,'high shelf -6: '+fr(r,18000));assert.ok(Math.abs(fr(r,1000))<0.3);
});

test('rejects unknown versions, unknown kinds, duplicate IDs, invalid bindings and other bad manifests',()=>{
 const bad=(id,edit,re)=>{const t=raw(id);edit(t);assert.throws(()=>templates.validateManifest(t),re);assert.throws(()=>templates.instantiate(t,{nonce:'n'}),re);};
 const G='chipdip.gain-utility',C='chipdip.studio-compressor',E='chipdip.three-band-eq';
 for(const v of [0,2,'1',undefined,null,1.5])bad(G,t=>{t.manifestVersion=v;},/unsupported manifest version/);
 bad(G,t=>{t.project.modules[0].kind='reverb_9000';},/unknown module kind/);
 bad(G,t=>{t.requires.moduleKinds=['gain','reverb_9000'];},/unknown module kind/);
 bad(G,t=>{t.project.modules[0].kind='__proto__';},/unknown module kind/);
 bad(E,t=>{t.project.modules[1].id='low';},/duplicate module id/);
 bad(E,t=>{t.project.layout.controls[0].moduleId='missing';},/rejected by project-engine: Invalid interface control/);
 bad(C,t=>{t.project.layout.controls[1].key='q';},/Invalid interface control/);
 bad(C,t=>{t.project.layout.controls[1].key='value';},/Invalid interface control/);
 bad(G,t=>{t.project.layout.controls[0].x=500;},/Invalid interface control/);
 bad(E,t=>{t.project.layout.controls=t.project.layout.controls.filter(c=>c.moduleId!=='high');},/has no bound control/);
 bad(G,t=>{delete t.project.layout;},/V2 layout/);
 bad(C,t=>{delete t.project.modules[0].parameters.release;},/canonical/);
 bad(G,t=>{t.project.modules[0].parameters.value=40;},/Invalid parameter/);
 bad(E,t=>{t.requires.moduleKinds=['low_shelf','parametric_bell'];},/match the project/);
 bad(E,t=>{t.requires.moduleKinds=['low_shelf','high_shelf','parametric_bell'];},/sorted and unique/);
 bad(G,t=>{t.provenance.origin='extracted';},/provenance/);
 bad(G,t=>{t.provenance.license='GPL-3.0';},/provenance/);
 for(const l of ['CHIPDIP-first-party','CC0','cc0-1.0','MIT','',null])bad(G,t=>{t.provenance.license=l;},/provenance/);
 bad(G,t=>{t.exportTargets=['clap','aax'];},/exportTargets/);
 bad(G,t=>{t.exportTargets=[];},/exportTargets/);
 bad(G,t=>{t.version='1.0';},/semantic/);
 bad(G,t=>{t.id='Gain Utility';},/id must/);
 bad(G,t=>{t.category='mastering-ai';},/category/);
 bad(G,t=>{t.script='alert(1)';},/unexpected or missing/);
 bad(G,t=>{t.project.version=1;},/V2 project/);
 bad(G,t=>{t.project.modules[0].id='Gain 1';},/role names/);
 assert.throws(()=>templates.instantiate('chipdip.nope',{nonce:'n'}),/Unknown template/);
 assert.throws(()=>templates.instantiate('chipdip.gain-utility',{}),/nonce/);
 assert.throws(()=>templates.instantiate('chipdip.gain-utility',{nonce:'n',name:''}),/name/);
});
