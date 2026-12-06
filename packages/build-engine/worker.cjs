'use strict';
// Internal trusted-template worker. No renderer or arbitrary source entry point.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {runStage}=require('./supervisor.cjs');
async function buildTrustedProbe({signal,onProgress=()=>{}}={}){
 const {detectToolchain}=require('./toolchain.cjs');
 const toolchain=await detectToolchain({signal});if(!toolchain.ready)return {ok:false,reason:'toolchain-unavailable',issues:toolchain.issues};
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-build-'));
 try{
 await fs.writeFile(path.join(cwd,'CMakeLists.txt'),'cmake_minimum_required(VERSION 3.20)\nproject(chipdip_worker LANGUAGES CXX)\nadd_executable(probe main.cpp)\ntarget_compile_features(probe PRIVATE cxx_std_20)\n',{flag:'wx'});
 await fs.writeFile(path.join(cwd,'main.cpp'),'int main(){return 0;}\n',{flag:'wx'});
 const build=path.join(cwd,'build'),t=toolchain.tools,opts=[];
 if(t.visualStudio){const major=Number(t.visualStudio.version.split('.')[0]);opts.push('-G',major===17?'Visual Studio 17 2022':'Visual Studio 18 2026','-A',process.arch==='arm64'?'ARM64':process.arch==='ia32'?'Win32':'x64','-DCMAKE_GENERATOR_INSTANCE='+t.visualStudio.path);}
 if(t.compiler)opts.push('-DCMAKE_CXX_COMPILER='+t.compiler.path);
 if(t.sdk)opts.push('-DCMAKE_OSX_SYSROOT='+t.sdk.path);
 for(const [stage,args] of [['configure',['-S',cwd,'-B',build,'-DCMAKE_BUILD_TYPE=Release',...opts]],['compile',['--build',build,'--config','Release','--parallel','2']]]){
 onProgress(stage);const r=await runStage(t.cmake.path,args,{cwd,signal});if(!r.ok)return {...r,stage};}
 onProgress('validate');return await runStage(path.join(build,...(process.platform==='win32'?['Release','probe.exe']:['probe'])),[],{cwd,signal});
 }finally{await fs.rm(cwd,{recursive:true,force:true});}
}
module.exports={buildTrustedProbe,runStage};
