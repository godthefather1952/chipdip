'use strict';
// Compare actual WAV bytes against the frozen BC08 renderer built on the same OS/compiler.
// Cross-platform libm differences are not treated as migration differences.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const g=require('./fixtures/bc09/legacy-project.json'),{migrateV1,toLegacyV1}=require('../packages/project-engine/migration-v2.cjs');
const [baseline,current]=process.argv.slice(2);assert(baseline&&current);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-bc09-golden-'));
function render(exe,p,file){
 const run=spawnSync(exe,[file,String(p.toneHz),String(p.inputDb),...p.modules.flatMap(m=>[m.kind,String(m.value)])],{encoding:'utf8',timeout:30000,windowsHide:true});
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
  console.log('PASS bit-identical WAV '+(p.modules.length===1?p.modules[0].kind:'mixed legacy chain'));
 }
}finally{fs.rmSync(dir,{recursive:true,force:true});}
