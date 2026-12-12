'use strict';
// Offline monitor preparation only. No native DSP, saved state or export changes.
(function(root){
 function parsePcm(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength<44||bytes.byteLength>12*1024*1024)throw Error('Invalid preview size');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tag=(p,s)=>[...s].every((c,i)=>d.getUint8(p+i)===c.charCodeAt(0));
  if(!tag(0,'RIFF')||!tag(8,'WAVE')||d.getUint32(4,true)+8!==d.byteLength)throw Error('Invalid RIFF preview');
  let fmt,offset,length;
  for(let p=12;p<d.byteLength;){
   if(p+8>d.byteLength)throw Error('Truncated preview chunk');
   const n=d.getUint32(p+4,true),start=p+8,end=start+n+(n&1);
   if(end>d.byteLength)throw Error('Invalid preview chunk');
   if(tag(p,'fmt ')){
    if(fmt||n<16||d.getUint16(start,true)!==1||d.getUint16(start+14,true)!==16)throw Error('PCM16 preview required');
    const channels=d.getUint16(start+2,true),rate=d.getUint32(start+4,true);
    if(![1,2].includes(channels)||![44100,48000,96000].includes(rate)||d.getUint16(start+12,true)!==channels*2||d.getUint32(start+8,true)!==rate*channels*2)throw Error('Invalid preview format');
    fmt={channels,rate};
   }else if(tag(p,'data')){if(offset!==undefined)throw Error('Duplicate preview data');offset=start;length=n;}
   p=end;
  }
  if(!fmt||offset===undefined||!length||length%(fmt.channels*2)||length/(fmt.channels*2)>30*fmt.rate)throw Error('Invalid preview data');
  const frames=length/(fmt.channels*2),planes=Array.from({length:fmt.channels},()=>new Float32Array(frames));let sum=0;
  for(let i=0;i<frames;i++)for(let c=0;c<fmt.channels;c++){const x=d.getInt16(offset+(i*fmt.channels+c)*2,true)/32768;planes[c][i]=x;sum+=x*x;}
  return {...fmt,frames,planes,rms:Math.sqrt(sum/(frames*fmt.channels))};
 }
 function prepare(dryBytes,wetBytes){
  const dry=parsePcm(dryBytes),wet=parsePcm(wetBytes);
  if(dry.rate!==wet.rate||dry.channels!==wet.channels||dry.frames!==wet.frames)throw Error('Preview pair format mismatch');
  const available=dry.rms>1e-9&&wet.rms>1e-9,target=Math.min(dry.rms,wet.rms);
  return {dry,wet,available,scales:available?[target/dry.rms,target/wet.rms]:[1,1]};
 }
 const fadeSeconds=.010;
 function nodes(context,pair,matched,side,when){
  if(!['dry','wet'].includes(side))throw Error('Invalid monitor side');
  const sources=[],gains=[],scales=matched&&pair.available?pair.scales:[1,1];
  for(const [i,name] of ['dry','wet'].entries()){
   const p=pair[name],b=context.createBuffer(p.channels,p.frames,p.rate);
   p.planes.forEach((plane,c)=>b.copyToChannel(plane,c));
   const source=context.createBufferSource(),gain=context.createGain();source.buffer=b;
   gain.gain.setValueAtTime(side===name?scales[i]:0,when);source.connect(gain).connect(context.destination);
   sources.push(source);gains.push(gain);
  }
  sources.forEach(source=>source.start(when));
  let current=side,busyUntil=when;
  return {sources,switchTo(next,t){
   if(!['dry','wet'].includes(next)||next===current||t<busyUntil)return false;
   for(const [i,name] of ['dry','wet'].entries()){
    const param=gains[i].gain;param.setValueAtTime(current===name?scales[i]:0,t);param.linearRampToValueAtTime(next===name?scales[i]:0,t+fadeSeconds);
   }
   current=next;busyUntil=t+fadeSeconds;return true;
  },stop(){for(const source of sources){try{source.stop();}catch{}source.disconnect();}gains.forEach(g=>g.disconnect());}};
 }
 const api=Object.freeze({parsePcm,prepare,nodes,fadeSeconds});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChipdipPreviewAB=api;
})(typeof globalThis==='object'?globalThis:this);
