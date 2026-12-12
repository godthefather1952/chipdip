'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fitOwnedLowpass}=require('../packages/plugin-intelligence/owned-match.cjs');
const {vstPlan}=require('../packages/export-engine/vst3.cjs');
const {plan}=require('../packages/export-engine/clap.cjs');
// Independent impulse and analytic sine transient, no production filter calls.
function pair(sampleRate,hz){
  const n=4096,r=Math.exp(-2*Math.PI*hz/sampleRate),w=2*Math.PI*3100/sampleRate;
  const denom=1+r*r-2*r*Math.cos(w);
  function fixture(impulse,latency){
    const input=new Float64Array(n),reference=new Float64Array(n+latency);
    for(let i=0;i<n;i++){
      input[i]=.25*(impulse?Number(i===0):Math.sin(w*i));
      reference[i+latency]=.25*(1-r)*(impulse?r**i:
        (Math.sin(w*i)-r*Math.sin(w*(i+1))+r**(i+1)*Math.sin(w))/denom);
    }
    return {input,reference,latency};
  }
  return {sampleRate,training:fixture(true,7),heldOut:fixture(false,31)};
}
test('MATCH-001/002 owned impulse fit predicts separate delayed sine within budget',()=>{
  for(const sr of [44100,48000,88200,96000,192000]) for(const hz of [40,2371,18000]){
    const result=fitOwnedLowpass(pair(sr,hz));
    assert.equal(result.cutoff,hz);assert.ok(result.evaluations<=50);
    assert.ok(result.heldOut.fittedRelativeL2<1e-8);
    assert.ok(result.heldOut.fittedRelativeL2<result.heldOut.dryRelativeL2);
    for(const fn of [plan,vstPlan])assert.equal(fn(result.project,'com.chipdip.fit').params[0].key,'value');
  }
});
test('evaluation material cannot steer the fit',()=>{
  const p=pair(48000,1000);p.heldOut=pair(48000,8000).heldOut;
  const r=fitOwnedLowpass(p);assert.equal(r.cutoff,1000);assert.ok(r.heldOut.fittedRelativeL2>.1);
});
test('reject reused inputs, bad latency, clipping, silence and invalid samples',()=>{
  for(const damage of [p=>p.heldOut=p.training,p=>p.training.latency++,p=>p.training.input.fill(0),
    p=>p.heldOut.reference.fill(0),p=>p.training.input[4]=NaN,p=>p.training.reference[8]=1]){
    const p=pair(48000,1500);damage(p);assert.throws(()=>fitOwnedLowpass(p));
  }
});
test('fitted project predicts native 48 kHz tone response within 0.01 dB',()=>{
  const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
  const bin=path.resolve(__dirname,'../build/native/bin',process.platform==='win32'?'chipdip-render.exe':'chipdip-render');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'owned-match-'));
  try{
    const m=fitOwnedLowpass(pair(48000,2371)).project.modules[0];
    const r=Math.exp(-2*Math.PI*2371/48000);
    for(const hz of [250,1800,7200]){
      const args=[path.join(dir,hz+'.wav'),String(hz),'-18','--v2',m.kind,String(m.parameters.value),String(m.parameters.mix)];
      const x=JSON.parse(require('node:child_process').execFileSync(bin,args,{encoding:'utf8',timeout:15000}));
      const expected=20*Math.log10((1-r)/Math.sqrt(1+r*r-2*r*Math.cos(2*Math.PI*hz/48000)));
      assert.ok(Math.abs(x.outputRmsDb-x.inputRmsDb-expected)<.01);
    }
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
