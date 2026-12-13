'use strict';
// Owned synthetic fixtures only. No external reference execution or upload.
const MIN_DB=-36,MAX_DB=12,MAX_FRAMES=192000;
function fitOwnedGain({fit,evaluate}){
 const inspect=(set)=>{
  if(!set||typeof set.family!=='string'||!/^[a-z0-9_-]{1,64}$/.test(set.family)||!(set.input instanceof Float64Array)||!(set.reference instanceof Float64Array)||set.input.length!==set.reference.length||set.input.length<32||set.input.length>MAX_FRAMES)throw Error('Invalid owned fixture');
  let xx=0,xy=0,yy=0;
  for(let i=0;i<set.input.length;i++){const x=set.input[i],y=set.reference[i];if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>=1||Math.abs(y)>=1)throw Error('Nonfinite or clipped fixture');xx+=x*x;xy+=x*y;yy+=y*y;}
  if(xx/set.input.length<1e-12||yy/set.input.length<1e-12)throw Error('Silent fixture');return {xx,xy,yy};
 };
 const a=inspect(fit),b=inspect(evaluate);if(fit.family===evaluate.family||fit.input===evaluate.input||fit.reference===evaluate.reference)throw Error('Fit and evaluation fixtures must be independent');
 const unconstrained=a.xy/a.xx;if(!(unconstrained>0))throw Error('Positive scalar gain cannot fit this reference');
 const gainDb=Math.max(MIN_DB,Math.min(MAX_DB,20*Math.log10(unconstrained))),gain=10**(gainDb/20);
 const metric=(set,g)=>{let e=0,y2=0;for(let i=0;i<set.input.length;i++){e+=(g*set.input[i]-set.reference[i])**2;y2+=set.reference[i]**2;}return Math.sqrt(e/y2);};
 return {gainDb,gain,fitFamily:fit.family,evaluationFamily:evaluate.family,fitRelativeRmsError:metric(fit,gain),baselineRelativeRmsError:metric(evaluate,1),heldOutRelativeRmsError:metric(evaluate,gain),recipe:{kind:'gain',parameters:{value:gainDb,mix:1}},limitations:['Synthetic fixture only; caller-supplied family labels do not prove provenance or absence of dataset leakage.','Linear positive scalar only; no latency, nonlinear, pitch or dynamic fitting.']};
}
module.exports={fitOwnedGain};
