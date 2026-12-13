'use strict';
// Source-only generator. Validated data enters a fixed native template, never AI code.
const {validate,kinds}=require('../project-engine/project.cjs');
const {normalize,parameterIds,registry,MAX_CHAIN_PARAMETERS,isDynamicsKind}=require('../project-engine/module-registry.cjs');
const supported=Object.freeze(Object.keys(registry));
const units=Object.freeze({gain:'dB',lowpass:'Hz',highpass:'Hz',saturation:'drive',compressor:'dB',limiter:'dB',gate:'dB',delay:'ms',tremolo:'Hz',chorus:'Hz',ambience:'feedback',dc_blocker:'Hz',stereo_width:'ratio',stereo_balance:'balance',pan:'pan',mono:'source',polarity_invert:'mode',mid_side:'dB',low_shelf:'Hz',high_shelf:'Hz',parametric_bell:'Hz',notch:'Hz',bandpass:'Hz',allpass:'Hz',studio_compressor:'dB',lookahead_limiter:'dB',studio_gate:'dB',downward_expander:'dB',resonant_lowpass:'Hz',resonant_highpass:'Hz',tilt_eq:'Hz',lowpass_24:'Hz',highpass_24:'Hz',de_esser:'dB',soft_clipper:'dB',hard_clipper:'dB',overdrive:'dB',tube_saturation:'dB',tape_saturation:'dB',waveshaper:'amount',bitcrusher:'bits',sample_rate_reducer:'Hz',vibrato:'Hz',flanger:'Hz',phaser:'Hz',ring_modulator:'Hz',auto_filter:'Hz',harmonic_tremolo:'Hz',auto_pan:'Hz',stereo_tremolo:'Hz',rotary_speaker:'Hz',ping_pong_delay:'ms',feedback_delay:'ms',transient_shaper:'dB',upward_compressor:'dB',plate_reverb:'s',room_reverb:'s',hall_reverb:'s',graphic_eq:'dB'});
const {createHash}=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const {layoutHeader,layoutPlan}=require('./layout.cjs');
const cppString=s=>'"'+Array.from(Buffer.from(s,'utf8'),b=>'\\'+b.toString(8).padStart(3,'0')).join('')+'"';
function plan(project,identity){
 const p=project?.version===2?normalize(project):validate(project);
 if(!p.modules.length||p.modules.some(m=>!supported.includes(m.kind)))throw Error('CLAP export requires supported stages: '+supported.join(', '));
 if(typeof identity!=='string'||!/^com\.[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(identity)||identity.length>120)throw Error('Provide an explicit reverse-DNS plugin identity');
 if(/[\x00-\x1f\x7f]/.test(p.name)||Buffer.byteLength(p.name)>120)throw Error('Invalid plugin display name');
 const used=new Set(),v2=p.version===2,ids=v2?parameterIds(p,'clap'):null;
 if(p.modules.some(m=>isDynamicsKind(m.kind)))used.add(0xfffffffe);
 const params=p.modules.map((m,i)=>{
  const id=createHash('sha256').update(m.id).digest().readUInt32LE(0);
  if(id===0xffffffff||used.has(id))throw Error('Parameter ID collision');used.add(id);
  const spec=v2?registry[m.kind].parameters.value:kinds[m.kind];return {id,defaultValue:v2?m.parameters.value:m.value,name:m.kind==='gain'?'Gain '+(i+1)+' (dB)':spec.label+' '+(i+1),moduleId:m.id,kind:m.kind,min:spec.min,max:spec.max,unit:units[m.kind],...(v2?{key:'value',moduleIndex:i}:{})};
 });
 if(v2)for(let i=0;i<p.modules.length;i++){
  const m=p.modules[i],spec=registry[m.kind].parameters.mix,id=ids.find(x=>x.moduleId===m.id&&x.key==='mix').id;
  if(used.has(id))throw Error('Parameter ID collision');used.add(id);
  params.push({id,defaultValue:m.parameters.mix,name:'Wet mix '+(i+1),moduleId:m.id,kind:m.kind,min:spec.min,max:spec.max,unit:'mix',key:'mix',moduleIndex:i});
 }
 if(v2)for(let i=0;i<p.modules.length;i++){
  const m=p.modules[i];
  for(const [key,spec] of Object.entries(registry[m.kind].parameters)){
   if(key==='value'||key==='mix')continue;
   const id=ids.find(x=>x.moduleId===m.id&&x.key===key).id;
   if(used.has(id))throw Error('Parameter ID collision');used.add(id);
   params.push({id,defaultValue:m.parameters[key],name:spec.label+' '+(i+1),moduleId:m.id,kind:m.kind,min:spec.min,max:spec.max,unit:({gain:'dB',q:'Q',ratio:'ratio',attack:'ms',release:'ms',makeup:'dB',range:'dB',frequency:'Hz',feedback:'ratio',damping:'ratio',graphic_band_125:'dB',graphic_band_250:'dB',graphic_band_500:'dB',graphic_band_1000:'dB',graphic_band_2000:'dB',graphic_band_4000:'dB',graphic_band_8000:'dB'})[key],key,moduleIndex:i});
  }
 }
 if(params.length>MAX_CHAIN_PARAMETERS)throw Error('Chain exceeds '+MAX_CHAIN_PARAMETERS+' DSP parameters.');
 return {identity,project:p,params};
}
function header(p){
 return '#pragma once\n#include <array>\n#include <cstdint>\nnamespace generated {\n'+
 'inline constexpr char identity[]='+cppString(p.identity)+';\n'+
 'inline constexpr char name[]='+cppString(p.project.name)+';\n'+
 'inline constexpr bool schemaV2='+String(p.project.version===2)+';\n'+
 'inline constexpr bool hasDynamics='+String(p.project.modules.some(m=>isDynamicsKind(m.kind)))+';\n'+
 'inline constexpr bool hasFeedback='+String(p.params.some(x=>x.key==='feedback'))+';\n'+
 'inline constexpr bool extendedState='+String(p.params.some(x=>x.key==='gain'||x.key==='q'||x.key==='feedback'||x.key==='damping'||x.key?.startsWith('graphic_band_')))+';\n'+
 'inline constexpr std::size_t moduleCount='+p.project.modules.length+';\n'+
 'struct Parameter { std::uint32_t id; double initial; const char* name; const char* kind; double min; double max; const char* unit; std::size_t module; bool mix; std::uint8_t key; double migrationDefault; bool dynamics; };\n'+
 'inline constexpr std::array<Parameter,'+p.params.length+'> params{{\n'+
 p.params.map((x,i)=>'{'+x.id+'u,'+String(x.defaultValue)+','+cppString(x.name)+','+cppString(x.kind)+','+x.min+','+x.max+','+cppString(x.unit)+','+(x.moduleIndex??i)+','+String(x.key==='mix')+','+({value:0,mix:1,gain:2,q:3,ratio:4,attack:5,release:6,makeup:7,range:8,frequency:9,graphic_band_125:10,graphic_band_250:11,graphic_band_500:12,graphic_band_1000:13,graphic_band_2000:14,graphic_band_4000:15,graphic_band_8000:16,feedback:17,damping:18}[x.key||'value'])+','+String(isDynamicsKind(x.kind)?(x.key==='mix'?0:registry[x.kind].parameters[x.key].default):x.key==='feedback'?.25:x.key==='damping'?.35:(x.key==='gain'||x.key?.startsWith('graphic_band_'))?0:x.key==='q'?registry[x.kind].parameters.q.default:x.key==='mix'?1:x.defaultValue)+','+String(isDynamicsKind(x.kind))+'}').join(',\n')+
 '\n}};\n}\n';
}
async function exportSource(project,identity,out){
 const p=plan(project,identity);
 const folder=path.resolve(out);
 // Refuse existing directories; never overwrite user data or accept arbitrary template paths.
 await fs.mkdir(folder,{recursive:false,mode:0o700});
 try{
  for(const [src,dest] of [['native/export/clap_plugin.cpp','plugin.cpp'],['native/src/dsp.hpp','dsp.hpp'],['native/src/block_chain.hpp','block_chain.hpp'],['native/src/dynamics.hpp','dynamics.hpp'],['native/src/catalog_reverb.hpp','catalog_reverb.hpp'],['native/src/module_registry.hpp','module_registry.hpp'],['native/export/ui_model.hpp','ui_model.hpp'],['native/export/native_ui_x11.hpp','native_ui_x11.hpp'],['native/export/native_ui_win32.hpp','native_ui_win32.hpp'],['native/export/native_ui_cocoa.hpp','native_ui_cocoa.hpp'],['native/export/clap_edit_queue.hpp','clap_edit_queue.hpp'],['native/export/StandaloneCMake.txt','CMakeLists.txt']])
   await fs.copyFile(path.join(ROOT,src),path.join(folder,dest),require('node:fs').constants.COPYFILE_EXCL);
  await fs.writeFile(path.join(folder,'generated_project.hpp'),header(p),{flag:'wx'});
  await fs.writeFile(path.join(folder,'generated_layout.hpp'),layoutHeader(p),{flag:'wx'});
  await fs.writeFile(path.join(folder,'manifest.json'),JSON.stringify({format:'clap',...(w=>w.length?{preflightWarnings:w}:{})(layoutPlan(p).warnings),schema:p.project.version,identity:p.identity,project:p.project,params:p.params,limitations:['built-in stages; delay-time automation uses a 5 ms tap crossfade','filter projects require sample rates above 36 kHz','stereo float32/float64','no custom native GUI','unsigned development build']},null,2),{flag:'wx'});
  await fs.writeFile(path.join(folder,'README.md'),'# Generated CHIPDIP CLAP source\nBuild: cmake -S . -B build && cmake --build build --config Release\nUses C++20 and pinned CLAP headers; no CHIPDIP app, Node, or AI runtime is required by the compiled plugin. Include the CLAP SDK MIT notice when distributing. This is an unsigned development export; native DAW acceptance is pending.\n',{flag:'wx'});
  return p;
 }catch(e){await fs.rm(folder,{recursive:true,force:true});throw e;}
}
module.exports={plan,header,exportSource};
if(require.main===module){
 (async()=>{const [input,identity,out,...extra]=process.argv.slice(2);if(!input||!identity||!out||extra.length)throw Error('Usage: node packages/export-engine/clap.cjs project.json com.vendor.plugin new-directory');
 const fd=await fs.open(input,'r');let raw;
 try{const st=await fd.stat();if(!st.isFile()||st.size>1e6)throw Error('Project too large or not a regular file');const b=Buffer.alloc(st.size);let at=0;while(at<b.length){const r=await fd.read(b,at,b.length-at,at);if(!r.bytesRead)throw Error('Project changed');at+=r.bytesRead;}const x=Buffer.alloc(1);if((await fd.read(x,0,1,at)).bytesRead)throw Error('Project changed');raw=b.toString('utf8');}finally{await fd.close();}
 await exportSource(JSON.parse(raw),identity,out);console.log('CLAP source generated (not compiled): '+identity);
 })().catch(e=>{console.error(e.message);process.exitCode=1;});
}
