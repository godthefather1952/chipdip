'use strict';
// W05: shared playhead, seek/pause/resume, bounded RMS match, silence/clipping guards and WAV rejection.
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare,parsePcm,describe,monitor,nodes,fadeSeconds,limits}=require('../apps/desktop/preview-ab.js');
function wave(rate,channels,frames,fn,{bits=16,format=1,blockAlign,byteRate,extra=[]}={}){
 const n=frames*channels*2,b=Buffer.alloc(44+n);b.write('RIFF');b.writeUInt32LE(36+n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(format,20);b.writeUInt16LE(channels,22);b.writeUInt32LE(rate,24);
 b.writeUInt32LE(byteRate??rate*channels*2,28);b.writeUInt16LE(blockAlign??channels*2,32);b.writeUInt16LE(bits,34);b.write('data',36);b.writeUInt32LE(n,40);
 for(let i=0;i<frames;i++)for(let c=0;c<channels;c++)b.writeInt16LE(fn(i,c),44+(i*channels+c)*2);
 return extra.length?Buffer.concat([b,...extra]):b;
}
function rewriteRiff(b){b.writeUInt32LE(b.length-8,4);return b;}
function chunk(id,payload){const h=Buffer.alloc(8);h.write(id);h.writeUInt32LE(payload.length,4);return Buffer.concat([h,payload,payload.length&1?Buffer.alloc(1):Buffer.alloc(0)]);}
// Independent RMS oracle over raw int16 samples (integer accumulation, no float planes).
function oracleRms(b){let sum=0n,count=0;for(let p=44;p<b.length;p+=2){const v=BigInt(b.readInt16LE(p));sum+=v*v;count++;}return Math.sqrt(Number(sum)/count)/32768;}
const sine=(amp,w=.05)=>(i,c)=>Math.round(amp*Math.sin(i*w+c));

test('W05 RMS measurement matches an independent integer oracle',()=>{
 const a=wave(48000,2,4800,sine(12000)),p=parsePcm(a);
 assert(Math.abs(p.rms-oracleRms(a))<1e-12);
 assert.equal(p.peak,12000/32768);assert.equal(p.clipped,0);
});

test('W05 RMS match is bounded: silence floor and maximum attenuation are enforced',()=>{
 assert.deepEqual(limits,{minRmsDb:-80,maxMatchDb:40});
 const loud=wave(48000,1,4800,sine(10000));
 // Constant 2 LSB = -84.3 dBFS RMS: below the silence floor even though it is not digital zero.
 const nearSilent=wave(48000,1,4800,()=>2),s=prepare(loud,nearSilent);
 assert.equal(s.available,false);assert.equal(s.reason,'silent');assert.deepEqual(s.scales,[1,1]);
 assert.match(describe(s),/unavailable for silent signal \(below -80 dBFS RMS\)/);
 // -70 dBFS-ish quiet signal is still matched (inside the floor and inside the 40 dB bound relative to -40 dB).
 const quiet=wave(48000,1,4800,sine(14)),mid=wave(48000,1,4800,sine(1000)),q=prepare(mid,quiet);
 assert.equal(q.available,true,JSON.stringify([q.dry.rms,q.wet.rms]));
 // Level difference just under / over the 40 dB bound.
 const under=prepare(loud,wave(48000,1,4800,sine(110)));assert.equal(under.available,true);assert(under.matchDb[0]<-39&&under.matchDb[0]>-40,String(under.matchDb[0]));
 const over=prepare(loud,wave(48000,1,4800,sine(90)));assert.equal(over.available,false);assert.equal(over.reason,'range');assert.deepEqual(over.scales,[1,1]);
 assert.match(describe(over),/exceeds 40 dB bound/);
 // Matched levels agree with the oracle to 1e-12 relative and never boost.
 assert(Math.abs(under.dry.rms*under.scales[0]-under.wet.rms*under.scales[1])<1e-12);
 assert(under.scales.every(v=>v>0&&v<=1));
});

test('W05 clipping guard: full-scale samples are counted and matching never raises any peak',()=>{
 const dry=wave(44100,2,2000,sine(8000)),wet=wave(44100,2,2000,(i,c)=>i%10===0?(c?-32768:32767):Math.round(30000*Math.sin(i*.05+c)));
 const p=prepare(dry,wet);
 assert.deepEqual(p.clipped,{dry:0,wet:400});
 assert.match(describe(p),/Clipping warning: full-scale samples in wet 400; RMS includes clipped audio/);
 assert.equal(p.available,true);
 assert(p.dry.peak*p.scales[0]<=p.dry.peak&&p.wet.peak*p.scales[1]<=p.wet.peak);
 assert(p.wet.peak*p.scales[1]<=1&&p.dry.peak*p.scales[0]<=1);
 // Deterministic sweep of level pairs: scales always in (0,1], one side always exactly 1.
 let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
 for(let k=0;k<40;k++){
  const a=Math.round(200+rnd()*32000),b=Math.round(200+rnd()*32000),x=prepare(wave(48000,1,500,sine(a)),wave(48000,1,500,sine(b)));
  if(!x.available)continue;assert(x.scales.every(v=>v>0&&v<=1));assert(x.scales.includes(1));
 }
});

test('W05 malformed and oversized WAV input is rejected before playback',()=>{
 const good=wave(48000,2,100,sine(1000));
 assert.throws(()=>parsePcm(new Uint8Array(12*1024*1024+1)),/size/);
 assert.throws(()=>parsePcm(good.buffer.slice(good.byteOffset,good.byteOffset+good.length)),/size/);
 assert.throws(()=>parsePcm(new Uint8Array(43)),/size/);
 assert.throws(()=>parsePcm(wave(48000,1,48000*30+1,()=>0)),/data/);
 parsePcm(wave(48000,1,48000*30,()=>0));
 assert.throws(()=>parsePcm(wave(48000,2,100,sine(1),{bits:24})),/PCM16/);
 assert.throws(()=>parsePcm(wave(48000,2,100,sine(1),{format:3})),/PCM16/);
 assert.throws(()=>parsePcm(wave(48000,3,100,sine(1))),/format/);
 assert.throws(()=>parsePcm(wave(22050,1,100,sine(1))),/format/);
 assert.throws(()=>parsePcm(wave(48000,2,100,sine(1),{blockAlign:2})),/format/);
 assert.throws(()=>parsePcm(wave(48000,2,100,sine(1),{byteRate:1})),/format/);
 const badTag=Buffer.from(good);badTag.write('WAVX',8);assert.throws(()=>parsePcm(badTag),/RIFF/);
 const badRiff=Buffer.from(good);badRiff.writeUInt32LE(good.length,4);assert.throws(()=>parsePcm(badRiff),/RIFF/);
 const noData=Buffer.from(good.subarray(0,36));assert.throws(()=>parsePcm(rewriteRiff(Buffer.concat([noData,chunk('LIST',Buffer.alloc(4))]))),/data/);
 const empty=rewriteRiff(Buffer.concat([good.subarray(0,36),chunk('data',Buffer.alloc(0))]));assert.throws(()=>parsePcm(empty),/data/);
 const odd=rewriteRiff(Buffer.concat([good.subarray(0,36),chunk('data',Buffer.alloc(6))]));assert.throws(()=>parsePcm(odd),/data/);
 assert.throws(()=>parsePcm(rewriteRiff(Buffer.concat([good,chunk('data',Buffer.alloc(4))]))),/Duplicate/);
 assert.throws(()=>parsePcm(rewriteRiff(Buffer.concat([good,good.subarray(12,36)]))),/PCM16/);
 const trailing=rewriteRiff(Buffer.concat([good,Buffer.alloc(4)]));assert.throws(()=>parsePcm(trailing),/Truncated/);
 // Unknown chunks are skipped, odd chunk sizes are padded.
 const withList=rewriteRiff(Buffer.concat([good.subarray(0,36),chunk('LIST',Buffer.alloc(3)),good.subarray(36)]));assert.equal(parsePcm(withList).frames,100);
 assert.throws(()=>prepare(good,wave(48000,2,101,sine(1000))),/mismatch/);
 assert.throws(()=>prepare(good,wave(48000,1,100,sine(1000))),/mismatch/);
});

function fakeContext(){
 const ctx={currentTime:0,sources:[],gains:[],closed:false,resumes:0,destination:{connect(){}},
  createBuffer(ch,frames,rate){return {numberOfChannels:ch,length:frames,sampleRate:rate,copyToChannel(){}};},
  createBufferSource(){const s={buffer:null,started:null,stopped:null,disconnected:false,listeners:[],connect:n=>n,disconnect(){s.disconnected=true;},start(when,offset){s.started={when,offset};},stop(t){s.stopped=t===undefined?ctx.currentTime:t;},addEventListener(type,fn){if(type==='ended')s.listeners.push(fn);},end(){s.listeners.splice(0).forEach(f=>f());}};ctx.sources.push(s);return s;},
  createGain(){const ev=[],g={events:ev,gain:{setValueAtTime(v,t){ev.push(['set',v,t]);},linearRampToValueAtTime(v,t){ev.push(['ramp',v,t]);},cancelScheduledValues(t){ev.push(['cancel',t]);}},connect:n=>n,disconnect(){}};ctx.gains.push(g);return g;},
  async resume(){ctx.resumes++;},async close(){ctx.closed=true;}};
 return ctx;
}
const pairOf=(seconds=4,rate=48000)=>prepare(wave(rate,2,rate*seconds,sine(10000)),wave(rate,2,rate*seconds,sine(5000)));
const near=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<=tol,a+' vs '+b);

