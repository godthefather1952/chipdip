'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {plan,exportSource}=require('../export-engine/clap.cjs');
const {detectToolchain}=require('./toolchain.cjs');
const {runStage}=require('./supervisor.cjs');
const {verifyCompileResources}=require('./resources.cjs');
async function compileClap(project,identity,destination,{signal,onProgress=()=>{}}={}){
 plan(project,identity);
 if(!path.isAbsolute(destination))throw Error('Absolute new destination required');
 const dest=path.resolve(destination);
 // Exclusive destination ownership; never remove an existing user directory.
 await fs.mkdir(dest,{mode:0o700});
 let success=false,cwd;
 try{
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 try{verifyCompileResources();}catch(e){return {ok:false,stage:'resources',reason:'resource-integrity-failed',log:e.message};}
 cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-clap-'));
 onProgress('toolchain');const t=await detectToolchain({signal});
 if(!t.ready)return {ok:false,reason:signal?.aborted?'cancelled':'toolchain-unavailable',issues:t.issues};
 const source=path.join(cwd,'source'),build=path.join(cwd,'build'),opts=[];
 onProgress('source');await exportSource(project,identity,source);
 if(t.tools.visualStudio){const v=t.tools.visualStudio;opts.push('-G',Number(v.version.split('.')[0])===17?'Visual Studio 17 2022':'Visual Studio 18 2026','-A',process.arch==='arm64'?'ARM64':process.arch==='ia32'?'Win32':'x64','-DCMAKE_GENERATOR_INSTANCE='+v.path);}
 if(t.tools.compiler)opts.push('-DCMAKE_CXX_COMPILER='+t.tools.compiler.path);
 if(t.tools.sdk)opts.push('-DCMAKE_OSX_SYSROOT='+t.tools.sdk.path);
 if(process.platform==='linux')opts.push('-DCHIPDIP_REQUIRE_X11_GUI=ON');
 for(const [stage,args] of [['configure',['-S',source,'-B',build,'-DCMAKE_BUILD_TYPE=Release',...opts]],['compile',['--build',build,'--config','Release','--parallel','2']]]){
 try{verifyCompileResources();}catch(e){return {ok:false,stage:'resources',reason:'resource-integrity-failed',log:e.message};}
 onProgress(stage);const r=await runStage(t.tools.cmake.path,args,{cwd,signal,timeout:300000,limit:262144});if(!r.ok)return {...r,stage};}
 onProgress('validate');
 const root=path.join(build,'artifact','Release'),name='chipdip-generated-clap.clap',artifact=path.join(root,name);
 const binary=process.platform==='darwin'?path.join(artifact,'Contents','MacOS','chipdip-generated-clap'):artifact;
 const st=await fs.lstat(binary);if(!st.isFile()||!st.size)throw Error('Missing native CLAP binary');
 const sdk=path.join(build,'_deps','export_clap-src'),license=path.join(sdk,'LICENSE');
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 onProgress('export');
 await fs.cp(artifact,path.join(dest,name),{recursive:true,errorOnExist:true,force:false});
 await fs.copyFile(license,path.join(dest,'CLAP-LICENSE.txt'));
 await fs.copyFile(path.join(source,'manifest.json'),path.join(dest,'manifest.json'));
 const exported=path.join(dest,name);
 const required=[path.join(dest,'CLAP-LICENSE.txt'),path.join(dest,'manifest.json'),process.platform==='darwin'?path.join(exported,'Contents','MacOS','chipdip-generated-clap'):exported];
 if(process.platform==='darwin')required.push(path.join(exported,'Contents','Info.plist'));
 for(const file of required){const st=await fs.lstat(file);if(!st.isFile()||!st.size)throw Error('Missing CLAP export content: '+file);}
 const manifest=JSON.parse(await fs.readFile(path.join(dest,'manifest.json'),'utf8'));
 if(manifest.format!=='clap'||manifest.identity!==identity)throw Error('CLAP manifest mismatch');
 success=true;return {ok:true,artifact:exported};
 }finally{if(cwd)await fs.rm(cwd,{recursive:true,force:true,maxRetries:10,retryDelay:200});if(!success)await fs.rm(dest,{recursive:true,force:true,maxRetries:10,retryDelay:200});}
}
module.exports={compileClap};
