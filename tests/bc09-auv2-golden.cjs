'use strict';
// auval requires component discovery in the CI user's standard component directory.
// Only generated fixtures are temporarily staged there; all are removed in finally.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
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
   // The embedded factory probe does not register this bundle with the OS.
   // Confirm the staged plist and refresh only the disposable CI user's registrar.
   const plist=path.join(dest,'Contents','Info.plist');
   const metadata=run('/usr/bin/plutil',['-extract','AudioComponents','json','-o','-',plist]);
   assert.equal(metadata.status,0,'missing AudioComponents metadata');
   assert(JSON.parse(metadata.stdout).some(x=>x.type==='aufx'&&x.subtype===c.subtype&&x.manufacturer==='ChDp'&&x.factoryFunction==='AUWrapperFactory'&&x.name.startsWith('CHIPDIP: ')));
   // Explicitly register this staged bundle with LaunchServices before requesting
   // AudioComponent enumeration. No code signing, security settings, or test bypass.
   const executable=path.join(dest,'Contents','MacOS','chipdip-generated-auv2');
   const stat=await fs.stat(executable);assert(stat.isFile()&&(stat.mode&0o111),'staged AU executable missing');
   assert.equal(run('/usr/bin/plutil',['-lint',plist]).status,0);
   assert.equal(run('/usr/bin/file',[executable]).status,0);
   assert.equal(run('/usr/bin/touch',[dest]).status,0);
   const lsregister='/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister';
   assert.equal(run(lsregister,['-f',dest]).status,0,'LaunchServices bundle registration failed');
   const refresh=run('/usr/bin/killall',['-u',os.userInfo().username,'AudioComponentRegistrar']);
   assert([0,1].includes(refresh.status),'registrar refresh failed');
   // Discovery may be asynchronous. Wait for this exact component, not a substitute.
   let discovered=false;
   for(let attempt=0;attempt<15;attempt++){
    const listing=run('/usr/bin/auval',['-a']);
    assert.equal(listing.status,0,'auval discovery enumeration failed');
    if(listing.stdout.split(/\r?\n/).some(line=>line.trim().split(/\s+/).slice(0,3).join(' ')==='aufx '+c.subtype+' ChDp')){discovered=true;break;}
    await pause(1000);
   }
   if(!discovered){
    run('/usr/bin/codesign',['-dv','--verbose=4',dest]); // diagnostics only
    run('/usr/bin/log',['show','--last','2m','--style','compact','--predicate','process == "AudioComponentRegistrar" AND (eventMessage CONTAINS[c] "chipdip" OR eventMessage CONTAINS[c] "G000")']);
   }
   assert(discovered,'AU registrar did not discover '+c.subtype);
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
 console.log('PASS 36/36 AUv2 golden cases, 12/12 auval validations, 0.2 dB defect detected on '+process.arch);
})().catch(e=>{console.error(e);process.exitCode=1;});
