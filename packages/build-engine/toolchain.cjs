'use strict';
// Trusted local developer tools only. Not an OS security sandbox.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const exec=promisify(execFile);
const guidance={win32:'Install Visual Studio 2022 or 2026 Build Tools with Desktop development with C++ and Windows SDK.',darwin:'Install Xcode Command Line Tools (xcode-select --install).',linux:'Install GCC or Clang and the distribution C++ development packages.'};
async function findExecutable(name,dirs,platform){
 for(const dir of dirs){if(!path.isAbsolute(dir))continue;const candidate=path.join(dir,name+(platform==='win32'?'.exe':''));
 try{const real=await fs.realpath(candidate);if(!(await fs.stat(real)).isFile())continue;await fs.access(real,platform==='win32'?0:1);return real;}catch{}}
 return null;
}
async function detectToolchain(){
 const platform=process.platform,arch=process.arch;
 const result={platform,arch,ready:false,tools:{},issues:[]};
 if(!guidance[platform]){result.issues.push({code:'unsupported-platform',message:'This operating system is not supported.'});return result;}
 const dirs=(process.env.PATH||'').split(path.delimiter).filter(p=>path.isAbsolute(p));
 const env={PATH:dirs.join(path.delimiter),LANG:'C',LC_ALL:'C'};
 for(const k of ['SystemRoot','WINDIR','TEMP','TMP','TMPDIR','ProgramFiles','ProgramFiles(x86)','ProgramData','LOCALAPPDATA','USERPROFILE','HOME','SystemDrive'])if(process.env[k])env[k]=process.env[k];
 const run=(file,args,cwd)=>exec(file,args,{cwd,env,timeout:30000,maxBuffer:256*1024,windowsHide:true,shell:false});
 const cmake=await findExecutable('cmake',dirs,platform);
 if(!cmake){result.issues.push({code:'missing-cmake',message:'Install CMake 3.20 or newer and add it to PATH.'});return result;}
 try{const v=await run(cmake,['--version']);const m=v.stdout.match(/cmake version (\d+)\.(\d+)(?:\.(\d+))?/);if(!m||Number(m[1])<3||(Number(m[1])===3&&Number(m[2])<20))throw Error('version');result.tools.cmake={path:cmake,version:m[0]};}catch{result.issues.push({code:'cmake-version',message:'CMake 3.20 or newer must run successfully.'});return result;}
 let compiler=null, generator=[];
 if(platform==='win32'){
 const root=process.env['ProgramFiles(x86)'];const vs=root&&path.join(root,'Microsoft Visual Studio','Installer','vswhere.exe');
 try{if(!vs||!path.isAbsolute(vs))throw Error('missing vswhere');const v=await run(vs,['-latest','-products','*','-requires','Microsoft.VisualStudio.Component.VC.Tools.x86.x64','-format','json','-utf8']);const install=JSON.parse(v.stdout.replace(/^\uFEFF/,''))[0];if(!install||!path.isAbsolute(install.installationPath))throw Error('no C++ installation');const major=Number(install.installationVersion.split('.')[0]);const name=major===17?'Visual Studio 17 2022':major===18?'Visual Studio 18 2026':null;if(!name)throw Error('Unsupported Visual Studio major '+major);result.tools.visualStudio={path:install.installationPath,version:install.installationVersion};generator=['-G',name,'-A',arch==='arm64'?'ARM64':arch==='ia32'?'Win32':'x64','-DCMAKE_GENERATOR_INSTANCE='+install.installationPath];}catch(e){result.issues.push({code:'missing-msvc',message:guidance[platform],diagnostic:String(e.stderr||e.message).slice(0,2000)});return result;}
 }else if(platform==='darwin'){
 try{const c=await run('/usr/bin/xcrun',['--find','clang++']);compiler=c.stdout.trim();if(!path.isAbsolute(compiler))throw Error('missing');const sdk=await run('/usr/bin/xcrun',['--show-sdk-path']);const sdkPath=sdk.stdout.trim();if(!path.isAbsolute(sdkPath))throw Error('missing');result.tools.sdk={path:sdkPath};generator=['-DCMAKE_OSX_SYSROOT='+sdkPath];}catch{result.issues.push({code:'missing-apple-sdk',message:guidance[platform]});return result;}
 }else{compiler=await findExecutable('g++',dirs,platform)||await findExecutable('clang++',dirs,platform);if(!compiler){result.issues.push({code:'missing-compiler',message:guidance[platform]});return result;}}
 if(compiler){try{const v=await run(compiler,['--version']);result.tools.compiler={path:compiler,version:v.stdout.split(/\r?\n/)[0]};generator.push('-DCMAKE_CXX_COMPILER='+compiler);}catch{result.issues.push({code:'compiler-unusable',message:guidance[platform]});return result;}}
 let dir;let phase='configure';
 try{dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-probe-'));
 await fs.writeFile(path.join(dir,'CMakeLists.txt'),'cmake_minimum_required(VERSION 3.20)\nproject(chipdip_probe LANGUAGES CXX)\nadd_executable(probe main.cpp)\ntarget_compile_features(probe PRIVATE cxx_std_20)\n',{flag:'wx'});
 await fs.writeFile(path.join(dir,'main.cpp'),'#include <span>\n#include <array>\nint main(){std::array<int,2> a{1,2};return std::span(a)[1]==2?0:1;}\n',{flag:'wx'});
 const build=path.join(dir,'build');await run(cmake,['-S',dir,'-B',build,'-DCMAKE_BUILD_TYPE=Release',...generator],dir);
 phase='compile';await run(cmake,['--build',build,'--config','Release','--parallel','2'],dir);
 phase='execute';const binary=path.join(build,...(platform==='win32'?['Release','probe.exe']:['probe']));await run(binary,[],dir);
 result.ready=true;result.probe='passed';
 }catch(e){result.issues.push({code:'probe-'+phase,message:'C++20 compile probe failed during '+phase+'. '+guidance[platform],diagnostic:String(e.stderr||e.stdout||e.message).slice(0,4000)});}
 finally{if(dir)await fs.rm(dir,{recursive:true,force:true});}
 return result;
}
module.exports={detectToolchain,findExecutable};
