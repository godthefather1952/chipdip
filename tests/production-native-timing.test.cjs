'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const source=path.resolve(__dirname,'../qa/production/native-timing');
function summarize(values,rate,frames){
 const sorted=[...values].sort((a,b)=>a-b);
 const quantile=q=>sorted[Math.ceil(sorted.length*q)-1];
 const deadlineNs=frames*1e9/rate,p99=quantile(.99),max=sorted.at(-1),misses=values.filter(v=>v>deadlineNs).length;
 return {deadlineNs,mean:values.reduce((a,b)=>a+b,0)/values.length,p50:quantile(.5),p95:quantile(.95),p99,max,misses,p99BudgetMet:p99<=deadlineNs*.7,maxBudgetMet:max<=deadlineNs,productionAccepted:false};
}
test('R2.02 nearest-rank metrics and over-deadline positive control',()=>{
 const t=summarize([...Array(98).fill(100),800,1001],1000000,1);
 assert.equal(t.p50,100);assert.equal(t.p95,100);assert.equal(t.p99,800);assert.equal(t.max,1001);assert.equal(t.misses,1);assert.equal(t.p99BudgetMet,false);assert.equal(t.maxBudgetMet,false);assert.equal(t.productionAccepted,false);
});
test('R2.02 compiled shared BlockChain fixed-block timing traces (unpaced, not device callbacks)',{timeout:240000},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-r2-probe-'));
 const run=(cmd,args,timeout)=>execFileSync(cmd,args,{encoding:'utf8',timeout,maxBuffer:2*1024*1024,windowsHide:true,stdio:['ignore','pipe','pipe']});
 try{
  run('cmake',['-S',source,'-B',dir,'-DCMAKE_BUILD_TYPE=Release'],60000);
  run('cmake',['--build',dir,'--config','Release'],120000);
  const exe=path.join(dir,'bin','chipdip-production-timing'+(process.platform==='win32'?'.exe':''));
  const raw=run(exe,[],60000);
  const rows=raw.trim().split(/\r?\n/).map(line=>{assert(line.startsWith('R2_TRACE '));return JSON.parse(line.slice(9));});
  assert.equal(rows.length,24);
  const expected=new Set();
  for(const rate of [48000,96000,192000])for(const frames of [16,64,256,1024])for(const instances of [1,2])expected.add([rate,frames,instances].join('/'));
  for(const r of rows){
   assert(expected.delete([r.rate,r.frames,r.instances].join('/')));assert.equal(r.warmup,32);assert.equal(r.workload,r.instances===1?'single-gain':'two-serial-dense-automation');
   assert.equal(r.timingsNs.length,256);assert(r.timingsNs.every(v=>Number.isSafeInteger(v)&&v>=0));assert(r.timingsNs.some(v=>v>0),'clock returned only zero durations');
   const metrics=summarize(r.timingsNs,r.rate,r.frames);
   console.log('R2_MEASURED '+JSON.stringify({rate:r.rate,frames:r.frames,instances:r.instances,workload:r.workload,...metrics,traceSha256:createHash('sha256').update(JSON.stringify(r.timingsNs)).digest('hex'),timingsNs:r.timingsNs}));
  }
  assert.equal(expected.size,0);
  console.log('R2_SCOPE '+JSON.stringify({os:process.platform,arch:process.arch,osRelease:os.release(),cpu:os.cpus()[0]?.model??'unknown',logicalCores:os.cpus().length,ramBytes:os.totalmem(),buildType:'Release',pacing:'unpaced',allocationEvidence:'separate-existing-block-alloc-test',locks:'unmeasured',underruns:'unmeasured',productionAccepted:false}));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