test('W05 shared playhead: play, pause, A/B while paused and resume continue from the same position',async()=>{
 const ctx=fakeContext(),states=[],pair=pairOf(),m=monitor(pair,{createContext:()=>ctx,onchange:s=>states.push(s)});
 near(m.duration,4);assert.equal(m.state,'stopped');assert.equal(m.position(),0);
 assert.equal(await m.play(),true);assert.equal(m.state,'playing');assert.equal(ctx.sources.length,2);
 const [d,w]=ctx.sources;assert.deepEqual(d.started,{when:.025,offset:0});assert.deepEqual(w.started,{when:.025,offset:0});
 ctx.currentTime=.02;assert.equal(m.position(),0,'before scheduled start the playhead holds');
 ctx.currentTime=1.025;near(m.position(),1);
 assert.equal(m.pause(),true);assert.equal(m.state,'paused');near(m.position(),1);const paused=m.position();
 assert.equal(d.stopped,1.025+fadeSeconds);assert.equal(w.stopped,1.025+fadeSeconds);
 assert.deepEqual(ctx.gains[0].events.slice(-3),[['cancel',1.025],['set',pair.scales[0],1.025],['ramp',0,1.025+fadeSeconds]]);
 assert.deepEqual(ctx.gains[1].events.slice(-3),[['cancel',1.025],['set',0,1.025],['ramp',0,1.025+fadeSeconds]]);
 ctx.currentTime=3;assert.equal(m.position(),paused,'paused playhead is frozen');
 assert.equal(m.toggle(),true);assert.equal(m.side,'wet');assert.equal(m.position(),paused,'A/B while paused keeps the playhead');assert.equal(ctx.sources.length,2,'toggle while paused starts nothing');
 assert.equal(await m.play(),true);const [d2,w2]=ctx.sources.slice(2);
 assert.equal(d2.started.offset,paused);assert.equal(w2.started.offset,paused);assert.equal(d2.started.when,3.025);
 // Resume fades in on the selected (wet) side only.
 const [gd,gw]=ctx.gains.slice(2);assert.deepEqual(gd.events,[['set',0,3.025],['ramp',0,3.025+fadeSeconds]]);
 assert.deepEqual(gw.events,[['set',0,3.025],['ramp',1,3.025+fadeSeconds]]);
 ctx.currentTime=3.525;near(m.position(),1.5);
 assert.equal(states.at(-1).state,'playing');assert.equal(states.at(-1).side,'wet');
});

