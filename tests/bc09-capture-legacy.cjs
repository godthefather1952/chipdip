'use strict';
// Only the host target is appended to the historical generated build. Plugin source,
// generated headers and SDK templates come from the immutable historical checkout.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const pins={1:'b32a9c547b0754fcccc18022aba348689c46cf1e',2:'5a10106551acef50637d71a6857df994c005f6db',3:'32aac3a3fcec8161596ac13b2b22d5ac4f315f76'};
const {entries,fixture}=require('./bc09-v4-fixtures.cjs'),{plan}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs');
const root=path.resolve(__dirname,'..');
function run(exe,args,opts={}){const r=spawnSync(exe,args,{encoding:'utf8',timeout:1800000,maxBuffer:64*1024*1024,...opts});if(r.stdout)process.stdout.write(r.stdout);if(r.stderr)process.stderr.write(r.stderr);assert(!r.error,r.error?.message);assert.equal(r.status,0,exe+' failed');return r.stdout.trim();}
const sha=b=>createHash('sha256').update(b).digest('hex');
(async()=>{
 const [ver,checkout,out,sdk,auSdk]=process.argv.slice(2),version=Number(ver);assert(pins[version]&&checkout&&out&&sdk&&auSdk);assert.equal(process.platform,'darwin');
 assert.equal(run('git',['-C',checkout,'rev-parse','HEAD']),pins[version]);assert.equal(run('git',['-C',checkout,'status','--porcelain']), '');
 const e=entries.find(x=>x.versions.includes(version)),identity='com.chipdip.golden.'+e.id,auIdentity='com.chipdip.au.golden.'+e.id;
 const oldModules=e.p.modules.filter(m=>m.kind==='gain'||m.kind==='parametric_bell').map(m=>{const q=fixture(e,plan(e.p,identity).params,'clap',version).controls.filter(q=>q.moduleId===m.id),parameters=Object.fromEntries(q.map(q=>[q.key,q.expected]));return version===1?{id:m.id,kind:m.kind,value:parameters.value}:{id:m.id,kind:m.kind,parameters};});
 const project={...e.p,version:version===1?1:2,modules:oldModules};
 await fs.mkdir(out,{recursive:true});const src=path.join(out,'clap-source'),au=path.join(out,'au-source');
 const oldRequire=p=>require(path.join(checkout,'packages/export-engine',p+'.cjs'));
 await oldRequire('clap').exportSource(project,identity,src);
 await oldRequire('auv2').exportAuv2(project,auIdentity,'ChDp',e.subtype,au);
 const cpp=n=>path.join(root,'native/tests',n);
 await fs.copyFile(cpp('capture_clap_state.cpp'),path.join(src,'capture.cpp'));
 await fs.appendFile(path.join(src,'CMakeLists.txt'), '\nadd_executable(chipdip-capture capture.cpp)\ntarget_include_directories(chipdip-capture PRIVATE "${CHIPDIP_CLAP_INCLUDE_DIR}")\ntarget_link_libraries(chipdip-capture PRIVATE ${CMAKE_DL_LIBS})\nfile(GENERATE OUTPUT "${CMAKE_CURRENT_BINARY_DIR}/capture-$<CONFIG>.txt" CONTENT "$<TARGET_FILE:chipdip-capture>\\n$<TARGET_FILE:${CHIPDIP_EXPORT_TARGET}>\\n")\n');
 for(const n of ['capture_vst3_state.cpp','capture_au_state.cpp'])await fs.copyFile(cpp(n),path.join(au,n));
 await fs.appendFile(path.join(au,'CMakeLists.txt'),'\nadd_executable(chipdip-capture-vst capture_vst3_state.cpp "${SDK_ROOT}/public.sdk/source/vst/hosting/module_mac.mm" "${SDK_ROOT}/public.sdk/source/common/memorystream.cpp")\nset_source_files_properties("${SDK_ROOT}/public.sdk/source/vst/hosting/module_mac.mm" PROPERTIES COMPILE_FLAGS "-fobjc-arc")\ntarget_include_directories(chipdip-capture-vst PRIVATE "${SDK_ROOT}")\ntarget_link_libraries(chipdip-capture-vst PRIVATE sdk_hosting "-framework Cocoa")\nadd_executable(chipdip-capture-au capture_au_state.cpp)\ntarget_link_libraries(chipdip-capture-au PRIVATE "-framework AudioToolbox" "-framework CoreFoundation")\nfile(GENERATE OUTPUT "${CMAKE_CURRENT_BINARY_DIR}/capture-$<CONFIG>.txt" CONTENT "$<TARGET_FILE:chipdip-capture-vst>\\n${package}\\n$<TARGET_FILE:chipdip-capture-au>\\n$<TARGET_BUNDLE_DIR:chipdip-generated-auv2>\\n")\n');
 const cb=path.join(out,'clap-build'),ab=path.join(out,'au-build');
 run('cmake',['-S',src,'-B',cb,'-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',cb,'--config','Release','--target','chipdip-generated-clap','chipdip-capture','--parallel','2']);
 run('cmake',['-S',au,'-B',ab,'-DCMAKE_BUILD_TYPE=Release','-DCHIPDIP_VST3_REVISION=9fad9770f2ae8542ab1a548a68c1ad1ac690abe0','-DCHIPDIP_VST3_SDK='+sdk,'-DCHIPDIP_AUDIOUNIT_REVISION=bd98b31feff57a15989fcfab4cd86dc63382b1ac','-DCHIPDIP_AUDIOUNIT_SDK='+auSdk]);
 run('cmake',['--build',ab,'--config','Release','--target','chipdip-generated-auv2','chipdip-capture-vst','chipdip-capture-au','--parallel','2']);
 const [ch,cp]=(await fs.readFile(path.join(cb,'capture-Release.txt'),'utf8')).trim().split('\n'),[vh,vp,ah,ap]=(await fs.readFile(path.join(ab,'capture-Release.txt'),'utf8')).trim().split('\n');
 const result=path.join(out,'captured');await fs.mkdir(result);const rows=[];
 for(const [format,host,args,ext] of [['clap',ch,[cp,identity],'state'],['vst3',vh,[vp],'state'],['auv2',ah,[ap,e.subtype],'plist']]){
  const file='v'+version+'-'+format+'.'+ext,dst=path.join(result,file);run(host,[...args,dst]);const bytes=await fs.readFile(dst);
  const expected=fixture(e,format==='clap'?plan(e.p,identity).params:vstPlan(e.p,format==='auv2'?auIdentity:identity).params,format,version).bytes;
  let raw=bytes;if(format==='auv2'){const p=spawnSync('python3',['-c','import plistlib,sys; sys.stdout.buffer.write(plistlib.load(open(sys.argv[1],"rb"))["Processor State"])',dst]);assert.equal(p.status,0);raw=p.stdout;}
  assert(raw.equals(expected),'captured native state differs from independently expected bytes: '+format);
  const row={version,format,file,sourceCommit:pins[version],identity:format==='clap'?identity:auIdentity,subtype:format==='auv2'?e.subtype:null,sha256:sha(bytes),bytes:bytes.length,processorSha256:sha(raw),hostApi:format==='auv2'?'AudioUnitGetProperty ClassInfo':format==='clap'?'clap_plugin_state.save':'IComponent.getState'};
  rows.push(row);console.log('CHIPDIP_CAPTURE '+JSON.stringify({...row,base64:bytes.toString('base64')}));
 }
 await fs.writeFile(path.join(result,'manifest.json'),JSON.stringify(rows,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
