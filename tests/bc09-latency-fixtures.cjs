'use strict';
const base={version:2,name:'Latency impulse',toneHz:440,inputDb:-18};
const limiter=i=>({id:'latency-'+i,kind:'lookahead_limiter',parameters:{value:-12,mix:1,release:100}});
const latency={p:{...base,modules:[limiter(0),limiter(1)]},id:'latency',subtype:'D001',probe:'latency'};
const capacity={p:{...base,name:'Capacity 96',modules:Array.from({length:16},(_,i)=>({id:'capacity-'+i,kind:'studio_compressor',parameters:{value:-18,mix:1,ratio:4,attack:10,release:100,makeup:0}}))},id:'capacity',subtype:'D002',probe:'capacity'};
module.exports=[latency,capacity];
