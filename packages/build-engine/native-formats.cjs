'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {plan}=require('../export-engine/clap.cjs');
const {exportSource}=require('../export-engine/standalone.cjs');
const {auPlan,exportAuv2}=require('../export-engine/auv2.cjs');
const {detectToolchain,findExecutable}=require('./toolchain.cjs');
const {runStage}=require('./supervisor.cjs');
const {verifyCompileResources}=require('./resources.cjs');
async function compile(format,project,identity,destination,{signal,onProgress=()=>{},manufacturer,subtype}={}){
 const au=format==='auv2';
 if(au){auPlan(project,identity,manufacturer,subtype);if(process.platform!=='darwin')return {ok:false,reason:'unsupported-platform'};}else plan(project,identity);
 if(!path.isAbsolute(destination))throw Error('Absolute new destination required');
 const dest=path.resolve(destination);await fs.mkdir(dest,{mode:0o700});
 let success=false,cwd,release,sdk,apple;
 try{
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 try{verifyCompileResources();}catch(e){return {ok:false,stage:'resources',reason:'resource-integrity-failed',log:e.message};}
 cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-'+format+'-'));
 onProgress('toolchain');const t=await detectToolchain({signal});
 if(!t.ready)return {ok:false,reason:signal?.aborted?'cancelled':'toolchain-unavailable',issues:t.issues};
 const source=path.join(cwd,'source'),build=path.join(cwd,'build'),opts=[];
 onProgress('source');
 if(au)await exportAuv2(project,identity,manufacturer,subtype,source);else await exportSource(project,identity,source);
 if(t.tools.visualStudio){const v=t.tools.visualStudio;opts.push('-G',Number(v.version.split('.')[0])===17?'Visual Studio 17 2022':'Visual Studio 18 2026','-A',process.arch==='arm64'?'ARM64':process.arch==='ia32'?'Win32':'x64','-DCMAKE_GENERATOR_INSTANCE='+v.path);}
 if(t.tools.compiler)opts.push('-DCMAKE_CXX_COMPILER='+t.tools.compiler.path);
 if(t.tools.sdk)opts.push('-DCMAKE_OSX_SYSROOT='+t.tools.sdk.path);
 const run=async(stage,file,args)=>{const r=await runStage(file,args,{cwd,signal,timeout:600000,limit:262144});return {...r,stage,log:r.ok?r.log:('Command: '+JSON.stringify([file,...args])+'\nExit code: '+String(r.code)+'\nReason: '+r.reason+'\n'+r.log)};};
 if(au){
 release=await require('./sdk-lock.cjs').lockSdk(path.join(os.homedir(),'.chipdip','sdk-cache'),{signal});
 signal=signal?AbortSignal.any([signal,release.signal]):release.signal;
 try{sdk=await require('./vst3-sdk.cjs').acquireSdk({signal,locked:true});}catch(e){return {ok:false,stage:'sdk',reason:'sdk-verification-failed',log:e.message};}
 try{apple=await require('./audio-unit-sdk.cjs').acquireSdk({signal,locked:true});}catch(e){return {ok:false,stage:'sdk',reason:'sdk-verification-failed',log:e.message};}
 opts.push('-DCHIPDIP_VST3_SDK='+sdk,'-DCHIPDIP_VST3_REVISION='+require('./vst3-sdk.cjs').SHA,'-DCHIPDIP_AUDIOUNIT_SDK='+apple,'-DCHIPDIP_AUDIOUNIT_REVISION='+require('./audio-unit-sdk.cjs').SHA,'-DCMAKE_OSX_ARCHITECTURES=arm64;x86_64');
 }else opts.push('-DCHIPDIP_PHYSICAL_AUDIO=ON');
 const target=au?'chipdip-generated-auv2':'chipdip-standalone';
 for(const [stage,args] of [['configure',['-S',source,'-B',build,'-DCMAKE_BUILD_TYPE=Release',...opts]],['compile',['--build',build,'--config','Release','--target',target,'--parallel','2']]]){
 if(release){try{release.assertHeld();await require('./sdk-integrity.cjs').verifyContent(sdk,require('./trusted-sdk/vst3.json'),{rejectGit:true});if(apple)await require('./sdk-integrity.cjs').verifyContent(apple,require('./trusted-sdk/audio-unit.json'),{rejectGit:true});release.assertHeld();}catch(e){return {ok:false,stage:'sdk',reason:'sdk-verification-failed',log:e.message};}}
 try{verifyCompileResources();}catch(e){return {ok:false,stage:'resources',reason:'resource-integrity-failed',log:e.message};}
 onProgress(stage);const r=await run(stage,t.tools.cmake.path,args);if(!r.ok)return r;}
 onProgress('validate');
 const name=au?target+'.component':target+(process.platform==='win32'?'.exe':'');
 const matches=[];async function locate(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){if(e.isSymbolicLink())continue;const p=path.join(dir,e.name);if(e.name===name&&(au?e.isDirectory():e.isFile()))matches.push(p);else if(e.isDirectory())await locate(p);}}
 await locate(build);if(matches.length!==1)throw Error('Expected exactly one native artifact');
 const artifact=matches[0];
 const binary=au?path.join(artifact,'Contents','MacOS',target):artifact;
 const st=await fs.lstat(binary);if(!st.isFile()||!st.size)throw Error('Missing native binary');
 if(au){
 const required=['Contents/Info.plist','Contents/Resources/AudioUnitSDK-LICENSE.txt','Contents/Resources/plugin.vst3/Contents/Info.plist','Contents/Resources/plugin.vst3/Contents/Resources/VST3-SDK-LICENSE.txt'];
 for(const rel of required){const st=await fs.lstat(path.join(artifact,rel));if(!st.isFile()||!st.size)throw Error('Missing AU resource: '+rel);}
 const manifest=JSON.parse(await fs.readFile(path.join(source,'manifest-auv2.json'),'utf8'));
 if(manifest.project.layout?.controls?.length){const expected=await fs.readFile(path.join(source,'editor.uidesc'));const actual=await fs.readFile(path.join(artifact,'Contents/Resources/plugin.vst3/Contents/Resources/editor.uidesc'));if(!actual.equals(expected))throw Error('AU embedded editor resource mismatch');}
 for(const bin of [binary,path.join(artifact,'Contents/Resources/plugin.vst3/Contents/MacOS/chipdip-generated-vst3')]){const r=await run('validate','/usr/bin/lipo',[bin,'-verify_arch','arm64','x86_64']);if(!r.ok)return r;}for(const p of ['Contents/Resources/plugin.vst3','Contents/Resources/AudioUnitSDK-LICENSE.txt'])await fs.stat(path.join(artifact,p));}
 else {for(const args of [['--self-test'],['--session-test'],['--loopback-test','null-loopback']]){const r=await run('validate',artifact,args);if(!r.ok)return r;}}
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 onProgress('export');await fs.cp(artifact,path.join(dest,name),{recursive:true,errorOnExist:true,force:false});
 await fs.copyFile(path.join(source,au?'manifest-auv2.json':'manifest.json'),path.join(dest,'manifest.json'));
 const exported=path.join(dest,name);
 const manifest=JSON.parse(await fs.readFile(path.join(dest,'manifest.json'),'utf8'));
 if(manifest.format!==format||manifest.identity!==identity)throw Error('Export manifest mismatch');
 if(!au){const st=await fs.lstat(exported);if(!st.isFile()||!st.size)throw Error('Missing exported standalone binary');}
 if(release)release.assertHeld();if(signal?.aborted)return {ok:false,reason:'cancelled'};
 success=true;return {ok:true,artifact:exported};
 }finally{try{if(release)await release();}catch(e){success=false;if(!signal?.aborted)throw e;}finally{if(cwd)await fs.rm(cwd,{recursive:true,force:true,maxRetries:10,retryDelay:200});if(!success)await fs.rm(dest,{recursive:true,force:true,maxRetries:10,retryDelay:200});}}
}
module.exports={compileStandalone:(...args)=>compile('standalone',...args),compileAuv2:(...args)=>compile('auv2',...args)};
