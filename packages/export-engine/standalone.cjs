'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {plan,header}=require('./clap.cjs');
async function exportSource(project,identity,out){
 const p=plan(project,identity),root=path.resolve(__dirname,'../..'),folder=path.resolve(out);
 await fs.mkdir(folder,{recursive:false,mode:0o700});
 try{
 for(const [src,dest] of [['native/export/standalone_main.cpp','main.cpp'],['native/src/dsp.hpp','dsp.hpp'],['native/export/standalone_audio.hpp','standalone_audio.hpp']])await fs.copyFile(path.join(root,src),path.join(folder,dest),require('node:fs').constants.COPYFILE_EXCL);
 await fs.writeFile(path.join(folder,'generated_project.hpp'),header(p),{flag:'wx'});
 await fs.writeFile(path.join(folder,'CMakeLists.txt'),'cmake_minimum_required(VERSION 3.20)\nproject(chipdip_standalone LANGUAGES CXX)\nadd_executable(chipdip-standalone main.cpp)\ntarget_compile_features(chipdip-standalone PRIVATE cxx_std_20)\n',{flag:'wx'});
 await fs.writeFile(path.join(folder,'manifest.json'),JSON.stringify({format:'standalone',schema:1,...p,limitations:['offline WAV and synthetic loopback; physical device IO and GUI pending']},null,2),{flag:'wx'});
 return p;
 }catch(e){await fs.rm(folder,{recursive:true,force:true});throw e;}
}
module.exports={exportSource};
