'use strict';
// Compare actual WAV bytes against the frozen BC08 renderer built on the same OS/compiler.
// Cross-platform libm differences are not treated as migration differences.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const g=require('./fixtures/bc09/legacy-project.json'),{migrateV1,toLegacyV1}=require('../packages/project-engine/migration-v2.cjs');
const {normalize}=require('../packages/project-engine/module-registry.cjs');
const [baseline,current,block]=process.argv.slice(2);assert(baseline&&current&&block);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-bc09-golden-'));
function render(exe,p,file,v2=false){
 const run=spawnSync(exe,[file,String(p.toneHz),String(p.inputDb),...p.modules.flatMap(m=>v2?[m.kind,String(m.parameters.value),String(m.parameters.mix)]:[m.kind,String(m.value)])],{encoding:'utf8',timeout:30000,windowsHide:true});
 assert.equal(run.status,0,run.stderr+' '+run.error);return fs.readFileSync(file);
}
try{
 const {layout,...base}=g.v1;
 const cases=[...g.v1.modules.map(m=>({...base,modules:[m]})),g.v1];
 for(let i=0;i<cases.length;i++){
  const p=cases[i],m=toLegacyV1(migrateV1(p));
  const expected=render(baseline,p,path.join(dir,'baseline.wav'));
  const old=render(current,p,path.join(dir,'current.wav'));
  const migrated=render(current,m,path.join(dir,'migrated.wav'));
  assert.equal(expected.length,384044);assert(old.equals(expected),'Legacy renderer changed in case '+i);assert(migrated.equals(expected),'Migration changed audio in case '+i);
  const nativeV2=render(block,normalize(migrateV1(p)),path.join(dir,'block.wav'),true);
  assert(nativeV2.equals(expected),'Native v2 block WAV changed in case '+i);
  console.log('PASS bit-identical native v2 block WAV '+(p.modules.length===1?p.modules[0].kind:'mixed legacy chain'));
 }
}finally{fs.rmSync(dir,{recursive:true,force:true});}
