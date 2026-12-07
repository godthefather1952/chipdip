'use strict';
// CI-only aggregate project: one verified SDK build, fourteen fixed generated bundles.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {exportVst3}=require('../packages/export-engine/vst3.cjs');
const {kinds}=require('../packages/project-engine/project.cjs');
const g=require('./fixtures/bc09/legacy-project.json');
(async()=>{
 const root=path.resolve(process.argv[2]);await fs.mkdir(root,{recursive:false});
 const {layout,...base}=g.v1,projects=[...base.modules.map(m=>({...base,modules:[m]})),base];
 const cases=[...projects.map((p,i)=>({p,id:'case'+i})),{p:projects[0],id:'defectlarge',factor:.5},{p:projects[0],id:'defectsubtle',factor:Math.pow(10,.2/20)}];
 for(const x of cases){
  const source=path.join(root,x.id);await exportVst3(x.p,'com.chipdip.golden.'+x.id,source);
  if(x.factor!==undefined){const file=path.join(source,'dsp.hpp'),c=await fs.readFile(file,'utf8'),needle='case Kind::gain:return x*coefficient;';assert(c.includes(needle));await fs.writeFile(file,c.replace(needle,'case Kind::gain:return x*coefficient*'+x.factor+';'));}
 }
 const first=path.join(root,'case0');
 await fs.copyFile(path.join(__dirname,'../native/tests/vst3_golden.cpp'),path.join(first,'vst3_golden.cpp'));
 // Keep the original oracle immutable. Extend only its preparation rate guard in a test-only copy.
 const oracle=await fs.readFile(path.join(__dirname,'fixtures/bc09/legacy/dsp.hpp'),'utf8');
 const guard='sr<8000||sr>192000';assert(oracle.includes(guard));
 await fs.writeFile(path.join(first,'legacy_dsp.hpp'),oracle.replace(guard,'sr<=0||(name!="gain"&&sr<8000)'));
 await fs.copyFile(path.join(__dirname,'../native/tests/expect_vst3_defect.cmake'),path.join(first,'expect_vst3_defect.cmake'));
 let cm=[
 'if(APPLE)','  set(golden_module "\${SDK_ROOT}/public.sdk/source/vst/hosting/module_mac.mm")',
 'elseif(WIN32)','  set(golden_module "\${SDK_ROOT}/public.sdk/source/vst/hosting/module_win32.cpp")',
 'else()','  set(golden_module "\${SDK_ROOT}/public.sdk/source/vst/hosting/module_linux.cpp")','endif()',
 'add_executable(chipdip-vst3-golden-host vst3_golden.cpp "\${golden_module}")',
 'target_include_directories(chipdip-vst3-golden-host PRIVATE "\${SDK_ROOT}")',
 'target_link_libraries(chipdip-vst3-golden-host PRIVATE sdk_hosting \${CMAKE_DL_LIBS})',
 'if(APPLE)','  set_source_files_properties("\${golden_module}" PROPERTIES COMPILE_FLAGS "-fobjc-arc")',
 '  find_library(COCOA_FRAMEWORK Cocoa REQUIRED)','  target_link_libraries(chipdip-vst3-golden-host PRIVATE "\${COCOA_FRAMEWORK}")',
 'elseif(WIN32)','  target_compile_definitions(chipdip-vst3-golden-host PRIVATE NOMINMAX)','  target_link_libraries(chipdip-vst3-golden-host PRIVATE shell32 ole32)','endif()',
 'add_custom_target(chipdip-vst3-golden-all)','add_dependencies(chipdip-vst3-golden-all chipdip-vst3-golden-host)'
 ].join('\n')+'\n';
 for(const {p,id,factor} of cases){
  const target=id==='case0'?'chipdip-generated-vst3':'chipdip-vst3-'+id;
  if(id!=='case0'){
   cm+='smtg_add_vst3plugin('+target+' "../'+id+'/plugin.cpp")\ntarget_link_libraries('+target+' PRIVATE sdk)\ntarget_include_directories('+target+' PRIVATE "\${SDK_ROOT}")\ntarget_compile_features('+target+' PRIVATE cxx_std_20)\n';
   cm+='if(WIN32)\ntarget_compile_definitions('+target+' PRIVATE NOMINMAX)\nendif()\nif(APPLE)\nsmtg_target_set_bundle('+target+' BUNDLE_IDENTIFIER "com.chipdip.golden.'+id+'" COMPANY_NAME "CHIPDIP")\nendif()\n';
  }
  cm+='add_dependencies(chipdip-vst3-golden-all '+target+')\nget_target_property(golden_package '+target+' SMTG_PLUGIN_PACKAGE_PATH)\nif(NOT golden_package)\nmessage(FATAL_ERROR "Missing golden bundle")\nendif()\n';
  const args=p.modules.flatMap(m=>[m.kind,m.value,kinds[m.kind].min,kinds[m.kind].max]).join(' ');
  if(factor===undefined)cm+='add_test(NAME bc09_vst3_golden_'+id+' COMMAND chipdip-vst3-golden-host "\${golden_package}" '+args+')\n';
  else cm+='add_test(NAME bc09_vst3_'+id+' COMMAND "\${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-vst3-golden-host>" "-DPLUGIN=\${golden_package}" "-DARGS='+args+'" -P "\${CMAKE_CURRENT_SOURCE_DIR}/expect_vst3_defect.cmake")\n';
 }
 await fs.appendFile(path.join(first,'CMakeLists.txt'),'\n'+cm.replaceAll('\\\${','\${'));
})().catch(e=>{console.error(e);process.exitCode=1;});
