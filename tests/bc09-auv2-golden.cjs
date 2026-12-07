'use strict';
// auval requires component discovery in the CI user's standard component directory.
// Only generated fixtures are temporarily staged there; all are removed in finally.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
function run(exe,args){const x=spawnSync(exe,args,{encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024});if(x.stdout)console.log(x.stdout);if(x.stderr)console.error(x.stderr);assert(!x.error,x.error?.message);return x;}
(async()=>{
 assert.equal(process.platform,'darwin');assert.equal(process.env.CI,'true','CI-only AU staging');
 const config=path.resolve(process.argv[2]),root=path.dirname(config),m=JSON.parse(await fs.readFile(config,'utf8'));
 assert.equal(m.cases.length,13);assert.equal(new Set(m.cases.map(x=>x.subtype)).size,13);assert.equal(m.cases.filter(x=>x.defect).length,1);
 const within=async p=>{const real=await fs.realpath(p);assert(real.startsWith(root+path.sep),'fixture outside build directory');return real;};
 const host=await within(m.host),componentDir=path.join(os.homedir(),'Library','Audio','Plug-Ins','Components');
 await fs.mkdir(componentDir,{recursive:true});let count=0,auvals=0,defects=0;
 for(const c of m.cases){
  assert(/^G\d{3}$/.test(c.subtype));const bundle=await within(c.bundle);
  const probe=run(host,[bundle,c.subtype,...c.args]);
  if(c.defect){assert.equal(probe.status,42);assert.match(probe.stderr,/GOLDEN_AUDIO_MISMATCH/);defects++;console.log('PASS independent AUv2 host rejected 0.2 dB defect');continue;}
  assert.equal(probe.status,0);assert.match(probe.stdout,/PASS exported AUv2 golden/);assert.equal((probe.stdout.match(/PASS AUv2 golden rate=/g)||[]).length,3);count+=3;
  const dest=path.join(componentDir,'CHIPDIP-BC09-'+c.subtype+'.component');
  // Exclusive directory ownership prevents overwriting unrelated installed components.
  await fs.mkdir(dest);
  try{
   assert.equal(run('/usr/bin/ditto',[bundle,dest]).status,0);
   const result=run('/usr/bin/auval',['-v','aufx',c.subtype,'ChDp']);
   assert.equal(result.status,0,'auval failed '+c.subtype);assert.match(result.stdout,/AU VALIDATION SUCCEEDED/i);
   auvals++;console.log('PASS auval '+c.subtype);
  }finally{await fs.rm(dest,{recursive:true,force:true});}
 }
 assert.equal(count,36);assert.equal(auvals,12);assert.equal(defects,1);
 const stateRoot=path.join(root,'state-tests');await fs.mkdir(stateRoot,{recursive:true});
 const old=await within(m.cases.find(c=>c.id==='case0').bundle),next=await within(m.state.bundle);
 for(const mode of ['save-v1','migrate','roundtrip']){const result=run(host,[mode==='save-v1'?old:next,'G000','--state',mode,stateRoot,String(m.state.valueId),String(m.state.mixId)]);assert.equal(result.status,0,'AU state '+mode);assert.match(result.stdout,new RegExp('PASS native AUv2 state '+mode));}
 console.log('PASS AUv2 native class-info V1 migration and V2 fresh-instance audio round-trip');
 assert.equal(m.eq.ids.length,4);const eqOld=await within(m.eq.eqold),eqNew=await within(m.eq.eqnew);
 for(const mode of ['save-v2','migrate','roundtrip']){const result=run(host,[mode==='save-v2'?eqOld:eqNew,m.eq.subtype,'--eq',mode,stateRoot,...m.eq.ids.map(String)]);assert.equal(result.status,0,'AU EQ state '+mode);assert.match(result.stdout,new RegExp('PASS AUv2 EQ '+mode+' independent response and state'));}
 const {kinds,advancedKinds}=require('./bc09-batch1-vectors.cjs');assert.equal(m.batch.length,30);
 const vectorsRoot=await fs.realpath(path.join(root,'../au-goldens'));
 for(const kind of [...kinds,...advancedKinds]){
  const entries=m.batch.filter(x=>x.kind===kind);assert.equal(entries.length,2);assert.equal(entries.filter(x=>x.defect).length,1);
  for(const c of entries){assert(/^B\d{3}$/.test(c.subtype));const vectors=await fs.realpath(c.vectors);assert(vectors.startsWith(vectorsRoot+path.sep),'vectors outside generated fixture root');
   const result=run(host,[await within(c.bundle),c.subtype,'--batch',vectors]);
   if(c.defect){assert.equal(result.status,42);assert.match(result.stderr,/GOLDEN_AUDIO_MISMATCH batch/);}
   else{assert.equal(result.status,0);assert.match(result.stdout,new RegExp('PASS batch1 '+kind+' \\d+ independent audio cases'));}
  }
 }
 assert.equal(m.probes.length,4);for(const c of m.probes){if(c.probe==='v4state'){const dir=await fs.realpath(c.fixtureRoot);assert(dir.startsWith(vectorsRoot+path.sep));for(const v of c.versions)for(const mode of ['migrate','roundtrip']){const result=run(host,[await within(c.bundle),c.subtype,'--v4-state',path.join(dir,'state-v'+v+'.txt'),mode]);assert.equal(result.status,0);assert.match(result.stdout,new RegExp('PASS V4 '+mode+' V'+v));}continue;}assert(['latency','capacity'].includes(c.probe));const result=run(host,[await within(c.bundle),c.subtype,'--'+c.probe]);assert.equal(result.status,0);assert.match(result.stdout,/PASS AUv2 (96 DSP parameters|reported latency)/);}
 console.log('PASS 15 AUv2 batch module goldens and 15 exported audio mutants');
 console.log('PASS 36/36 AUv2 golden cases, 12/12 auval validations, 0.2 dB defect detected on '+process.arch);
})().catch(e=>{console.error(e);process.exitCode=1;});
