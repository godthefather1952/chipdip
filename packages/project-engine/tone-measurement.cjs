'use strict';
// Explicit coherent-tone test fixtures only; arbitrary music is not a transfer-function measurement.
function toneMetrics(plane,{rate,fundamentalHz,offset=0,frames=plane?.length-offset,harmonics=5}={}){
 if(!(plane instanceof Float32Array||plane instanceof Float64Array)||![44100,48000,88200,96000,176400,192000].includes(rate)||!Number.isInteger(offset)||!Number.isInteger(frames)||offset<0||frames<32||frames>65536||offset+frames>plane.length||!Number.isFinite(fundamentalHz)||fundamentalHz<=0||!Number.isInteger(harmonics)||harmonics<2||harmonics>16||fundamentalHz*harmonics>=rate/2)throw Error('Invalid coherent-tone measurement');
 const cycles=fundamentalHz*frames/rate;
 if(Math.abs(cycles-Math.round(cycles))>1e-8||cycles<1)throw Error('Measurement requires an integer number of tone cycles');
 let sum=0,dc=0;for(let i=0;i<frames;i++){const x=plane[offset+i];if(!Number.isFinite(x)||Math.abs(x)>1)throw Error('Invalid normalized PCM');sum+=x*x;dc+=x;}
 const amplitudes=[];
 for(let h=1;h<=harmonics;h++){let re=0,im=0;for(let i=0;i<frames;i++){const a=2*Math.PI*cycles*h*i/frames,x=plane[offset+i];re+=x*Math.cos(a);im+=x*Math.sin(a);}amplitudes.push(2*Math.hypot(re,im)/frames);}
 const fundamental=amplitudes[0],harmonicRms=Math.hypot(...amplitudes.slice(1))/Math.SQRT2;
 return {rate,frames,fundamentalHz,fundamental,amplitudes,dc:dc/frames,rms:Math.sqrt(sum/frames),thd:fundamental>1e-8?harmonicRms/(fundamental/Math.SQRT2):null};
}
function transferAtTone(dry,wet,options){
 const a=toneMetrics(dry,options),b=toneMetrics(wet,options);
 return {hz:a.fundamentalHz,gainDb:a.fundamental>1e-8&&b.fundamental>1e-8?20*Math.log10(b.fundamental/a.fundamental):null,dry:a,wet:b};
}
module.exports={toneMetrics,transferAtTone};
