'use strict';
// Test-only aggregate: same trusted exporter, one verified SDK build per architecture.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {exportAuv2}=require('../packages/export-engine/auv2.cjs'),{kinds}=require('../packages/project-engine/project.cjs');
const g=require('./fixtures/bc09/legacy-project.json'),batch=require('./bc09-batch1-vectors.cjs');
(async()=>{
 const root=path.resolve(process.argv[2]);await fs.mkdir(root);
 const {layout,...base}=g.v1,projects=[...base.modules.map(m=>({...base,modules:[m]})),base];
 const cases=[...projects.map((p,i)=>({p,id:'case'+i,subtype:'G'+String(i).padStart(3,'0')})),{p:projects[0],id:'defectsubtle',subtype:'G012',factor:Math.pow(10,.2/20)}];
 const {normalize}=require('../packages/project-engine/module-registry.cjs'),mix=require('./fixtures/bc09/mix-ids.json')[0];
 const p2=normalize(projects[0]);p2.modules[0].parameters.mix=.25;cases.push({p:p2,id:'statev2',subtype:'G000'});
 const eqProject={version:2,name:'EQ state',toneHz:440,inputDb:-18,modules:[{id:'eq-parametric_bell',kind:'parametric_bell',parameters:{value:1000,mix:.65,gain:-3,q:1.5}}]};
 cases.push({p:eqProject,id:'eqold',subtype:'E001'},{p:eqProject,id:'eqnew',subtype:'E001'});
 cases.push(...batch.entries(),...require('./bc09-latency-fixtures.cjs'),...require('./bc09-v4-fixtures.cjs').entries);
 const eq={},batchManifest=[],probes=[];let eqIds;
 for(const x of cases){
  const source=path.join(root,x.id);const exported=await exportAuv2(x.p,'com.chipdip.au.golden.'+(x.id==='statev2'?'case0':x.id.startsWith('eq')?'eqstate':x.id),'ChDp',x.subtype,source);
  if(x.versions)await require('./bc09-v4-fixtures.cjs').writeFixtures(source,x,exported.params,'auv2');
  if(x.batch){if(x.defect)await batch.mutate(source,x.batch);await batch.writeVectors(path.join(source,'vectors.txt'),x.batch,exported.params);}
  if(x.id.startsWith('eq')){
   eqIds=exported.params.map(x=>x.id);
   if(x.id==='eqold'){
    // Test-only previous schema: genuine V2 state with only the frozen value and mix IDs.
    const old={...exported,params:exported.params.filter(p=>p.key==='value'||p.key==='mix')};
    const {vstHeader}=require('../packages/export-engine/vst3.cjs'),{layoutHeader}=require('../packages/export-engine/layout.cjs'),{editorXml}=require('../packages/export-engine/vstgui.cjs');
    await fs.writeFile(path.join(source,'generated_project.hpp'),vstHeader(old));
    await fs.writeFile(path.join(source,'generated_layout.hpp'),layoutHeader(old));
    await fs.writeFile(path.join(source,'editor.uidesc'),editorXml(old));
   }
  }
  if(x.factor!==undefined){const f=path.join(source,'dsp.hpp'),c=await fs.readFile(f,'utf8'),needle='case Kind::gain:return x*coefficient;';assert(c.includes(needle));await fs.writeFile(f,c.replace(needle,'case Kind::gain:return x*coefficient*'+x.factor+';'));}
 }
 const first=path.join(root,'case0');
 await fs.copyFile(path.join(__dirname,'../native/tests/auv2_golden.cpp'),path.join(first,'auv2_golden.cpp'));
 for(const file of ['eq_golden.hpp','batch1_vectors.hpp','v4_golden.hpp'])await fs.copyFile(path.join(__dirname,'../native/tests',file),path.join(first,file));
 await fs.copyFile(path.join(__dirname,'fixtures/bc09/legacy/dsp.hpp'),path.join(first,'legacy_dsp.hpp'));
 let cm='add_executable(chipdip-au-golden-host auv2_golden.cpp)\ntarget_link_libraries(chipdip-au-golden-host PRIVATE "-framework CoreFoundation" "-framework AudioToolbox")\nadd_custom_target(chipdip-au-golden-all)\nadd_dependencies(chipdip-au-golden-all chipdip-au-golden-host)\n';
 let manifest=[],stateBundle;
 for(const {p,id,subtype,factor,batch:kind,defect,probe,versions} of cases){
  const vt=id==='case0'?'chipdip-generated-vst3':'chipdip-au-vst-'+id,au=id==='case0'?'chipdip-generated-auv2':'chipdip-au-'+id;
  if(id!=='case0'){
   // Reuse the exact trusted AU wrapper and SDK targets prepared by case0.
   cm+='set(CHIPDIP_REAL_XCODE_VERSION "\${XCODE_VERSION}")\nset(XCODE_VERSION 14)\nsmtg_add_vst3plugin('+vt+' "../'+id+'/plugin.cpp")\nset(XCODE_VERSION "\${CHIPDIP_REAL_XCODE_VERSION}")\n';
   cm+='target_link_libraries('+vt+' PRIVATE sdk)\ntarget_include_directories('+vt+' PRIVATE "\${SDK_ROOT}")\ntarget_compile_features('+vt+' PRIVATE cxx_std_20)\nsmtg_target_set_bundle('+vt+' BUNDLE_IDENTIFIER "com.chipdip.au.golden.'+id+'" COMPANY_NAME "CHIPDIP")\n';
   cm+='get_target_property(golden_vst '+vt+' SMTG_PLUGIN_PACKAGE_PATH)\nif(NOT golden_vst)\nmessage(FATAL_ERROR "Missing VST3 bundle")\nendif()\n';
   cm+='add_library('+au+' MODULE "\${chipdip_au_wrapper_source}" "\${au_wrapper}/aucocoaview.mm" "\${au_wrapper}/NSDataIBStream.mm")\n';
   cm+='set_target_properties('+au+' PROPERTIES BUNDLE TRUE BUNDLE_EXTENSION component PREFIX "" OUTPUT_NAME "chipdip-generated-auv2" LIBRARY_OUTPUT_DIRECTORY "\${CMAKE_CURRENT_BINARY_DIR}/'+id+'" OBJCXX_STANDARD 23 OBJCXX_STANDARD_REQUIRED ON MACOSX_BUNDLE_INFO_PLIST "\${CMAKE_CURRENT_SOURCE_DIR}/../'+id+'/Info.plist")\n';
   cm+='target_compile_features('+au+' PRIVATE cxx_std_23)\ntarget_compile_definitions('+au+' PRIVATE SMTG_AUWRAPPER_USES_AUSDK CA_USE_AUDIO_PLUGIN_ONLY=0 SMTG_AUCocoaUIBase_CLASS_NAME=CHIPDIP_AUCocoaUIBase)\ntarget_include_directories('+au+' PRIVATE "\${CHIPDIP_VST3_SDK}" "\${au_wrapper}")\n';
   cm+='target_link_libraries('+au+' PRIVATE chipdip-au-sdk sdk_hosting "-framework AudioUnit" "-framework AudioToolbox" "-framework CoreMIDI" "-framework CoreFoundation" "-framework Carbon" "-framework Cocoa" "-framework CoreAudio")\nadd_dependencies('+au+' '+vt+')\n';
   cm+='add_custom_command(TARGET '+au+' POST_BUILD COMMAND "\${CMAKE_COMMAND}" -E make_directory "$<TARGET_BUNDLE_DIR:'+au+'>/Contents/Resources" COMMAND "\${CMAKE_COMMAND}" -E copy_directory "\${golden_vst}" "$<TARGET_BUNDLE_DIR:'+au+'>/Contents/Resources/plugin.vst3" COMMAND "\${CMAKE_COMMAND}" -E copy_if_different "\${CHIPDIP_AUDIOUNIT_SDK}/LICENSE.txt" "$<TARGET_BUNDLE_DIR:'+au+'>/Contents/Resources/AudioUnitSDK-LICENSE.txt")\n';
  }
  cm+='add_dependencies(chipdip-au-golden-all '+au+')\n';
  if(id==='statev2'){stateBundle='$<TARGET_BUNDLE_DIR:'+au+'>';continue;}
  if(probe){probes.push({id,subtype,probe,versions,fixtureRoot:versions?path.join(root,id):undefined,bundle:'$<TARGET_BUNDLE_DIR:'+au+'>'});continue;}
  if(kind){batchManifest.push({id,kind,subtype,defect,bundle:'$<TARGET_BUNDLE_DIR:'+au+'>',vectors:path.join(root,id,'vectors.txt')});continue;}
  if(id.startsWith('eq')){eq[id]='$<TARGET_BUNDLE_DIR:'+au+'>';continue;}
  manifest.push({id,subtype,defect:factor!==undefined,bundle:'$<TARGET_BUNDLE_DIR:'+au+'>',args:p.modules.flatMap(m=>[m.kind,m.value,kinds[m.kind].min,kinds[m.kind].max].map(String))});
 }
 // file(GENERATE) expands exact target paths for the selected build configuration.
 const data=JSON.stringify({host:'$<TARGET_FILE:chipdip-au-golden-host>',cases:manifest,state:{bundle:stateBundle,valueId:g.ids[0].auv2,mixId:mix.auv2},eq:{...eq,ids:eqIds,subtype:'E001'},batch:batchManifest,probes});
 cm+='file(GENERATE OUTPUT "\${CMAKE_CURRENT_BINARY_DIR}/golden-$<CONFIG>.json" CONTENT [==['+data+']==])\n';
 await fs.appendFile(path.join(first,'CMakeLists.txt'),'\n'+cm.replaceAll('\\\${','\${'));
})().catch(e=>{console.error(e);process.exitCode=1;});
