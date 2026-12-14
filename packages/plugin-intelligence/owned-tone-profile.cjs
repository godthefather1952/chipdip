'use strict';
// AF.01: measured steady-state amplitude and coherent harmonics of already captured owned audio.
const {createHash}=require('node:crypto');
function profileOwnedTone({input,output,sampleRate,fundamentalHz,harmonics=5}){
 if(!(input instanceof Float64Array)||!(output instanceof Float64Array)||input.buffer instanceof SharedArrayBuffer||output.buffer instanceof SharedArrayBuffer||input.length!==output.length||input.length<128||input.length>65536||![44100,48000,88200,96000,192000,384000,768000].includes(sampleRate)||!Number.isFinite(fundamentalHz)||fundamentalHz<=0||!Number.isInteger(harmonics)||harmonics<2||harmonics>16||fundamentalHz*harmonics>=sampleRate/2)throw Error('Invalid tone capture');
 const n=input.length,k=fundamentalHz*n/sampleRate;
 if(Math.abs(k-Math.round(k))>1e-8||k<1)throw Error('Coherent integer-cycle tone required');
 let ie=0,oe=0;const hash=createHash('sha256'),bytes=Buffer.alloc(8);
 for(const a of [input,output])for(const v of a){if(!Number.isFinite(v)||Math.abs(v)>=1)throw Error('Invalid or clipped tone');bytes.writeDoubleLE(v);hash.update(bytes);}
 for(let i=0;i<n;i++){ie+=input[i]**2;oe+=output[i]**2;}
 if(ie/n<1e-12||oe/n<1e-12)throw Error('Silent tone');
 function amplitude(a,h){let re=0,im=0;for(let i=0;i<n;i++){const angle=2*Math.PI*k*h*i/n;re+=a[i]*Math.cos(angle);im+=a[i]*Math.sin(angle);}return 2*Math.hypot(re,im)/n;}
 const fundamental=amplitude(output,1),inFund=amplitude(input,1);
 if(fundamental<1e-9||inFund<1e-9)throw Error('Missing fundamental');
 const harmonicAmplitudes=Array.from({length:harmonics-1},(_,i)=>amplitude(output,i+2));
 const inputHarmonics=Array.from({length:harmonics-1},(_,i)=>amplitude(input,i+2));
 return {version:1,frames:n,sampleRate,fundamentalHz,captureSha256:hash.digest('hex'),rmsGainDb:10*Math.log10(oe/ie),fundamentalGainDb:20*Math.log10(fundamental/inFund),harmonicAmplitudes,thdRatio:Math.hypot(...harmonicAmplitudes)/fundamental,inputThdRatio:Math.hypot(...inputHarmonics)/inFund,limitations:['Coherent steady-state mono fixture only; no transient, noise floor, external-host or source identity claim. THD is limited to the selected harmonics.']};
}
module.exports={profileOwnedTone};