test('W05 A/B toggle while playing crossfades on the shared clock without moving the playhead',async()=>{
 const ctx=fakeContext(),pair=pairOf(),m=monitor(pair,{createContext:()=>ctx});
 await m.play();ctx.currentTime=1.025;const before=m.position();
 assert.equal(m.toggle(),true);assert.equal(m.side,'wet');assert.equal(ctx.sources.length,2,'no restart on toggle');
 near(m.position(),before,0);
 const [gd,gw]=ctx.gains;assert.deepEqual(gd.events.slice(-2),[['set',pair.scales[0],1.025],['ramp',0,1.025+fadeSeconds]]);
 assert.deepEqual(gw.events.slice(-2),[['set',0,1.025],['ramp',pair.scales[1],1.025+fadeSeconds]]);
 ctx.currentTime=1.03;assert.equal(m.toggle(),true,'a click inside the ramp is queued');assert.equal(m.side,'dry');
 assert.deepEqual(gd.events.slice(-2),[['set',0,1.025+fadeSeconds],['ramp',pair.scales[0],1.025+2*fadeSeconds]],'queued at ramp end');
 near(m.position(),1.005);
 ctx.currentTime=1.5;assert.equal(m.toggle(),true);assert.equal(m.side,'wet');near(m.position(),1.475);
 ctx.currentTime=1.5+fadeSeconds;assert.equal(m.toggle(),true);assert.equal(m.side,'dry');
 // Pause half-way through the crossfade: the fade-out starts from the exact mid-ramp level of each side.
 ctx.currentTime=1.5+fadeSeconds*1.5;m.pause();
 const sd=ctx.gains[0].events.at(-2),sw=ctx.gains[1].events.at(-2);
 assert.equal(sd[0],'set');near(sd[1],pair.scales[0]/2);assert.equal(sw[0],'set');near(sw[1],pair.scales[1]/2);
});

test('W05 A/B click during the start lead is queued at the scheduled start, not dropped',async()=>{
 const ctx=fakeContext(),pair=pairOf(),m=monitor(pair,{createContext:()=>ctx});
 await m.play();ctx.currentTime=.01;assert.equal(m.toggle(),true);assert.equal(m.side,'wet');
 assert.deepEqual(ctx.gains[1].events.slice(-2),[['set',0,.025],['ramp',pair.scales[1],.025+fadeSeconds]]);
});

