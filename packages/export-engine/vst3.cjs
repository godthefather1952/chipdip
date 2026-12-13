'use strict';
// First native VST3 slice: validated gain stages, fixed source template.
const {plan,header}=require('./clap.cjs');
const {createHash}=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const {layoutHeader,layoutPlan}=require('./layout.cjs');
const {editorXml}=require('./vstgui.cjs');
function uid(identity,role){const b=createHash('sha256').update('chipdip:vst3:'+role+':'+identity).digest();return [0,4,8,12].map(i=>b.readUInt32BE(i));}
function vstPlan(project,identity){
 const p=plan(project,identity);
 if(!/^[\x20-\x7e]{1,63}$/.test(p.project.name))throw Error('VST3 prototype requires an ASCII display name of at most 63 bytes');
 const used=new Set([0x7fffffff]);
 const params=p.params.map(q=>{const id=q.id&0x7fffffff;if(used.has(id))throw Error('VST3 parameter ID collision');used.add(id);return {...q,id};});
 return {...p,params,processorUid:uid(identity,'processor'),controllerUid:uid(identity,'controller')};
}
function vstHeader(p){
 const hex=words=>words.map(n=>'0x'+n.toString(16).padStart(8,'0')+'u').join(', ');
 return header(p)+'\n#define CHIPDIP_PROCESSOR_UID '+hex(p.processorUid)+'\n#define CHIPDIP_CONTROLLER_UID '+hex(p.controllerUid)+'\n';
}
async function exportVst3(project,identity,out){
 const p=vstPlan(project,identity),folder=path.resolve(out);
 await fs.mkdir(folder,{recursive:false,mode:0o700});
 try{
  for(const [src,dest] of [['native/export/vst3/plugin.cpp','plugin.cpp'],['native/src/dsp.hpp','dsp.hpp'],['native/src/block_chain.hpp','block_chain.hpp'],['native/src/dynamics.hpp','dynamics.hpp'],['native/src/catalog_reverb.hpp','catalog_reverb.hpp'],['native/src/module_registry.hpp','module_registry.hpp'],['native/export/ui_model.hpp','ui_model.hpp'],['native/export/vst3/StandaloneCMake.txt','CMakeLists.txt']])await fs.copyFile(path.join(ROOT,src),path.join(folder,dest),require('node:fs').constants.COPYFILE_EXCL);
  await fs.writeFile(path.join(folder,'generated_project.hpp'),vstHeader(p),{flag:'wx'});
  await fs.writeFile(path.join(folder,'generated_layout.hpp'),layoutHeader(p),{flag:'wx'});
  const editor=editorXml(p);
  if(editor)await fs.writeFile(path.join(folder,'editor.uidesc'),editor,{flag:'wx'});
  await fs.writeFile(path.join(folder,'manifest.json'),JSON.stringify({...p,format:'vst3',...(w=>w.length?{preflightWarnings:w}:{})(layoutPlan(p).warnings),schema:p.project.version,sdkCommit:'9fad9770f2ae8542ab1a548a68c1ad1ac690abe0',limitations:['built-in trusted stages','filter cutoff clamped below Nyquist at low sample rates','gain-only accepts any finite positive sample rate; other stages require at least 8 kHz and bounded history memory; delay time automation crossfades taps',editor?'Linux X11 editor painting and host gesture tested; Windows/macOS window interaction pending':'no native editor without a saved layout','unsigned development build','no DAW validation yet']},null,2),{flag:'wx'});
  await fs.writeFile(path.join(folder,'README.md'),'# CHIPDIP generated VST3 source\nClone the official VST3 SDK at commit 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0 with recursive submodules. Use CMake 3.25 or newer and a C++20 compiler. Configure with cmake -S . -B build -DCHIPDIP_VST3_SDK=/absolute/sdk/path -DCMAKE_BUILD_TYPE=Release; build with cmake --build build --config Release --target chipdip-generated-vst3; validate using ctest --test-dir build -C Release --output-on-failure. SDK MIT notice must accompany redistribution. No CHIPDIP or AI runtime required. Development source only; do not claim DAW acceptance.\n',{flag:'wx'});
  return p;
 }catch(e){await fs.rm(folder,{recursive:true,force:true});throw e;}
}
module.exports={vstPlan,vstHeader,exportVst3};
if(require.main===module){
 (async()=>{const [input,identity,out,...extra]=process.argv.slice(2);if(!input||!identity||!out||extra.length)throw Error('Usage: node packages/export-engine/vst3.cjs project.json com.vendor.plugin new-directory');
 const fd=await fs.open(input,'r');let raw;try{const st=await fd.stat();if(!st.isFile()||st.size>1e6)throw Error('Invalid project file');const b=Buffer.alloc(st.size);let at=0;while(at<b.length){const r=await fd.read(b,at,b.length-at,at);if(!r.bytesRead)throw Error('Project changed');at+=r.bytesRead;}const x=Buffer.alloc(1);if((await fd.read(x,0,1,at)).bytesRead)throw Error('Project changed');raw=b.toString('utf8');}finally{await fd.close();}
 await exportVst3(JSON.parse(raw),identity,out);console.log('VST3 source generated (not compiled): '+identity);
 })().catch(e=>{console.error(e.message);process.exitCode=1;});
}
