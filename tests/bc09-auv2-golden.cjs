'use strict';
// auval requires component discovery in the CI user's standard component directory.
// Only generated fixtures are temporarily staged there; all are removed in finally.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// Observe first, assert later: diagnostic failures must not hide the original failure.
function observe(exe,args,timeout=180000){
 let x;try{x=spawnSync(exe,args,{encoding:'utf8',timeout,maxBuffer:16*1024*1024});}catch(error){x={status:null,error,stdout:'',stderr:''};}
 console.log('AU command: '+exe+' '+JSON.stringify(args)+' status='+x.status);
 if(x.stdout)console.log(x.stdout);if(x.stderr)console.error(x.stderr);if(x.error)console.error(x.error.message);
 return x;
}
function run(exe,args){const x=observe(exe,args);assert(!x.error,x.error?.message);return x;}
const ok=x=>x&&!x.error&&x.status===0;
const exact=(listing,subtype)=>String(listing?.stdout||'').split(/\r?\n/).some(line=>line.trim().split(/\s+/).slice(0,3).join(' ')==='aufx '+subtype+' ChDp');
function diagnostics(dest,componentDir){
 const plist=path.join(dest,'Contents','Info.plist'),executable=path.join(dest,'Contents','MacOS','chipdip-generated-auv2');
 console.log('AU diagnostics for '+dest);
 const listing=observe('/usr/bin/auval',['-a'],10000);
 observe('/bin/ls',['-la',componentDir],10000);
 observe('/bin/ls',['-la',path.dirname(executable)],10000);
 observe('/usr/bin/plutil',['-p',plist],10000);
 const metadata=observe('/usr/bin/plutil',['-extract','AudioComponents','json','-o','-',plist],10000);
 const lint=observe('/usr/bin/plutil',['-lint',plist],10000);
 const binary=observe('/usr/bin/file',[executable],10000);
 observe('/usr/bin/uname',['-m'],10000);
 observe('/usr/bin/codesign',['-dv','--verbose=4',dest],10000); // read-only diagnostics; never sign
 observe('/usr/bin/log',['show','--predicate','process == "AudioComponentRegistrar"','--last','2m'],20000);
 return {listing,metadata,lint,binary};
}
(async()=>{
 assert.equal(process.platform,'darwin');assert.equal(process.env.CI,'true','CI-only AU staging');
 const config=path.resolve(process.argv[2]),root=path.dirname(config),m=JSON.parse(await fs.readFile(config,'utf8'));
 assert.equal(m.cases.length,13);assert.equal(new Set(m.cases.map(x=>x.subtype)).size,13);assert.equal(m.cases.filter(x=>x.defect).length,1);
 const within=async p=>{const real=await fs.realpath(p);assert(real.startsWith(root+path.sep),'fixture outside build directory');return real;};
 const host=await within(m.host),componentDir=path.join(os.homedir(),'Library','Audio','Plug-Ins','Components');
 await fs.mkdir(componentDir,{recursive:true});let count=0,auvals=0,defects=0;
 for(const c of m.cases){
  assert(/^G\d{3}$/.test(c.subtype));const bundle=await within(c.bundle);
  const probe=observe(host,[bundle,c.subtype,...c.args]);
  if(c.defect){assert(!probe.error,probe.error?.message);assert.equal(probe.status,42);assert.match(probe.stderr,/GOLDEN_AUDIO_MISMATCH/);defects++;console.log('PASS independent AUv2 host rejected 0.2 dB defect');continue;}
  const dest=path.join(componentDir,'CHIPDIP-BC09-'+c.subtype+'.component');
  // Exclusive directory ownership prevents overwriting unrelated installed components.
  await fs.mkdir(dest);
  try{
   let copy,touch,refresh,stat,statError,diag,discovered=false;
   const polls=[];
   const executable=path.join(dest,'Contents','MacOS','chipdip-generated-auv2');
   try{
    copy=observe('/usr/bin/ditto',[bundle,dest]);
    try{stat=await fs.stat(executable);}catch(error){statError=error;console.error(error.message);}
    if(ok(copy)){
     touch=observe('/usr/bin/touch',[dest],10000);
     // Refresh only the disposable CI user's AudioComponentRegistrar.
     refresh=observe('/usr/bin/killall',['-9','-u',os.userInfo().username,'AudioComponentRegistrar'],10000);
     // Fifteen attempts with bounded command time; never accept a different component.
     if(ok(touch)&&!refresh.error&&[0,1].includes(refresh.status)){
      for(let attempt=0;attempt<15;attempt++){
       const listing=observe('/usr/bin/auval',['-a'],10000);polls.push(listing);
       if(!ok(listing))break;
       if(exact(listing,c.subtype)){discovered=true;break;}
       if(attempt<14)await pause(1000);
      }
     }
    }
   }finally{
    // Always collect diagnostics before acceptance assertions and before removing the bundle.
    diag=diagnostics(dest,componentDir);
   }
   assert(!probe.error,probe.error?.message);assert.equal(probe.status,0);assert.match(probe.stdout,/PASS exported AUv2 golden/);assert.equal((probe.stdout.match(/PASS AUv2 golden rate=/g)||[]).length,3);count+=3;
   assert(ok(copy),'AU staging failed');
   assert(ok(diag.metadata),'missing AudioComponents metadata');
   assert(JSON.parse(diag.metadata.stdout).some(x=>x.type==='aufx'&&x.subtype===c.subtype&&x.manufacturer==='ChDp'&&x.factoryFunction==='AUWrapperFactory'&&x.name.startsWith('CHIPDIP: ')));
   assert(!statError&&stat&&stat.isFile()&&(stat.mode&0o111),'staged AU executable missing');
   assert(ok(diag.lint),'invalid staged AU plist');assert(ok(diag.binary),'cannot inspect staged AU executable');
   assert(ok(touch),'AU touch failed');
   assert(refresh&&!refresh.error&&[0,1].includes(refresh.status),'registrar refresh failed');
   assert(polls.length>0&&polls.every(ok),'auval discovery enumeration failed');
   assert(ok(diag.listing),'final auval discovery enumeration failed');
   assert(discovered&&exact(diag.listing,c.subtype),'AU registrar did not discover '+c.subtype);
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
 const {kinds,advancedKinds,distortionKinds,modulationKinds,reverbKinds,utilityKinds,delayKinds,a9Kinds}=require('./bc09-batch1-vectors.cjs');assert.equal(m.batch.length,78);
 const vectorsRoot=await fs.realpath(path.join(root,'../au-goldens'));
 for(const kind of [...kinds,...advancedKinds,...distortionKinds,...modulationKinds,...reverbKinds,...utilityKinds,...delayKinds,...a9Kinds,'graphic_eq']){
  const entries=m.batch.filter(x=>x.kind===kind);assert.equal(entries.length,2);assert.equal(entries.filter(x=>x.defect).length,1);
  for(const c of entries){assert(/^[BRUTNQ]\d{3}$/.test(c.subtype));const vectors=await fs.realpath(c.vectors);assert(vectors.startsWith(vectorsRoot+path.sep),'vectors outside generated fixture root');
   const result=run(host,[await within(c.bundle),c.subtype,'--batch',vectors]);
   if(c.defect){assert.equal(result.status,42);assert.match(result.stderr,/GOLDEN_AUDIO_MISMATCH batch/);}
   else{assert.equal(result.status,0);assert.match(result.stdout,new RegExp('PASS batch1 '+kind+' \\d+ independent audio cases'));}
  }
 }
 assert.equal(m.probes.length,4);for(const c of m.probes){if(c.probe==='v4state'){const dir=await fs.realpath(c.fixtureRoot);assert(dir.startsWith(vectorsRoot+path.sep));for(const v of c.versions)for(const mode of ['migrate','roundtrip']){const result=run(host,[await within(c.bundle),c.subtype,'--v4-state',path.join(dir,'state-v'+v+'.txt'),mode]);assert.equal(result.status,0);assert.match(result.stdout,new RegExp('PASS V4 '+mode+' V'+v));}continue;}assert(['latency','capacity'].includes(c.probe));const result=run(host,[await within(c.bundle),c.subtype,'--'+c.probe]);assert.equal(result.status,0);assert.match(result.stdout,/PASS AUv2 (96 DSP parameters|reported latency)/);}
 console.log('PASS 39 AUv2 batch module goldens and 39 exported audio mutants');
 console.log('PASS 36/36 AUv2 golden cases, 12/12 auval validations, 0.2 dB defect detected on '+process.arch);
})().catch(e=>{console.error(e);process.exitCode=1;});