test('W05 seek: bounded, rejects non-finite input, restarts both sides at the same offset',async()=>{
 const ctx=fakeContext(),m=monitor(pairOf(),{createContext:()=>ctx});
 assert.throws(()=>m.seek(NaN),/Invalid seek/);assert.throws(()=>m.seek(Infinity),/Invalid seek/);assert.throws(()=>m.seek('1'),/Invalid seek/);
 m.seek(2.5);assert.equal(m.state,'paused');near(m.position(),2.5);
 m.seek(-3);near(m.position(),0);
 m.seek(2);await m.play();let [d,w]=ctx.sources;near(d.started.offset,2);near(w.started.offset,2);
 ctx.currentTime=.525;near(m.position(),2.5);
 m.seek(3.25);assert.equal(d.stopped,.525+fadeSeconds,'old session fades out');
 [d,w]=ctx.sources.slice(2);near(d.started.offset,3.25);near(w.started.offset,3.25);assert.equal(d.started.when,.55);
 assert.equal(m.state,'playing');ctx.currentTime=.75;near(m.position(),3.45);
 m.seek(99);assert.equal(m.state,'stopped');assert.equal(m.position(),0);
});

test('W05 natural end, stop, match toggle, stale play and close release the context',async()=>{
 const ctx=fakeContext(),pair=pairOf(1),m=monitor(pair,{createContext:()=>ctx});
 await m.play();m.toggle();ctx.currentTime=1.1;ctx.sources[0].end();
 assert.equal(m.state,'stopped');assert.equal(m.position(),0);assert.equal(m.side,'dry');
 await m.play();ctx.currentTime=1.425;const pos=m.position();
 assert.equal(m.setMatched(false),false);assert.equal(m.state,'playing');
 const last=ctx.sources.slice(-2);near(last[0].started.offset,pos);
 assert.deepEqual(ctx.gains.at(-2).events[1],['ramp',1,1.45+fadeSeconds],'unmatched resumes at unity gain');
 ctx.sources[2].end();assert.equal(m.state,'playing','an ended retired session does not stop playback');
 m.stop();assert.equal(m.state,'stopped');assert.equal(m.position(),0);assert(last.every(s=>s.disconnected));
 const p1=m.play(),p2=m.play();assert.deepEqual(await Promise.all([p1,p2]),[false,true]);assert.equal(ctx.sources.length,8,'only one session from concurrent play');
 await m.close();assert.equal(ctx.closed,true);await assert.rejects(m.play(),/closed/);
 const silent=prepare(wave(48000,1,480,sine(1000)),wave(48000,1,480,()=>0)),ms=monitor(silent,{createContext:fakeContext});
 assert.equal(ms.matched,false);assert.equal(ms.setMatched(true),false,'match cannot be enabled when unavailable');
 assert.throws(()=>monitor(pair,{}),/createContext/);
 assert.throws(()=>nodes(fakeContext(),pair,true,'dry',0,1),/offset/);
 assert.throws(()=>nodes(fakeContext(),pair,true,'left',0,0),/side/);
});

test('declared latency aligns the common interval without changing raw samples',()=>{
 const {alignPair}=require('../apps/desktop/preview-ab.js'),d=48,N=4800;
 const dry=wave(48000,2,N,(i,c)=>i===10?1000*(c+1):0),wet=wave(48000,2,N,(i,c)=>i===10+d?1000*(c+1):0);
 const raw=prepare(dry,wet),a=alignPair(raw,d);assert.equal(a.dry.frames,N-d);assert.equal(a.wet.frames,N-d);assert.deepEqual(a.dry.planes,a.wet.planes);assert.equal(raw.wet.planes[0][10+d],1000/32768);assert.equal(raw.dry.frames,N);
 assert.throws(()=>alignPair(raw,-1));assert.throws(()=>alignPair(raw,N));assert.throws(()=>alignPair(raw,.5));
});
test('loop uses one clock and the same region for both playback sources',async()=>{
 const ctx=fakeContext(),m=monitor(pairOf(),{createContext:()=>ctx});
 assert.throws(()=>m.setLoop({start:1,end:1.001}));assert.throws(()=>m.setLoop({start:0,end:5}));
 m.setLoop({start:1,end:2});await m.play();
 for(const s of ctx.sources){assert.equal(s.loop,true);assert.equal(s.loopStart,1);assert.equal(s.loopEnd,2);assert.equal(s.started.offset,1);}
 ctx.currentTime=1.275;near(m.position(),1.25);m.toggle();near(m.position(),1.25);
 m.pause();near(m.position(),1.25);await m.play();assert.equal(ctx.sources.at(-1).started.offset,1.25);
 m.setLoop(null);assert.equal(m.loop,null);assert.equal(ctx.sources.at(-1).loop,undefined);await m.close();
});
