'use strict';
// CI-only aggregate project: one verified SDK build, fourteen fixed generated bundles.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {exportVst3}=require('../packages/export-engine/vst3.cjs');
const {kinds}=require('../packages/project-engine/project.cjs');
const g=require('./fixtures/bc09/legacy-project.json'),batch=require('./bc09-batch1-vectors.cjs');
(async()=>{
 const root=path.resolve(process.argv[2]);await fs.mkdir(root,{recursive:false});
 const {layout,...base}=g.v1,projects=[...base.modules.map(m=>({...base,modules:[m]})),base];
 const cases=[...projects.map((p,i)=>({p,id:'case'+i})),{p:projects[0],id:'defectlarge',factor:.5},{p:projects[0],id:'defectsubtle',factor:Math.pow(10,.2/20)}];
 cases.push(...batch.entries(),...require('./bc09-latency-fixtures.cjs'),...require('./bc09-v4-fixtures.cjs').entries);
 for(const x of cases){
  const source=path.join(root,x.id);const exported=await exportVst3(x.p,'com.chipdip.golden.'+x.id,source);
  if(x.versions)await require('./bc09-v4-fixtures.cjs').writeFixtures(source,x,exported.params,'vst3');
  if(x.batch){if(x.defect)await batch.mutate(source,x.batch);await batch.writeVectors(path.join(source,'vectors.txt'),x.batch,exported.params);}
  if(x.factor!==undefined){const file=path.join(source,'dsp.hpp'),c=await fs.readFile(file,'utf8'),needle='case Kind::gain:return x*coefficient;';assert(c.includes(needle));await fs.writeFile(file,c.replace(needle,'case Kind::gain:return x*coefficient*'+x.factor+';'));}
 }
 const first=path.join(root,'case0');
 await fs.copyFile(path.join(__dirname,'../native/tests/vst3_golden.cpp'),path.join(first,'vst3_golden.cpp'));
 // Keep the original oracle immutable. Extend only its preparation rate guard in a test-only copy.
 const oracle=await fs.readFile(path.join(__dirname,'fixtures/bc09/legacy/dsp.hpp'),'utf8');
 const guard='sr<8000||sr>192000';assert(oracle.includes(guard));
 await fs.writeFile(path.join(first,'legacy_dsp.hpp'),oracle.replace(guard,'sr<=0||(name!="gain"&&sr<8000)'));
 await fs.copyFile(path.join(__dirname,'../native/tests/expect_vst3_defect.cmake'),path.join(first,'expect_vst3_defect.cmake'));
 await fs.copyFile(path.join(__dirname,'../native/tests/native_state_roundtrip.cmake'),path.join(first,'native_state_roundtrip.cmake'));
 let cm=[
 'if(APPLE)','  set(golden_module "\${SDK_ROOT}/public.sdk/source/vst/hosting/module_mac.mm")',
 'elseif(WIN32)','  set(golden_module "\${SDK_ROOT}/public.sdk/source/vst/hosting/module_win32.cpp")',
 'else()','  set(golden_module "\${SDK_ROOT}/public.sdk/source/vst/hosting/module_linux.cpp")','endif()',
 'add_executable(chipdip-vst3-golden-host vst3_golden.cpp "\${golden_module}" "\${SDK_ROOT}/public.sdk/source/common/memorystream.cpp")',
 'target_include_directories(chipdip-vst3-golden-host PRIVATE "\${SDK_ROOT}")',
 'target_link_libraries(chipdip-vst3-golden-host PRIVATE sdk_hosting \${CMAKE_DL_LIBS})',
 'if(APPLE)','  set_source_files_properties("\${golden_module}" PROPERTIES COMPILE_FLAGS "-fobjc-arc")',
 '  find_library(COCOA_FRAMEWORK Cocoa REQUIRED)','  target_link_libraries(chipdip-vst3-golden-host PRIVATE "\${COCOA_FRAMEWORK}")',
 'elseif(WIN32)','  target_compile_definitions(chipdip-vst3-golden-host PRIVATE NOMINMAX)','  target_link_libraries(chipdip-vst3-golden-host PRIVATE shell32 ole32)','endif()',
 'add_custom_target(chipdip-vst3-golden-all)','add_dependencies(chipdip-vst3-golden-all chipdip-vst3-golden-host)'
 ].join('\n')+'\n';
 for(const {p,id,factor,batch:kind,defect,probe,versions} of cases){
  const target=id==='case0'?'chipdip-generated-vst3':'chipdip-vst3-'+id;
  if(id!=='case0'){
   cm+='smtg_add_vst3plugin('+target+' "../'+id+'/plugin.cpp")\ntarget_link_libraries('+target+' PRIVATE sdk)\ntarget_include_directories('+target+' PRIVATE "\${SDK_ROOT}")\ntarget_compile_features('+target+' PRIVATE cxx_std_20)\n';
   cm+='if(WIN32)\ntarget_compile_definitions('+target+' PRIVATE NOMINMAX)\nendif()\nif(APPLE)\nsmtg_target_set_bundle('+target+' BUNDLE_IDENTIFIER "com.chipdip.golden.'+id+'" COMPANY_NAME "CHIPDIP")\nendif()\n';
  }
  cm+='add_dependencies(chipdip-vst3-golden-all '+target+')\nget_target_property(golden_package '+target+' SMTG_PLUGIN_PACKAGE_PATH)\nif(NOT golden_package)\nmessage(FATAL_ERROR "Missing golden bundle")\nendif()\n';
  if(versions){cm+='add_test(NAME bc09_vst3_'+id+' COMMAND "${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-vst3-golden-host>" "-DPLUGIN=${golden_package}" "-DPREFIX=vst" "-DROOT=${CMAKE_CURRENT_SOURCE_DIR}/../'+id+'" "-DVERSIONS='+versions.join(';')+'" -P "${CMAKE_CURRENT_SOURCE_DIR}/native_v4_roundtrip.cmake")\n';continue;}
  if(probe){cm+='add_test(NAME bc09_vst3_'+id+' COMMAND chipdip-vst3-golden-host "${golden_package}" --'+probe+')\n';continue;}
  if(kind){cm+='add_test(NAME bc09_vst3_'+id+' COMMAND "${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-vst3-golden-host>" "-DPLUGIN=${golden_package}" "-DPREFIX=vst" "-DVECTORS=${CMAKE_CURRENT_SOURCE_DIR}/../'+id+'/vectors.txt" "-DDEFECT='+Number(defect)+'" -P "${CMAKE_CURRENT_SOURCE_DIR}/expect_batch1_export.cmake")\n';continue;}
  const args=p.modules.flatMap(m=>[m.kind,m.value,kinds[m.kind].min,kinds[m.kind].max]).join(' ');
  if(factor===undefined)cm+='add_test(NAME bc09_vst3_golden_'+id+' COMMAND chipdip-vst3-golden-host "\${golden_package}" '+args+')\n';
  else cm+='add_test(NAME bc09_vst3_'+id+' COMMAND "\${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-vst3-golden-host>" "-DPLUGIN=\${golden_package}" "-DARGS='+args+'" -P "\${CMAKE_CURRENT_SOURCE_DIR}/expect_vst3_defect.cmake")\n';
 }
 const {normalize}=require('../packages/project-engine/module-registry.cjs'),mix=require('./fixtures/bc09/mix-ids.json')[0];
 const p2=normalize(projects[0]);p2.modules[0].parameters.mix=.25;
 await exportVst3(p2,'com.chipdip.golden.case0',path.join(root,'statev2'));
 cm+='smtg_add_vst3plugin(chipdip-vst3-statev2 "../statev2/plugin.cpp")\ntarget_link_libraries(chipdip-vst3-statev2 PRIVATE sdk)\ntarget_include_directories(chipdip-vst3-statev2 PRIVATE "\${SDK_ROOT}")\ntarget_compile_features(chipdip-vst3-statev2 PRIVATE cxx_std_20)\nif(WIN32)\ntarget_compile_definitions(chipdip-vst3-statev2 PRIVATE NOMINMAX)\nendif()\nif(APPLE)\nsmtg_target_set_bundle(chipdip-vst3-statev2 BUNDLE_IDENTIFIER "com.chipdip.golden.case0" COMPANY_NAME "CHIPDIP")\nendif()\nadd_dependencies(chipdip-vst3-golden-all chipdip-vst3-statev2)\nget_target_property(old_state_bundle chipdip-generated-vst3 SMTG_PLUGIN_PACKAGE_PATH)\nget_target_property(new_state_bundle chipdip-vst3-statev2 SMTG_PLUGIN_PACKAGE_PATH)\n';
 cm+='add_test(NAME bc09_vst3_state_roundtrip COMMAND "\${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-vst3-golden-host>" "-DOLD=\${old_state_bundle}" "-DNEW=\${new_state_bundle}" "-DROOT=\${CMAKE_CURRENT_BINARY_DIR}/bc09-vst-state" "-DPREFIX=vst" "-DVALUE_ID='+g.ids[0].vst3+'" "-DMIX_ID='+mix.vst3+'" -P "\${CMAKE_CURRENT_SOURCE_DIR}/native_state_roundtrip.cmake")\n';
 const eq={version:2,name:'EQ state',toneHz:440,inputDb:-18,modules:[{id:'eq-parametric_bell',kind:'parametric_bell',parameters:{value:1000,mix:.65,gain:-3,q:1.5}}]};
 const eqIdentity='com.chipdip.eq.state',eqPlan=await exportVst3(eq,eqIdentity,path.join(root,'eqstate')),eqIds=eqPlan.params.map(x=>x.id).join(';');
 for(const file of ['eq_golden.hpp','native_eq_roundtrip.cmake','batch1_vectors.hpp','expect_batch1_export.cmake','v4_golden.hpp','native_v4_roundtrip.cmake'])await fs.copyFile(path.join(__dirname,'../native/tests',file),path.join(first,file));
 cm+='smtg_add_vst3plugin(chipdip-vst3-eqstate "../eqstate/plugin.cpp")\ntarget_link_libraries(chipdip-vst3-eqstate PRIVATE sdk)\ntarget_include_directories(chipdip-vst3-eqstate PRIVATE "${SDK_ROOT}")\ntarget_compile_features(chipdip-vst3-eqstate PRIVATE cxx_std_20)\nif(WIN32)\ntarget_compile_definitions(chipdip-vst3-eqstate PRIVATE NOMINMAX)\nendif()\nif(APPLE)\nsmtg_target_set_bundle(chipdip-vst3-eqstate BUNDLE_IDENTIFIER "com.chipdip.eq.state" COMPANY_NAME "CHIPDIP")\nendif()\nadd_dependencies(chipdip-vst3-golden-all chipdip-vst3-eqstate)\nget_target_property(eq_bundle chipdip-vst3-eqstate SMTG_PLUGIN_PACKAGE_PATH)\n';
 cm+='add_test(NAME bc09_vst3_eq_state COMMAND "${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-vst3-golden-host>" "-DPLUGIN=${eq_bundle}" "-DROOT=${CMAKE_CURRENT_BINARY_DIR}/bc09-vst-eq" "-DPREFIX=vst" "-DIDS='+eqIds+'" -P "${CMAKE_CURRENT_SOURCE_DIR}/native_eq_roundtrip.cmake")\n';
 await fs.appendFile(path.join(first,'CMakeLists.txt'),'\n'+cm.replaceAll('\\\${','\${'));
})().catch(e=>{console.error(e);process.exitCode=1;});
