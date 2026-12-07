'use strict';
// Independent serialization of the documented V1-V4 record ABI. Never use the native reader/writer as the oracle.
const fs=require('node:fs/promises'),path=require('node:path');
const {registry}=require('../packages/project-engine/module-registry.cjs');
const kinds=['studio_compressor','lookahead_limiter','studio_gate','downward_expander'];
const base={version:2,name:'V4 migration',toneHz:440,inputDb:-18};
const mod=(id,kind,parameters)=>({id,kind,parameters});
const added=kinds.map(kind=>mod('v4-'+kind,kind,{...Object.fromEntries(Object.entries(registry[kind].parameters).map(([k,v])=>[k,v.default])),mix:1}));
const gain=mod('v4-legacy-gain','gain',{value:3,mix:1});
const bell=mod('v4-legacy-bell','parametric_bell',{value:1000,mix:1,gain:0,q:1.5});
const entries=[{p:{...base,modules:[gain,...added]},id:'v4legacy',subtype:'D003',probe:'v4state',versions:[1,2,4]},
 {p:{...base,name:'V4 EQ migration',modules:[gain,bell,...added]},id:'v4eq',subtype:'D004',probe:'v4state',versions:[3,4]}];
function plain(q,version){
 if(q.kind==='gain')return q.key==='value'?-12:version===1?1:.5;
 if(q.kind==='parametric_bell')return ({value:1000,mix:1,gain:6,q:2.5})[q.key];
 if(version!==4)return q.key==='mix'?0:registry[q.kind].parameters[q.key].default;
 return ({studio_compressor:{value:-30,mix:1,ratio:1,attack:3,release:80,makeup:6},lookahead_limiter:{value:-8,mix:0,release:17},studio_gate:{value:-55,mix:0,attack:4,release:70,range:42},downward_expander:{value:-42,mix:0,ratio:3,attack:5,release:75,range:35}})[q.kind][q.key];
}
function encode(version,format,rows){const marker={clap:0x504443,vst3:0x564443,auv2:0x564443,standalone:0x534443}[format];const b=Buffer.alloc(8+12*rows.length);b.writeUInt32LE(((0x30+version)<<24)|marker);b.writeUInt32LE(rows.length,4);rows.forEach(([id,v],i)=>{b.writeUInt32LE(id,8+12*i);b.writeDoubleLE(v,12+12*i);});return b;}
function fixture(entry,params,format,version){
 const normalized=format==='vst3'||format==='auv2',hostBypass=normalized?0x7fffffff:format==='clap'&&version===4?0xfffffffe:null;
 const include=q=>version===4||(!kinds.includes(q.kind)&&(version===3||version===2&&['value','mix'].includes(q.key)||version===1&&q.key==='value'));
 const controls=params.map(q=>({...q,expected:plain(q,version)}));
 const records=controls.filter(include).map(q=>[q.id,normalized?(q.expected-q.min)/(q.max-q.min):q.expected]);if(hostBypass!==null)records.push([hostBypass,0]);
 const scale=(version===1?10**(-12/20):.5+.5*10**(-12/20))*(entry.id==='v4eq'?10**(6/20):1)*(version===4?10**(6/20):1);
 const missing=controls.find(q=>q.kind==='studio_compressor'&&q.key==='ratio').id;
 return {bytes:encode(version,format,records),controls,scale,missing,version};
}
async function writeFixtures(folder,entry,params,format){const historical=format==='standalone'?null:await require('./bc09-historical-fixtures.cjs').loadHistorical();if(!historical&&format!=='standalone')console.log('SCRATCH ONLY: historical capture pending; independent synthetic state test remains active');for(const version of entry.versions){const x=fixture(entry,params,format,version),stem=path.join(folder,'state-v'+version);const captured=version<4&&historical?historical.get(version+'-'+format):null;if(captured&&format!=='auv2'){require('node:assert/strict')(captured.bytes.equals(x.bytes),'historical native state differs from independent ABI fixture');await fs.writeFile(stem+'.state',captured.bytes);}else await fs.writeFile(stem+'.state',x.bytes);if(captured&&format==='auv2'){require('node:assert/strict').equal(require('node:crypto').createHash('sha256').update(x.bytes).digest('hex'),captured.row.processorSha256);await fs.writeFile(stem+'.historical.plist',captured.bytes);}await fs.writeFile(stem+'.txt',[version+' '+x.controls.length+' '+x.scale+' '+x.missing+' '+Number(entry.id==='v4eq'),...x.controls.map(q=>[q.id,q.min,q.max,q.expected].join(' '))].join('\n')+'\n');}}
module.exports={entries,fixture,writeFixtures};
