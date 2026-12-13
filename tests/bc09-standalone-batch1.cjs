'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {exportSource}=require('../packages/export-engine/standalone.cjs'),batch=require('./bc09-batch1-vectors.cjs');
function run(exe,args){const r=spawnSync(exe,args,{encoding:'utf8',timeout:180000,windowsHide:true});assert(!r.error,r.error?.message);assert.equal(r.status,0,r.stdout+'\n'+r.stderr);}
function wav(row){const n=Math.floor(row.rate*.4)+2048,b=Buffer.alloc(44+n*8);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(2,22);b.writeUInt32LE(row.rate,24);b.writeUInt32LE(row.rate*8,28);b.writeUInt16LE(8,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(n*8,40);for(let i=0;i<n;i++){const x=batch.sample(row,i);b.writeFloatLE(x[0],44+i*8);b.writeFloatLE(x[1],48+i*8);}return b;}
function state(params,row){const b=Buffer.alloc(8+params.length*12);b.writeUInt32LE(params.some(p=>p.key==='feedback')?0x35534443:params.some(p=>p.kind==='de_esser'||batch.a9Kinds.includes(p.kind))?0x34534443:params.some(p=>p.key==='gain'||p.key==='q'||p.key==='damping'||p.key?.startsWith('graphic_band_'))?0x33534443:0x32534443);b.writeUInt32LE(params.length,4);params.forEach((p,i)=>{b.writeUInt32LE(p.id,8+i*12);b.writeDoubleLE(row[p.key],12+i*12);});return b;}
(async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-batch-'));
 try{for(const c of batch.entries()){
  const src=path.join(root,c.id),build=path.join(src,'build');const p=await exportSource(c.p,'com.chipdip.batch.'+c.id,src);if(c.defect)await batch.mutate(src,c.batch);
  run('cmake',['-S',src,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',build,'--config','Release','--parallel','2']);
  const ext=process.platform==='win32'?'.exe':'';let bin=path.join(build,'chipdip-standalone'+ext);try{await fs.stat(bin);}catch{bin=path.join(build,'Release','chipdip-standalone'+ext);}
  let mismatch=false,passed=0;for(const [i,row] of batch.cases(c.batch).entries()){
   const input=path.join(src,'input'+i+'.wav'),output=path.join(src,'output'+i+'.wav'),st=path.join(src,'state'+i);const b=wav(row);await fs.writeFile(input,b);await fs.writeFile(st,state(p.params,row));run(bin,['--render-state',st,input,output]);
   const out=await fs.readFile(output);assert.equal(out.length,b.length);assert.equal(out.readUInt32LE(24),row.rate);assert.equal(out.readUInt16LE(22),2);assert.equal(out.readUInt16LE(20),3);
   for(let j=row.kind==='de_esser'||batch.a9Kinds.includes(row.kind)||batch.distortionKinds.includes(row.kind)||(batch.modulationKinds.includes(row.kind)||batch.reverbKinds.includes(row.kind)||batch.delayKinds.includes(row.kind))?0:Math.floor(row.rate*.4);j<(b.length-44)/8;j++){const e=batch.expected(row,j);for(let ch=0;ch<2;ch++){const actual=out.readFloatLE(44+j*8+ch*4);if(!Number.isFinite(actual)||Math.abs(actual-e[ch])>2e-6){if(!c.defect)throw Error('GOLDEN_AUDIO_MISMATCH '+c.batch+' '+JSON.stringify(row)+' frame '+j);mismatch=true;break;}}if(mismatch)break;}
   await Promise.all([input,output,st].map(x=>fs.rm(x)));if(mismatch)break;passed++;
  }
  if(!c.defect&&(batch.distortionKinds.includes(c.batch)||batch.modulationKinds.includes(c.batch)||batch.reverbKinds.includes(c.batch)||batch.delayKinds.includes(c.batch)||(batch.utilityKinds.includes(c.batch)&&c.batch!=='mid_side'))){
   // BC09-03: fresh-process V2 state rejection must be atomic (no output written, non-zero exit).
   const row=batch.cases(c.batch)[1],input=path.join(src,'reject.wav'),good=state(p.params,row);await fs.writeFile(input,wav(row));
   const bad=[good.subarray(0,good.length-1),Buffer.from(good),Buffer.from(good)];bad[1].writeDoubleLE(p.params[0].max+1,12);bad[2].writeDoubleLE(NaN,24);
   for(const [k,b] of bad.entries()){const st=path.join(src,'bad'+k),output=path.join(src,'rejected'+k+'.wav');await fs.writeFile(st,b);
    const r=spawnSync(bin,['--render-state',st,input,output],{encoding:'utf8',timeout:180000,windowsHide:true});
    assert(!r.error,'standalone failed to launch '+(r.error&&r.error.message));assert.equal(r.signal,null,'standalone terminated by signal');
    assert.equal(r.status,1,'malformed distortion state must be rejected with exit 1 '+c.batch+' '+k);assert.match(r.stderr,/truncated state|invalid state value|invalid or duplicate state record/,'rejection diagnostic '+c.batch+' '+k);
    await assert.rejects(fs.stat(output),'rejected state wrote output '+c.batch);await fs.rm(st);}
   // Actual saved-state round trip: the exported binary writes its own V2 file, whose layout and
   // stable IDs are checked independently, then renders from it against the default-value oracle.
   const own=path.join(src,'own.state'),ownOut=path.join(src,'own.wav'),base=batch.cases(c.batch)[0];run(bin,['--save-state',own]);
   const saved=await fs.readFile(own);assert.equal(saved.length,8+p.params.length*12);assert.equal(saved.readUInt32LE(0),p.params.some(q=>q.key==='feedback')?0x35534443:batch.reverbKinds.includes(c.batch)?0x33534443:0x32534443);assert.equal(saved.readUInt32LE(4),p.params.length);
   p.params.forEach((q,i)=>{assert.equal(saved.readUInt32LE(8+i*12),q.id,'saved stable ID');assert.equal(saved.readDoubleLE(12+i*12),q.key==='mix'?1:q.key==='feedback'?.25:q.key==='damping'?.35:base.value,'saved default');});
   await assert.rejects(fs.stat(ownOut));await fs.writeFile(input,wav(base));run(bin,['--render-state',own,input,ownOut]);
   const rendered=await fs.readFile(ownOut),expectedLength=44+(Math.floor(base.rate*.4)+2048)*8;assert.equal(rendered.length,expectedLength,'saved-state render length');assert.equal(rendered.toString('ascii',0,4),'RIFF');assert.equal(rendered.toString('ascii',8,12),'WAVE');assert.equal(rendered.readUInt16LE(20),3);assert.equal(rendered.readUInt16LE(22),2);assert.equal(rendered.readUInt32LE(24),base.rate);for(let j=0;j<(rendered.length-44)/8;j++){const e=batch.expected(base,j);for(let ch=0;ch<2;ch++){const x=rendered.readFloatLE(44+j*8+ch*4);if(!(Math.abs(x-e[ch])<=2e-6))throw Error('GOLDEN_AUDIO_MISMATCH saved-state round trip '+c.batch+' frame '+j);}}
   if(batch.reverbKinds.includes(c.batch)){
    const row=batch.cases(c.batch)[1];let prior=own;
    for(const [k,q] of p.params.entries()){const next=path.join(src,'edited'+k+'.state');run(bin,['--edit-state',prior,next,String(q.id),String(row[q.key])]);prior=next;}
    const edited=await fs.readFile(prior);assert.deepEqual(edited,state(p.params,row),'non-default V3 state records');
    const restored=path.join(src,'restored.state'),out2=path.join(src,'restored.wav');run(bin,['--migrate-state',prior,restored]);assert.deepEqual(await fs.readFile(restored),edited);
    run(bin,['--render-state',restored,input,out2]);const rendered2=await fs.readFile(out2);assert.equal(rendered2.length,rendered.length);
    for(let j=0;j<(rendered2.length-44)/8;j++){const e=batch.expected(row,j);for(let c=0;c<2;c++)assert(Math.abs(rendered2.readFloatLE(44+j*8+c*4)-e[c])<=2e-6,'non-default V3 restored audio');}
    const missing=Buffer.from(edited.subarray(0,edited.length-12));missing.writeUInt32LE(2,4);const invalid=path.join(src,'missing-damping.state'),badOut=path.join(src,'missing-damping.wav');await fs.writeFile(invalid,missing);const rr=spawnSync(bin,['--render-state',invalid,input,badOut],{encoding:'utf8',timeout:180000,windowsHide:true});assert.equal(rr.status,1);assert.match(rr.stderr,/missing state parameter/);await assert.rejects(fs.stat(badOut));
   }
   await Promise.all([own,ownOut].map(x=>fs.rm(x)));
   await fs.rm(input);console.log('PASS standalone '+c.batch+' own saved V2 state round trip and malformed state rejected atomically');
  }
  if(!c.defect&&batch.a9Kinds.includes(c.batch)){
   const row=batch.cases(c.batch)[1],input=path.join(src,'a9-input.wav'),own=path.join(src,'a9-own.state'),restored=path.join(src,'a9-restored.state'),out=path.join(src,'a9-restored.wav');await fs.writeFile(input,wav(row));run(bin,['--save-state',own]);
   let prior=own;for(const [i,q] of p.params.entries()){const next=path.join(src,'a9-edit'+i+'.state');run(bin,['--edit-state',prior,next,String(q.id),String(row[q.key])]);prior=next;}
   const expected=state(p.params,row);assert.deepEqual(await fs.readFile(prior),expected,'native non-default V4 state bytes');run(bin,['--migrate-state',prior,restored]);assert.deepEqual(await fs.readFile(restored),expected,'fresh V4 re-save bytes');run(bin,['--render-state',restored,input,out]);const audio=await fs.readFile(out);assert.equal(audio.length,(await fs.stat(input)).size);for(let i=0;i<(audio.length-44)/8;i++){const e=batch.expected(row,i);for(let ch=0;ch<2;ch++)assert(Math.abs(audio.readFloatLE(44+i*8+ch*4)-e[ch])<=2e-6,'restored A9 audio');}
   const missing=Buffer.from(expected.subarray(0,expected.length-12));missing.writeUInt32LE(p.params.length-1,4);const nan=Buffer.from(expected);nan.writeDoubleLE(NaN,24);const high=Buffer.from(expected);high.writeDoubleLE(p.params[0].max+1,12);const duplicate=Buffer.concat([expected,expected.subarray(8,20)]);duplicate.writeUInt32LE(p.params.length+1,4);
   for(const [i,bytes] of [expected.subarray(0,expected.length-1),missing,nan,high,duplicate].entries()){const file=path.join(src,'a9-bad'+i),output=path.join(src,'a9-rejected'+i+'.wav');await fs.writeFile(file,bytes);const result=spawnSync(bin,['--render-state',file,input,output],{encoding:'utf8',timeout:180000,windowsHide:true});assert(!result.error);assert.equal(result.status,1);await assert.rejects(fs.stat(output));}console.log('PASS standalone '+c.batch+' V4 fresh save, restored audio and malformed state rejection');
  }
  if(!c.defect&&c.batch==='graphic_eq'){
   const row=batch.cases(c.batch)[1],input=path.join(src,'graphic-state.wav'),own=path.join(src,'graphic-own.state');await fs.writeFile(input,wav(row));run(bin,['--save-state',own]);
   const initial=await fs.readFile(own);assert.deepEqual(initial,state(p.params,batch.cases(c.batch)[0]));
   let prior=own;for(const [i,q] of p.params.entries()){const next=path.join(src,'graphic-edit'+i+'.state');run(bin,['--edit-state',prior,next,String(q.id),String(row[q.key])]);prior=next;}
   const good=state(p.params,row);assert.deepEqual(await fs.readFile(prior),good);
   const migrated=path.join(src,'graphic-resaved.state'),output=path.join(src,'graphic-out.wav');run(bin,['--migrate-state',prior,migrated]);assert.deepEqual(await fs.readFile(migrated),good);run(bin,['--render-state',migrated,input,output]);
   const audio=await fs.readFile(output);assert.equal(audio.length,(await fs.stat(input)).size);for(let i=Math.floor(row.rate*.4);i<(audio.length-44)/8;i++){const e=batch.expected(row,i);for(let ch=0;ch<2;ch++)assert(Math.abs(audio.readFloatLE(44+i*8+ch*4)-e[ch])<=2e-6,'restored graphic audio');}
   const missing=Buffer.from(good.subarray(0,good.length-12));missing.writeUInt32LE(p.params.length-1,4);const invalid=Buffer.from(good);invalid.writeDoubleLE(12.01,invalid.length-8);const nan=Buffer.from(good);nan.writeDoubleLE(NaN,nan.length-8);const duplicate=Buffer.concat([good,good.subarray(good.length-12)]);duplicate.writeUInt32LE(p.params.length+1,4);
   for(const [i,bytes] of [good.subarray(0,good.length-1),missing,invalid,nan,duplicate].entries()){const file=path.join(src,'graphic-bad'+i),out=path.join(src,'graphic-bad-out'+i+'.wav');await fs.writeFile(file,bytes);const res=spawnSync(bin,['--render-state',file,input,out],{encoding:'utf8',timeout:180000,windowsHide:true});assert(!res.error);assert.equal(res.status,1);await assert.rejects(fs.stat(out));}
   console.log('PASS standalone graphic_eq V3 state restore and malformed rejection');
  }
  if(c.defect){assert(mismatch,'mutant survived '+c.batch);console.log('PASS standalone exported mutant rejected '+c.batch+' GOLDEN_AUDIO_MISMATCH');}else{assert.equal(passed,batch.cases(c.batch).length);console.log('PASS standalone '+c.batch+' '+passed+' independent audio cases');}
 }
 await require('./catalog-midside-state.cjs').midSideState();
 }finally{await fs.rm(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
