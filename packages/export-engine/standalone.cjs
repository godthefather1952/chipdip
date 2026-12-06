'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {plan,header}=require('./clap.cjs');
const {layoutHeader}=require('./layout.cjs');
async function exportSource(project,identity,out){
 const p=plan(project,identity),root=path.resolve(__dirname,'../..'),folder=path.resolve(out);
 await fs.mkdir(folder,{recursive:false,mode:0o700});
 try{
 for(const [src,dest] of [['native/export/standalone_main.cpp','main.cpp'],['native/src/dsp.hpp','dsp.hpp'],['native/export/standalone_audio.hpp','standalone_audio.hpp'],['native/export/standalone_device.hpp','standalone_device.hpp'],['native/export/standalone_session.hpp','standalone_session.hpp'],['native/export/standalone_window_x11.hpp','standalone_window_x11.hpp'],['native/export/native_ui_x11.hpp','native_ui_x11.hpp'],['native/export/native_ui_win32.hpp','native_ui_win32.hpp'],['native/export/native_ui_cocoa.hpp','native_ui_cocoa.hpp'],['native/export/standalone_window_cocoa.mm','standalone_window_cocoa.mm'],['native/export/standalone_window_win32.hpp','standalone_window_win32.hpp'],['native/export/ui_model.hpp','ui_model.hpp'],['native/vendor/miniaudio/miniaudio.h','miniaudio.h']])await fs.copyFile(path.join(root,src),path.join(folder,dest),require('node:fs').constants.COPYFILE_EXCL);
 await fs.writeFile(path.join(folder,'generated_project.hpp'),header(p),{flag:'wx'});
 await fs.writeFile(path.join(folder,'generated_layout.hpp'),layoutHeader(p),{flag:'wx'});
 await fs.writeFile(path.join(folder,'CMakeLists.txt'),'cmake_minimum_required(VERSION 3.20)\nproject(chipdip_standalone LANGUAGES C CXX)\nadd_executable(chipdip-standalone main.cpp)\ntarget_compile_features(chipdip-standalone PRIVATE cxx_std_20)\noption(CHIPDIP_PHYSICAL_AUDIO "Enable miniaudio device backend" ON)\nif(CHIPDIP_PHYSICAL_AUDIO)\n target_sources(chipdip-standalone PRIVATE miniaudio_impl.c)\n target_compile_definitions(chipdip-standalone PRIVATE CHIPDIP_PHYSICAL_AUDIO=1)\n if(UNIX)\n  find_package(Threads REQUIRED)\n  target_link_libraries(chipdip-standalone PRIVATE Threads::Threads ${CMAKE_DL_LIBS} m)\n endif()\n if(UNIX AND NOT APPLE)\n  find_package(X11 QUIET)\n  if(X11_FOUND)\n   target_link_libraries(chipdip-standalone PRIVATE X11::X11)\n   target_compile_definitions(chipdip-standalone PRIVATE CHIPDIP_STANDALONE_X11=1)\n  endif()\n endif()\n if(WIN32)\n  target_link_libraries(chipdip-standalone PRIVATE user32 gdi32)\n  target_compile_definitions(chipdip-standalone PRIVATE CHIPDIP_STANDALONE_WIN32=1 NOMINMAX)\n endif()\n if(APPLE)\n  enable_language(OBJCXX)\n  target_sources(chipdip-standalone PRIVATE standalone_window_cocoa.mm)\n  set_target_properties(chipdip-standalone PROPERTIES OBJCXX_STANDARD 20 OBJCXX_STANDARD_REQUIRED YES)\n  target_compile_definitions(chipdip-standalone PRIVATE CHIPDIP_STANDALONE_COCOA=1)\n  target_link_libraries(chipdip-standalone PRIVATE "-framework Cocoa")\n  target_link_libraries(chipdip-standalone PRIVATE "-framework CoreAudio" "-framework AudioToolbox" "-framework CoreFoundation")\n endif()\nendif()\n',{flag:'wx'});
 await fs.writeFile(path.join(folder,'miniaudio_impl.c'),'#define MINIAUDIO_IMPLEMENTATION\n#include "miniaudio.h"\n',{flag:'wx'});
 await fs.writeFile(path.join(folder,'manifest.json'),JSON.stringify({format:'standalone',schema:1,...p,limitations:['offline WAV, synthetic loopback and experimental physical duplex; hardware acceptance and GUI pending']},null,2),{flag:'wx'});
 return p;
 }catch(e){await fs.rm(folder,{recursive:true,force:true});throw e;}
}
module.exports={exportSource};
