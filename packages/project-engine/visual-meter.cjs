'use strict';
// AL.01: calibrated offline mono/stereo block meters and radix-2 spectrum.
// Never called in the native audio callback; no live telemetry claim.
function measureVisualBlock(channels,sampleRate){
 if(!Array.isArray(channels)||channels.length<1||channels.length>2||![44100,48000,88200,96000,192000,384000,768000].includes(sampleRate))throw Error('Invalid meter configuration');
 const n=channels[0]?.length;if(!Number.isInteger(n)||n<128||n>4096||(n&(n-1)))throw Error('Invalid meter window');
 return {sampleRate,frames:n,binHz:sampleRate/n,channels:channels.map(a=>{
  if(!(a instanceof Float64Array)||a.buffer instanceof SharedArrayBuffer||a.length!==n)throw Error('Invalid meter samples');
  let peak=0,energy=0;const re=new Float64Array(n),im=new Float64Array(n);
  for(let i=0,j=0;i<n;i++){const v=a[i];if(!Number.isFinite(v)||Math.abs(v)>16)throw Error('Invalid meter sample');peak=Math.max(peak,Math.abs(v));energy+=v*v;re[j]=v;let bit=n>>1;while(bit&&(j&bit)){j^=bit;bit>>=1;}j^=bit;}
  for(let len=2;len<=n;len*=2)for(let i=0;i<n;i+=len)for(let j=0;j<len/2;j++){const a=-2*Math.PI*j/len,c=Math.cos(a),s=Math.sin(a),k=i+j,l=k+len/2,r=re[l]*c-im[l]*s,v=re[l]*s+im[l]*c;re[l]=re[k]-r;im[l]=im[k]-v;re[k]+=r;im[k]+=v;}
  const amplitudes=Array.from({length:n/2+1},(_,i)=>Math.hypot(re[i],im[i])*(i===0||i===n/2?1:2)/n);
  return {peak,rms:Math.sqrt(energy/n),peakDb:peak?20*Math.log10(peak):null,rmsDb:energy?10*Math.log10(energy/n):null,amplitudes};
 })};
}
module.exports={measureVisualBlock};
