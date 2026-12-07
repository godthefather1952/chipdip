'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {vstPlan:plan,exportVst3:exportSource}=require('../export-engine/vst3.cjs');
const {detectToolchain}=require('./toolchain.cjs');
const {runStage}=require('./supervisor.cjs');
const {verifyCompileResources}=require('./resources.cjs');
async function compileVst3(project,identity,destination,{signal,onProgress=()=>{}}={}){
 plan(project,identity);
 if(!path.isAbsolute(destination))throw Error('Absolute new destination required');
 const dest=path.resolve(destination);
 // Exclusive destination ownership; never remove an existing user directory.
 await fs.mkdir(dest,{mode:0o700});
 let success=false,cwd,release,sdk,apple;
 try{
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 try{verifyCompileResources();}catch(e){return {ok:false,stage:'resources',reason:'resource-integrity-failed',log:e.message};}
 cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-vst3-'));
 onProgress('toolchain');const t=await detectToolchain({signal});
 if(!t.ready)return {ok:false,reason:signal?.aborted?'cancelled':'toolchain-unavailable',issues:t.issues};
 const source=path.join(cwd,'source'),build=path.join(cwd,'build'),opts=[];
 onProgress('source');await exportSource(project,identity,source);
 if(t.tools.visualStudio){const v=t.tools.visualStudio;opts.push('-G',Number(v.version.split('.')[0])===17?'Visual Studio 17 2022':'Visual Studio 18 2026','-A',process.arch==='arm64'?'ARM64':process.arch==='ia32'?'Win32':'x64','-DCMAKE_GENERATOR_INSTANCE='+v.path);}
 if(t.tools.compiler)opts.push('-DCMAKE_CXX_COMPILER='+t.tools.compiler.path);
 if(t.tools.sdk)opts.push('-DCMAKE_OSX_SYSROOT='+t.tools.sdk.path);
 release=await require('./sdk-lock.cjs').lockSdk(path.join(os.homedir(),'.chipdip','sdk-cache'),{signal});
 signal=signal?AbortSignal.any([signal,release.signal]):release.signal;
 
 try{sdk=await require('./vst3-sdk.cjs').acquireSdk({signal,locked:true});}catch(e){return {ok:false,stage:'sdk',reason:signal?.aborted?'cancelled':'sdk-verification-failed',log:e.message};}
 opts.push('-DCHIPDIP_VST3_SDK='+sdk,'-DCHIPDIP_VST3_REVISION='+require('./vst3-sdk.cjs').SHA);
 // Fixed host fixture only when the project matches the trusted gain fixture.
 // Production compilation never accepts a host source or CMake arguments.

 for(const [stage,args] of [['configure',['-S',source,'-B',build,'-DCMAKE_BUILD_TYPE=Release',...opts]],['compile',['--build',build,'--config','Release','--target','chipdip-generated-vst3','--parallel','2']]]){
 if(release){try{release.assertHeld();await require('./sdk-integrity.cjs').verifyContent(sdk,require('./trusted-sdk/vst3.json'),{rejectGit:true});if(apple)await require('./sdk-integrity.cjs').verifyContent(apple,require('./trusted-sdk/audio-unit.json'),{rejectGit:true});release.assertHeld();}catch(e){return {ok:false,stage:'sdk',reason:'sdk-verification-failed',log:e.message};}}
 try{verifyCompileResources();}catch(e){return {ok:false,stage:'resources',reason:'resource-integrity-failed',log:e.message};}
 onProgress(stage);const r=await runStage(t.tools.cmake.path,args,{cwd,signal,timeout:600000,limit:262144});if(!r.ok)return {...r,stage};}
 onProgress('validate');
 const name='chipdip-generated-vst3.vst3';
 async function locate(dir){const found=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){if(e.isSymbolicLink())continue;const p=path.join(dir,e.name);if(e.name===name&&e.isDirectory())found.push(p);else if(e.isDirectory())found.push(...await locate(p));}return found;}
 const matches=await locate(build);if(matches.length!==1)throw Error('Expected exactly one VST3 bundle');
 const artifact=matches[0],license=path.join(artifact,'Contents','Resources','VST3-SDK-LICENSE.txt');
 if(!(await fs.stat(license)).isFile())throw Error('Missing VST3 license');
 const generated=await fs.readFile(path.join(source,'manifest.json'),'utf8');
 if(JSON.parse(generated).project.layout?.controls?.length){
  const expected=await fs.readFile(path.join(source,'editor.uidesc'));
  const actual=await fs.readFile(path.join(artifact,'Contents','Resources','editor.uidesc'));
  if(!actual.equals(expected))throw Error('VST3 editor resource mismatch');
 }
 const contents=path.join(artifact,'Contents');if(!(await fs.stat(contents)).isDirectory())throw Error('Invalid VST3 bundle');
 // Run the official validator against the actual built bundle before export.
 const ctest=path.join(path.dirname(t.tools.cmake.path),process.platform==='win32'?'ctest.exe':'ctest');
 const checked=await runStage(ctest,['--test-dir',build,'-C','Release','--no-tests=error','--output-on-failure'],{cwd,signal,timeout:180000,limit:262144});if(!checked.ok)return {...checked,stage:'validate'};
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 onProgress('export');
 await fs.cp(artifact,path.join(dest,name),{recursive:true,errorOnExist:true,force:false});
 await fs.copyFile(license,path.join(dest,'VST3-SDK-LICENSE.txt'));
 await fs.copyFile(path.join(source,'manifest.json'),path.join(dest,'manifest.json'));
 if(release)release.assertHeld();if(signal?.aborted)return {ok:false,reason:'cancelled'};
 success=true;return {ok:true,artifact:path.join(dest,name)};
 }finally{try{if(release)await release();}catch(e){success=false;if(!signal?.aborted)throw e;}finally{if(cwd)await fs.rm(cwd,{recursive:true,force:true,maxRetries:10,retryDelay:200});if(!success)await fs.rm(dest,{recursive:true,force:true,maxRetries:10,retryDelay:200});}}
}
module.exports={compileVst3};
