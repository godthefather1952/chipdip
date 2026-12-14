'use strict';
// Offline monitor preparation only. No native DSP, saved state or export changes.
// Gain changes here are monitor-only level trims and crossfades on already-rendered native PCM.
(function(root){
 const SIDES=['dry','wet'];
 // Declared bounds for the monitor RMS match. RMS is not LUFS.
 const limits=Object.freeze({minRmsDb:-80,maxMatchDb:40});
 const fullScale=v=>v===32767||v===-32768;
 function parsePcm(bytes,{expanded=false}={}){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength<44||bytes.byteLength>(expanded?64:12)*1024*1024)throw Error('Invalid preview size');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tag=(p,s)=>[...s].every((c,i)=>d.getUint8(p+i)===c.charCodeAt(0));
  if(!tag(0,'RIFF')||!tag(8,'WAVE')||d.getUint32(4,true)+8!==d.byteLength)throw Error('Invalid RIFF preview');
  let fmt,offset,length;
  for(let p=12;p<d.byteLength;){
   if(p+8>d.byteLength)throw Error('Truncated preview chunk');
   const n=d.getUint32(p+4,true),start=p+8,end=start+n+(n&1);
   if(end>d.byteLength)throw Error('Invalid preview chunk');
   if(tag(p,'fmt ')){
    if(fmt||n<16)throw Error('PCM16 preview required');
    const format=d.getUint16(start,true),bits=d.getUint16(start+14,true),stride=bits/8;
    if(!(format===1&&bits===16)&&!(expanded&&format===3&&bits===32))throw Error('PCM16 preview required');
    const channels=d.getUint16(start+2,true),rate=d.getUint32(start+4,true);
    if(![1,2].includes(channels)||!(expanded?[44100,48000,88200,96000,176400,192000]:[44100,48000,96000]).includes(rate)||d.getUint16(start+12,true)!==channels*stride||d.getUint32(start+8,true)!==rate*channels*stride)throw Error('Invalid preview format');
    fmt={channels,rate,format,bits,stride};
   }else if(tag(p,'data')){if(offset!==undefined)throw Error('Duplicate preview data');offset=start;length=n;}
   p=end;
  }
  if(!fmt||offset===undefined||!length||length%(fmt.channels*fmt.stride)||length/(fmt.channels*fmt.stride)>(expanded?120:30)*fmt.rate)throw Error('Invalid preview data');
  const frames=length/(fmt.channels*fmt.stride),planes=Array.from({length:fmt.channels},()=>new Float32Array(frames));let sum=0,peak=0,clipped=0;
  for(let i=0;i<frames;i++)for(let c=0;c<fmt.channels;c++){
   const pos=offset+(i*fmt.channels+c)*fmt.stride,v=fmt.format===3?d.getFloat32(pos,true):d.getInt16(pos,true),x=fmt.format===3?v:v/32768;if(!Number.isFinite(x)||Math.abs(x)>1)throw Error('Invalid normalized preview sample');planes[c][i]=x;sum+=x*x;
   if(Math.abs(x)>peak)peak=Math.abs(x);if(fmt.format===3?Math.abs(x)===1:fullScale(v))clipped++;
  }
  return {...fmt,frames,planes,rms:Math.sqrt(sum/(frames*fmt.channels)),peak,clipped};
 }
 const db=x=>20*Math.log10(x);
 function prepare(dryBytes,wetBytes,options){
  const dry=parsePcm(dryBytes,options),wet=parsePcm(wetBytes,options);
  if(dry.rate!==wet.rate||dry.channels!==wet.channels||dry.frames!==wet.frames||dry.format!==wet.format)throw Error('Preview pair format mismatch');
  return matchPair(dry,wet);
 }
 function matchPair(dry,wet){
  const floor=10**(limits.minRmsDb/20);let reason=null;
  // Silence guard: below the floor the ratio is dominated by quantization noise, so no match is offered.
  if(!(dry.rms>=floor&&wet.rms>=floor))reason='silent';
  // Range guard: never attenuate by more than the declared bound.
  else if(Math.abs(db(dry.rms)-db(wet.rms))>limits.maxMatchDb)reason='range';
  const available=reason===null,target=Math.min(dry.rms,wet.rms);
  // Attenuation only: the louder side is trimmed to the quieter one, so matching can never push a side past its own peak.
  const scales=available?[target/dry.rms,target/wet.rms]:[1,1];
  return {dry,wet,available,reason,scales,matchDb:scales.map(db),clipped:{dry:dry.clipped,wet:wet.clipped}};
 }
 // The raw pair is never mutated. Compare only the common source interval;
 // the offline native renderer does not flush delayed tail frames.
 function alignPair(pair,latencyFrames){
  const {dry,wet}=pair;
  if(!Number.isSafeInteger(latencyFrames)||latencyFrames<0||latencyFrames>2*dry.rate)throw Error('Invalid native latency metadata');
  if(latencyFrames===0)return {...pair,alignment:{latencyFrames,discardedFrames:0}};
  if(latencyFrames>=dry.frames)throw Error('Audio shorter than reported latency');
  const frames=dry.frames-latencyFrames;
  function slice(p,start){
   const planes=p.planes.map(v=>v.subarray(start,start+frames));let sum=0,peak=0,clipped=0;
   for(const plane of planes)for(const x of plane){sum+=x*x;peak=Math.max(peak,Math.abs(x));if(x<=-1||x>=(p.format===3?1:32767/32768))clipped++;}
   return {...p,planes,frames,rms:Math.sqrt(sum/(frames*p.channels)),peak,clipped};
  }
  return {...matchPair(slice(dry,0),slice(wet,latencyFrames)),alignment:{latencyFrames,discardedFrames:latencyFrames}};
 }
 function validateLoop(loop,duration){
  if(loop===null)return null;
  if(!loop||!Number.isFinite(loop.start)||!Number.isFinite(loop.end)||loop.start<0||loop.end>duration||loop.end-loop.start<.02)throw Error('Loop must be at least 20 ms inside the preview');
  return {start:loop.start,end:loop.end};
 }
 function describe(pair){
  const parts=[];
  if(pair.available)parts.push('RMS match: dry '+pair.matchDb[0].toFixed(2)+' dB, wet '+pair.matchDb[1].toFixed(2)+' dB (monitor only, attenuation only, not LUFS)');
  else if(pair.reason==='range')parts.push('RMS match unavailable: level difference exceeds '+limits.maxMatchDb+' dB bound');
  else parts.push('RMS match unavailable for silent signal (below '+limits.minRmsDb+' dBFS RMS)');
  const clip=SIDES.filter(s=>pair.clipped[s]).map(s=>s+' '+pair.clipped[s]);
  if(clip.length)parts.push('Clipping warning: full-scale samples in '+clip.join(', ')+'; RMS includes clipped audio');
  return parts.join(' · ');
 }
 const fadeSeconds=.010;
 function buffersFor(context,pair){
  return SIDES.map(name=>{const p=pair[name],b=context.createBuffer(p.channels,p.frames,p.rate);p.planes.forEach((plane,c)=>b.copyToChannel(plane,c));return b;});
 }
 // offset>0 (resume/seek) starts with a fadeSeconds linear fade-in; offset 0 starts at full monitor gain.
 function nodes(context,pair,matched,side,when,offset=0,buffers,loop=null){
  if(!SIDES.includes(side))throw Error('Invalid monitor side');
  const duration=pair.dry.frames/pair.dry.rate;
  if(!Number.isFinite(offset)||offset<0||offset>=duration)throw Error('Invalid monitor offset');
  const sources=[],gains=[],scales=matched&&pair.available?pair.scales:[1,1],bufs=buffers||buffersFor(context,pair);
  const fadeIn=offset>0,curves=[];
  // Each gain's latest segment is tracked so a fade-out can start from the exact scheduled level.
  const levelAt=(k,t)=>{const c=curves[k];return t<=c.t0?c.from:t>=c.t1?c.to:c.from+(c.to-c.from)*(t-c.t0)/(c.t1-c.t0);};
  for(const [i,name] of SIDES.entries()){
   const source=context.createBufferSource(),gain=context.createGain();source.buffer=bufs[i];if(loop){source.loop=true;source.loopStart=loop.start;source.loopEnd=loop.end;}
   const level=side===name?scales[i]:0;
   if(fadeIn){gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(level,when+fadeSeconds);curves.push({from:0,to:level,t0:when,t1:when+fadeSeconds});}
   else{gain.gain.setValueAtTime(level,when);curves.push({from:level,to:level,t0:when,t1:when});}
   source.connect(gain).connect(context.destination);
   sources.push(source);gains.push(gain);
  }
  sources.forEach(source=>source.start(when,offset));
  let current=side,busyUntil=fadeIn?when+fadeSeconds:when,retired=false;
  const disconnect=()=>{sources.forEach(s=>s.disconnect());gains.forEach(g=>g.disconnect());};
  return {sources,scales,get readyAt(){return busyUntil;},switchTo(next,t){
   if(retired||!SIDES.includes(next)||next===current||t<busyUntil)return false;
   for(const [i,name] of SIDES.entries()){
    const param=gains[i].gain,from=current===name?scales[i]:0,to=next===name?scales[i]:0;param.setValueAtTime(from,t);param.linearRampToValueAtTime(to,t+fadeSeconds);curves[i]={from,to,t0:t,t1:t+fadeSeconds};
   }
   current=next;busyUntil=t+fadeSeconds;return true;
  },fadeOut(t){
   if(retired)return;retired=true;
   gains.forEach((g,k)=>{const v=levelAt(k,t);g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(v,t);g.gain.linearRampToValueAtTime(0,t+fadeSeconds);curves[k]={from:v,to:0,t0:t,t1:t+fadeSeconds};});
   sources[sources.length-1].addEventListener('ended',disconnect,{once:true});
   for(const s of sources){try{s.stop(t+fadeSeconds);}catch{}}
  },stop(){retired=true;for(const source of sources){try{source.stop();}catch{}}disconnect();}};
 }
 // One shared playhead for both sides. createContext returns an AudioContext-like object.
 function monitor(pair,{createContext,matched=true,lead=.025,onchange=()=>{}}={}){
  if(typeof createContext!=='function')throw Error('createContext required');
  const duration=pair.dry.frames/pair.dry.rate;
  let ctx=null,buffers=null,session=null,side='dry',state='stopped',offset=0,startedAt=0,epoch=0,closed=false,loop=null;
  const clamp=v=>Math.min(duration,Math.max(0,v));
  const emit=()=>onchange({state,side,position:position()});
  function position(){if(state!=='playing')return offset;const t=offset+Math.max(0,ctx.currentTime-startedAt);return loop&&t>=loop.end?loop.start+(t-loop.start)%(loop.end-loop.start):clamp(t);}
  function begin(at){
   if(loop&&(at<loop.start||at>=loop.end))at=loop.start;
   const when=ctx.currentTime+lead,s=nodes(ctx,pair,matched,side,when,at,buffers,loop);
   session=s;offset=at;startedAt=when;state='playing';
   s.sources[0].addEventListener('ended',()=>{if(session===s){session=null;state='stopped';offset=0;side='dry';emit();}});
  }
  function retire(){if(session){session.fadeOut(ctx.currentTime);session=null;}}
  const api={duration,
   get state(){return state;},get side(){return side;},get matched(){return matched;},position,
   async play(){
    if(closed)throw Error('Monitor closed');if(state==='playing')return false;
    const ticket=++epoch;
    if(!ctx){ctx=createContext();buffers=buffersFor(ctx,pair);}
    await ctx.resume();
    if(ticket!==epoch||closed||state==='playing')return false;
    begin(offset>=duration?0:offset);emit();return true;
   },
   pause(){
    if(state!=='playing')return false;
    const at=position();retire();offset=at>=duration?0:at;state='paused';emit();return true;
   },
   seek(to){
    if(typeof to!=='number'||!Number.isFinite(to))throw Error('Invalid seek position');
    const at=loop?Math.min(loop.end,Math.max(loop.start,to)):clamp(to);
    if(state==='playing'){retire();if(at>=duration){state='stopped';offset=0;side='dry';}else begin(at);}
    else{offset=at>=duration?0:at;if(state==='stopped'&&offset>0)state='paused';}
    emit();return true;
   },
   setLoop(value){
    const next=validateLoop(value,duration),at=position();loop=next;
    if(state==='playing'){retire();begin(at>=duration?0:at);}
    else if(loop&&(offset<loop.start||offset>=loop.end))offset=loop.start;
    emit();return loop?{...loop}:null;
   },
   get loop(){return loop?{...loop}:null;},
   toggle(){
    const next=side==='dry'?'wet':'dry';
    // A click during the start lead or a running crossfade is queued at the end of that ramp, never dropped.
    if(state==='playing'&&!session.switchTo(next,Math.max(ctx.currentTime,session.readyAt)))return false;
    side=next;emit();return true;
   },
   setMatched(value){
    matched=Boolean(value)&&pair.available;
    if(state==='playing'){const at=position();retire();if(at<duration)begin(at);else{state='stopped';offset=0;side='dry';}}
    emit();return matched;
   },
   stop(){epoch++;if(session){session.stop();session=null;}state='stopped';offset=0;side='dry';emit();},
   async close(){
    if(closed)return;api.stop();closed=true;buffers=null;
    if(ctx){const c=ctx;ctx=null;try{await c.close();}catch{}}
   }};
  matched=Boolean(matched)&&pair.available;
  return api;
 }
 const api=Object.freeze({parsePcm,prepare,alignPair,validateLoop,describe,nodes,monitor,fadeSeconds,limits});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChipdipPreviewAB=api;
})(typeof globalThis==='object'?globalThis:this);
