'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {registry,normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {validate}=require('../packages/project-engine/project.cjs');
const {plan,header,exportSource}=require('../packages/export-engine/clap.cjs'),{vstPlan,exportVst3}=require('../packages/export-engine/vst3.cjs'),{auPlan,exportAuv2}=require('../packages/export-engine/auv2.cjs'),{exportSource:standalone}=require('../packages/export-engine/standalone.cjs'),{layoutPlan}=require('../packages/export-engine/layout.cjs');
const batch=require('./bc09-batch1-vectors.cjs');
const defs=[['plate_reverb',.2,6,1.8],['room_reverb',.15,3,.7],['hall_reverb',.5,12,3.5]];
const make=(kind,value,extra={})=>({version:2,name:'A12 reverb',toneHz:440,inputDb:-18,modules:[{id:'reverb-fixture',kind,parameters:{value,...extra}}]});
test('A12 reserved append order, validated RT60/damping/mix and stable native bindings',()=>{
 assert.deepEqual(Object.keys(registry).slice(51,54),defs.map(x=>x[0]));assert.deepEqual(registry.ambience.parameters.value,{min:0,max:.75,default:.5,label:'Comb ambience (feedback)',step:.01,smoothingMs:5});
 for(const [kind,min,max,value] of defs){
  const spec=registry[kind].parameters;assert.deepEqual([spec.value.min,spec.value.max,spec.value.default,spec.value.smoothingMs],[min,max,value,5]);assert.deepEqual([spec.damping.min,spec.damping.max,spec.damping.default,spec.damping.smoothingMs],[0,1,.35,5]);
  const p=normalize(make(kind,value));assert.deepEqual(p.modules[0].parameters,{value,mix:1,damping:.35});assert.throws(()=>validate({...p,version:1,modules:[{id:'reverb-fixture',kind,value}]}));
  for(const d of [-.01,1.01,NaN,Infinity])assert.throws(()=>normalize(make(kind,value,{damping:d})));
  for(const d of [min-.01,max+.01,NaN,Infinity])assert.throws(()=>normalize(make(kind,d)));
  assert.equal(normalize(make(kind,value,{damping:0})).modules[0].parameters.damping,0);
  for(const [format,fn] of [['clap',plan],['standalone',plan],['vst3',vstPlan],['auv2',(p,id)=>auPlan(p,id,'ChDp','R007')]]){
   const q=fn(p,'com.chipdip.a12.fixture');assert.deepEqual(q.params.map(x=>x.key),['value','mix','damping']);
   const ids=parameterIds(p,format);for(const x of q.params)assert.equal(x.id,ids.find(y=>y.key===x.key).id);
   const raw=createHash('sha256').update('chipdip:param:v2:'+JSON.stringify(['reverb-fixture','damping'])).digest().readUInt32LE(0);
   assert.equal(q.params[2].id,format==='vst3'||format==='auv2'?raw&0x7fffffff:raw);
   assert.equal(q.params[0].unit,'s');assert.equal(q.params[2].unit,'ratio');assert.match(header(q),/extendedState=true/);assert.match(header(q),/,18,0\.35,false\}/);
   assert.equal(new Set(layoutPlan(q).controls.map(c=>c.paramId)).size,3);
  }
  const fixtures=batch.cases(kind);assert.equal(fixtures.length,20);assert.deepEqual([...new Set(fixtures.map(x=>x.rate))],[44100,48000,88200,96000,192000]);
  const row=fixtures[0];assert.deepEqual(batch.expected(row,0),[0,0]);assert(Number.isFinite(batch.expected(row,Math.floor(row.rate*.3))[0]));
 }
 assert.throws(()=>normalize(make('gain',0,{damping:.35})));
});
test('all four generated sources contain the exact shared reverb header',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-a12-')),p=make('hall_reverb',3.5,{damping:.8,mix:.4}),trusted=await fs.readFile(path.join(__dirname,'../native/src/catalog_reverb.hpp'));
 try{for(const [format,fn] of [['clap',exportSource],['standalone',standalone],['vst3',exportVst3],['auv2',(p,id,d)=>exportAuv2(p,id,'ChDp','R007',d)]]){
  const out=path.join(root,format);await fn(p,'com.chipdip.a12.fixture',out);assert.deepEqual(await fs.readFile(path.join(out,'catalog_reverb.hpp')),trusted);
  const h=await fs.readFile(path.join(out,'generated_project.hpp'),'utf8');assert.match(h,/extendedState=true/);assert.match(h,/,18,0\.35,false\}/);
 }}finally{await fs.rm(root,{recursive:true,force:true});}
});
