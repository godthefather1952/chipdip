'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {exportSource}=require('../packages/export-engine/clap.cjs');
const g=require('./fixtures/bc09/legacy-project.json'),batch=require('./bc09-batch1-vectors.cjs');
(async()=>{
 const root=path.resolve(process.argv[2]);await fs.rm(root,{recursive:true,force:true});await fs.mkdir(root,{recursive:true});
 const {layout,...base}=g.v1,projects=[...base.modules.map(m=>({...base,modules:[m]})),base];
 const entries=[...projects.map((p,i)=>({p,id:'case'+i})),{p:projects[0],id:'defectlarge',factor:.5},{p:projects[0],id:'defectsubtle',factor:Math.pow(10,.2/20)}];
 entries.push(...batch.entries(),...require('./bc09-latency-fixtures.cjs'),...require('./bc09-v4-fixtures.cjs').entries);
 let cm='';
 for(const {p,id,factor,batch:kind,defect,probe,versions} of entries){
  const source=path.join(root,id),identity='com.chipdip.golden.'+id,target='chipdip-golden-'+id;
  const exported=await exportSource(p,identity,source);
  if(versions)await require('./bc09-v4-fixtures.cjs').writeFixtures(source,{id,versions},exported.params,'clap');
  if(kind){if(defect)await batch.mutate(source,kind);await batch.writeVectors(path.join(source,'vectors.txt'),kind,exported.params);}
  if(factor!==undefined){const file=path.join(source,'dsp.hpp'),c=await fs.readFile(file,'utf8'),needle='case Kind::gain:return x*coefficient;';assert(c.includes(needle));await fs.writeFile(file,c.replace(needle,'case Kind::gain:return x*coefficient*'+factor+';'));}
  const args=p.modules.flatMap(m=>[m.kind,String(m.value)]).join(' ');
  cm+='set(CHIPDIP_EXPORT_TARGET '+target+')\nadd_subdirectory("\${CMAKE_CURRENT_LIST_DIR}/'+id+'" "\${CMAKE_CURRENT_BINARY_DIR}/bc09-'+id+'")\nunset(CHIPDIP_EXPORT_TARGET)\nadd_dependencies(chipdip-clap-golden-host '+target+')\n';
  if(versions)cm+='add_test(NAME bc09_clap_'+id+' COMMAND "${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-clap-golden-host>" "-DPLUGIN=$<TARGET_FILE:'+target+'>" "-DIDENTITY='+identity+'" "-DPREFIX=clap" "-DROOT='+source.replaceAll('\\','/')+'" "-DVERSIONS='+versions.join(';')+'" -P "${CMAKE_CURRENT_SOURCE_DIR}/tests/native_v4_roundtrip.cmake")\n';
  else if(probe)cm+='add_test(NAME bc09_clap_'+id+' COMMAND chipdip-clap-golden-host "$<TARGET_FILE:'+target+'>" '+identity+' --'+probe+')\n';
  else if(kind)cm+='add_test(NAME bc09_clap_'+id+' COMMAND "${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-clap-golden-host>" "-DPLUGIN=$<TARGET_FILE:'+target+'>" "-DIDENTITY='+identity+'" "-DPREFIX=clap" "-DVECTORS='+source.replaceAll('\\','/')+'/vectors.txt" "-DDEFECT='+Number(defect)+'" -P "${CMAKE_CURRENT_SOURCE_DIR}/tests/expect_batch1_export.cmake")\n';
  else if(factor===undefined)cm+='add_test(NAME bc09_clap_golden_'+id+' COMMAND chipdip-clap-golden-host "$<TARGET_FILE:'+target+'>" '+identity+' '+args+')\n';
  else cm+='add_test(NAME bc09_clap_'+id+' COMMAND "\${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-clap-golden-host>" "-DPLUGIN=$<TARGET_FILE:'+target+'>" "-DIDENTITY='+identity+'" "-DKIND='+p.modules[0].kind+'" "-DVALUE='+p.modules[0].value+'" -P "\${CMAKE_CURRENT_SOURCE_DIR}/tests/expect_clap_defect.cmake")\n';
 }
 const {normalize}=require('../packages/project-engine/module-registry.cjs');
 const mix=require('./fixtures/bc09/mix-ids.json')[0];
 const p2=normalize(projects[0]);p2.modules[0].parameters.mix=.25;
 await exportSource(p2,'com.chipdip.golden.case0',path.join(root,'statev2'));
 cm+='set(CHIPDIP_EXPORT_TARGET chipdip-golden-statev2)\nadd_subdirectory("\${CMAKE_CURRENT_LIST_DIR}/statev2" "\${CMAKE_CURRENT_BINARY_DIR}/bc09-statev2")\nunset(CHIPDIP_EXPORT_TARGET)\nadd_dependencies(chipdip-clap-golden-host chipdip-golden-statev2)\n';
 cm+='add_test(NAME bc09_clap_state_roundtrip COMMAND "\${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-clap-golden-host>" "-DOLD=$<TARGET_FILE:chipdip-golden-case0>" "-DNEW=$<TARGET_FILE:chipdip-golden-statev2>" "-DROOT=\${CMAKE_CURRENT_BINARY_DIR}/bc09-clap-state" "-DPREFIX=clap" "-DVALUE_ID='+g.ids[0].clap+'" "-DMIX_ID='+mix.clap+'" -P "\${CMAKE_CURRENT_SOURCE_DIR}/tests/native_state_roundtrip.cmake")\n';
 const eq={version:2,name:'EQ state',toneHz:440,inputDb:-18,modules:[{id:'eq-parametric_bell',kind:'parametric_bell',parameters:{value:1000,mix:.65,gain:-3,q:1.5}}]};
 const eqIdentity='com.chipdip.eq.state',eqPlan=await exportSource(eq,eqIdentity,path.join(root,'eqstate')),eqIds=eqPlan.params.map(x=>x.id).join(';');
 cm+='set(CHIPDIP_EXPORT_TARGET chipdip-golden-eqstate)\nadd_subdirectory("${CMAKE_CURRENT_LIST_DIR}/eqstate" "${CMAKE_CURRENT_BINARY_DIR}/bc09-eqstate")\nunset(CHIPDIP_EXPORT_TARGET)\nadd_dependencies(chipdip-clap-golden-host chipdip-golden-eqstate)\n';
 cm+='add_test(NAME bc09_clap_eq_state COMMAND "${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-clap-golden-host>" "-DPLUGIN=$<TARGET_FILE:chipdip-golden-eqstate>" "-DIDENTITY='+eqIdentity+'" "-DROOT=${CMAKE_CURRENT_BINARY_DIR}/bc09-clap-eq" "-DPREFIX=clap" "-DIDS='+eqIds+'" -P "${CMAKE_CURRENT_SOURCE_DIR}/tests/native_eq_roundtrip.cmake")\n';
 await fs.writeFile(path.join(root,'cases.cmake'),cm.replaceAll('\\\${','\${'));
})().catch(e=>{console.error(e);process.exitCode=1;});
