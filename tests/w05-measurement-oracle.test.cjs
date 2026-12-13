'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {analyzePreview}=require('../apps/desktop/preview-analysis.js');
const near=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify({actual:a,expected:b,tol}));
// Independent O(N*K) reference: no shared FFT implementation or bit reversal.
function direct(samples,n,k){
 let re=0,im=0,gain=0;
 for(let i=0;i<samples.length;i++){
  const w=samples.length<3?1:(1-Math.cos(2*Math.PI*i/samples.length))/2;
  const phase=2*Math.PI*k*i/n;
  re+=samples[i]*w*Math.cos(phase);im-=samples[i]*w*Math.sin(phase);gain+=w;
 }
 return Math.hypot(re,im)*(k===0||k===n/2?1:2)/gain;
}
test('DC and Nyquist are not doubled; bin-centered harmonics retain amplitude',()=>{
 const n=256,rate=48000;
 const a=analyzePreview({rate,planes:[Float64Array.from({length:n},(_,i)=>.15+.2*(-1)**i+.3*Math.sin(2*Math.PI*11*i/n)+.1*Math.sin(2*Math.PI*33*i/n))]},{fftSize:n});
 const s=a.channels[0].spectrum;
 for(const [k,v] of [[0,.15],[11,.3],[33,.1],[128,.2]]){near(s[k].amplitude,v);near(s[k].hz,k*rate/n);}
 near(a.channels[0].rms,Math.sqrt(.15**2+.2**2+(.3**2+.1**2)/2));
});
test('off-bin, short windows, and selected offsets agree with direct DFT',()=>{
 for(const len of [1,2,33,256]){
  const n=256,offset=7,rate=44100;
  const p=Float64Array.from({length:len+offset},(_,i)=>.4*Math.cos(i*.31)+.07*Math.sin(i*.21));
  const r=analyzePreview({rate,planes:[p]},{fftSize:n,offset,buckets:16});
  for(let k=0;k<=n/2;k++)near(r.channels[0].spectrum[k].amplitude,direct(p.subarray(offset),n,k));
  assert.equal(r.channels[0].wave[0].start,0);assert.equal(r.channels[0].wave.at(-1).end,p.length);
 }
});
test('impulse spectrum and stereo null energy are physically meaningful',()=>{
 const n=256,rate=96000,p=new Float64Array(n);p[n/2]=.5;
 const r=analyzePreview({rate,planes:[p,new Float64Array(n)]},{fftSize:n});
 near(r.channels[0].peak,.5);near(r.channels[0].rms,.5/Math.sqrt(n));assert.equal(r.correlation,null);
 for(let k=0;k<=n/2;k++)near(r.channels[0].spectrum[k].amplitude,direct(p,n,k));
 assert.ok(r.channels[1].spectrum.every(b=>b.amplitude===0&&b.dbfs===null));
});
