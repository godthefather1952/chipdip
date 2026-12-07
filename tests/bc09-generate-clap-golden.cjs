'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {exportSource}=require('../packages/export-engine/clap.cjs');
const g=require('./fixtures/bc09/legacy-project.json');
(async()=>{
 const root=path.resolve(process.argv[2]);await fs.rm(root,{recursive:true,force:true});await fs.mkdir(root,{recursive:true});
 const {layout,...base}=g.v1,projects=[...base.modules.map(m=>({...base,modules:[m]})),base];
 const entries=[...projects.map((p,i)=>({p,id:'case'+i})),{p:projects[0],id:'defectlarge',factor:.5},{p:projects[0],id:'defectsubtle',factor:Math.pow(10,.2/20)}];
 let cm='';
 for(const {p,id,factor} of entries){
  const source=path.join(root,id),identity='com.chipdip.golden.'+id,target='chipdip-golden-'+id;
  await exportSource(p,identity,source);
  if(factor!==undefined){const file=path.join(source,'dsp.hpp'),c=await fs.readFile(file,'utf8'),needle='case Kind::gain:return x*coefficient;';assert(c.includes(needle));await fs.writeFile(file,c.replace(needle,'case Kind::gain:return x*coefficient*'+factor+';'));}
  const args=p.modules.flatMap(m=>[m.kind,String(m.value)]).join(' ');
  cm+='set(CHIPDIP_EXPORT_TARGET '+target+')\nadd_subdirectory("\${CMAKE_CURRENT_LIST_DIR}/'+id+'" "\${CMAKE_CURRENT_BINARY_DIR}/bc09-'+id+'")\nunset(CHIPDIP_EXPORT_TARGET)\nadd_dependencies(chipdip-clap-golden-host '+target+')\n';
  if(factor===undefined)cm+='add_test(NAME bc09_clap_golden_'+id+' COMMAND chipdip-clap-golden-host "$<TARGET_FILE:'+target+'>" '+identity+' '+args+')\n';
  else cm+='add_test(NAME bc09_clap_'+id+' COMMAND "\${CMAKE_COMMAND}" "-DHOST=$<TARGET_FILE:chipdip-clap-golden-host>" "-DPLUGIN=$<TARGET_FILE:'+target+'>" "-DIDENTITY='+identity+'" "-DKIND='+p.modules[0].kind+'" "-DVALUE='+p.modules[0].value+'" -P "\${CMAKE_CURRENT_SOURCE_DIR}/tests/expect_clap_defect.cmake")\n';
 }
 await fs.writeFile(path.join(root,'cases.cmake'),cm.replaceAll('\\\${','\${'));
})().catch(e=>{console.error(e);process.exitCode=1;});
