'use strict';
// Analysis of decoded local PCM; no live callback, file access or provider.
(function(root){
const RATES=[44100,48000,88200,96000,176400,192000];
const db=x=>x===0?null:20*Math.log10(x);
function analyzePreview({rate,planes,format=1},{buckets=256,fftSize=4096,offset=0}={}){
 if(!RATES.includes(rate)||!Array.isArray(planes)||![1,2].includes(planes.length)||!Number.isInteger(buckets)||buckets<1||buckets>1024||![256,512,1024,2048,4096].includes(fftSize))throw Error('Invalid analysis configuration');
 const frames=planes[0]?.length;
 if(!Number.isInteger(frames)||frames<1||frames>rate*120||frames*planes.length*4>128*1024*1024||planes.some(p=>!(p instanceof Float32Array)&&!(p instanceof Float64Array)||p.length!==frames)||!Number.isInteger(offset)||offset<0||offset>=frames)throw Error('Invalid PCM planes or offset');
 const count=Math.min(buckets,frames);let cross=0,energyL=0,energyR=0;
 const channels=planes.map((samples,ch)=>{
  let peak=0,sum=0,fullScaleSamples=0;const wave=[];
  for(let b=0;b<count;b++){
   const start=Math.floor(b*frames/count),end=Math.floor((b+1)*frames/count);let min=Infinity,max=-Infinity;
   for(let i=start;i<end;i++){
    const x=samples[i];if(!Number.isFinite(x)||Math.abs(x)>1)throw Error('Invalid normalized PCM sample');
    min=Math.min(min,x);max=Math.max(max,x);peak=Math.max(peak,Math.abs(x));sum+=x*x;if(x<=-1||x>=(format===3?1:32767/32768))fullScaleSamples++;
    if(ch===1){cross+=planes[0][i]*x;energyL+=planes[0][i]**2;energyR+=x*x;}
   }
   wave.push({start,end,min,max});
  }
  const rms=Math.sqrt(sum/frames),n=Math.min(fftSize,frames-offset),re=new Float64Array(fftSize),im=new Float64Array(fftSize);let gain=0;
  for(let i=0;i<n;i++){const w=n<3?1:.5-.5*Math.cos(2*Math.PI*i/n);re[i]=samples[offset+i]*w;gain+=w;}
  for(let i=1,j=0;i<fftSize;i++){let bit=fftSize>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]];}
  for(let len=2;len<=fftSize;len*=2)for(let i=0;i<fftSize;i+=len)for(let j=0;j<len/2;j++){
   const a=-2*Math.PI*j/len,c=Math.cos(a),s=Math.sin(a),k=i+j,l=k+len/2,tr=c*re[l]-s*im[l],ti=s*re[l]+c*im[l];re[l]=re[k]-tr;im[l]=im[k]-ti;re[k]+=tr;im[k]+=ti;
  }
  const spectrum=Array.from({length:fftSize/2+1},(_,k)=>{const amplitude=Math.hypot(re[k],im[k])*(k===0||k===fftSize/2?1:2)/gain;return {hz:k*rate/fftSize,amplitude,dbfs:db(amplitude)};});
  return {peak,rms,peakDbfs:db(peak),rmsDbfs:db(rms),fullScaleSamples,wave,spectrum};
 });
 return {rate,frames,offset,fftSize,channels,correlation:planes.length===2&&energyL>0&&energyR>0?Math.max(-1,Math.min(1,cross/Math.sqrt(energyL*energyR))):null,limitations:['Sample peak, not true peak. RMS, not LUFS.','Hann-windowed one-sided amplitude spectrum at the selected offset; no continuous spectrogram or live device.']};
}
const api=Object.freeze({analyzePreview});if(typeof module==='object'&&module.exports)module.exports=api;else root.ChipdipPreviewAnalysis=api;
})(globalThis);
