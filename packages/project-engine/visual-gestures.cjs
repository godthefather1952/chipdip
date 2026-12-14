'use strict';
// AK.01: normalized control geometry; no parameter writes or native widget claim.
function normalizedGesture({kind,x,y,steps=0}){
 if(!['horizontal-fader','vertical-fader','rotary','switch'].includes(kind)||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1||!Number.isInteger(steps)||steps<0||steps>1024)throw Error('Invalid gesture');
 let v;if(kind==='horizontal-fader')v=x;else if(kind==='vertical-fader')v=1-y;else if(kind==='switch'){if(steps!==1)throw Error('Switch requires binary parameter');v=x>=.5?1:0;}
 else{if(x===.5&&y===.5)throw Error('Undefined rotary angle');const a=Math.atan2(x-.5,.5-y)*180/Math.PI;v=Math.max(0,Math.min(1,(a+135)/270));}
 return steps?Math.round(v*steps)/steps:v;
}
module.exports={normalizedGesture};
