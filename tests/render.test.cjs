const {test}=require('node:test'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const binary=path.join(__dirname,'../build/native/bin',process.platform==='win32'?'chipdip-render.exe':'chipdip-render');
test('native renderer writes WAV and reproducible measurement protocol',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-test-'));
 try{
  const file=path.join(dir,'test.wav');
  const args=[file,'440','-18','gain','6'];
  const a=JSON.parse(execFileSync(binary,args,{encoding:'utf8',timeout:10000}));
  const b=JSON.parse(execFileSync(binary,args,{encoding:'utf8',timeout:10000}));
  assert.deepEqual(a,b);
  const wav=fs.readFileSync(file);assert.equal(wav.length,384044);assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(a.analysis.protocol,'builtin-steady-tone-v1');
  assert.equal(a.analysis.frequencyResponse.length,18);
  assert.ok(a.analysis.frequencyResponse.every(x=>Math.abs(x.fundamentalGainDb-6)<1e-5));
  assert.ok(a.analysis.thdThrough8Percent<1e-5);
  assert.equal(a.analysis.levelResponse.length,8);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
