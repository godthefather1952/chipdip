'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {normalize,registry,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {plan,exportSource}=require('../packages/export-engine/clap.cjs'),{vstPlan,exportVst3}=require('../packages/export-engine/vst3.cjs'),{auPlan,exportAuv2}=require('../packages/export-engine/auv2.cjs'),{exportSource:standalone}=require('../packages/export-engine/standalone.cjs'),{layoutPlan}=require('../packages/export-engine/layout.cjs');
const ids=require('./fixtures/bc09/eq-ids.json'),kinds=[...new Set(ids.map(x=>x.moduleId.slice(3)))];
const old={version:2,name:'EQ migration',toneHz:440,inputDb:-18,modules:kinds.map(kind=>({id:'eq-'+kind,kind,parameters:{value:1000,mix:.6}}))};
test('V2 default migration, range checks and frozen additional IDs for every format',async()=>{
 const p=normalize(old);
 for(const m of p.modules){assert.equal(m.parameters.q,Math.SQRT1_2);if('gain' in m.parameters)assert.equal(m.parameters.gain,0);m.parameters.q=2.5;if('gain' in m.parameters)m.parameters.gain=-9;}
 for(const [format,fn] of [['clap',plan],['standalone',plan],['vst3',vstPlan],['auv2',(p,id)=>auPlan(p,id,'ChDp','E001')]]){
  const a=fn(p,'com.chipdip.eq.test'),b=fn({...p,modules:[...p.modules].reverse()},'com.chipdip.eq.test');
  assert.equal(a.params.length,21);assert.equal(layoutPlan(a).controls.length,21);
  for(const row of ids){const x=a.params.find(q=>q.moduleId===row.moduleId&&q.key===row.key);assert.equal(x.id,row[format]);assert.equal(x.defaultValue,row.key==='gain'?-9:2.5);assert.equal(b.params.find(q=>q.moduleId===row.moduleId&&q.key===row.key).id,x.id);}
  assert.equal(parameterIds(p,format).length,21);
 }
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-eq-'));
 try{for(const [format,fn] of [['clap',exportSource],['standalone',standalone],['vst3',exportVst3],['auv2',(p,id,d)=>exportAuv2(p,id,'ChDp','E001',d)]]){
  const dest=path.join(root,format);await fn(p,'com.chipdip.eq.test',dest);
  const header=await fs.readFile(path.join(dest,'generated_project.hpp'),'utf8');assert.match(header,/extendedState=true/);
  const manifest=JSON.parse(await fs.readFile(path.join(dest,format==='auv2'?'manifest-auv2.json':'manifest.json'),'utf8'));assert.deepEqual(manifest.project,p);assert.equal(manifest.params.length,21);
 }}finally{await fs.rm(root,{recursive:true,force:true});}
 for(const [key,value] of [['q',0],['q',NaN],['gain',19],['gain',-19]]){const bad=structuredClone(p);bad.modules[0].parameters[key]=value;assert.throws(()=>normalize(bad));}
 const bad=structuredClone(p);bad.modules.at(-1).parameters.gain=1;assert.throws(()=>normalize(bad));
 const control={moduleId:p.modules[0].id,key:'q',type:'knob',label:'Q',x:0,y:0};const layout={version:2,width:320,height:240,background:'#202020',accent:'#ffff00',controls:[control]};assert.equal(normalize({...p,layout}).layout.controls[0].key,'q');assert.throws(()=>normalize({...p,layout:{...layout,controls:[{...control,moduleId:p.modules.at(-1).id,key:'gain'}]}}));
});

test('16 full EQ stages export 64 bounded controls without ID collisions',()=>{const p={...old,modules:Array.from({length:16},(_,i)=>({id:'full-eq-'+i,kind:'parametric_bell',parameters:{value:1000,mix:1,gain:0,q:Math.SQRT1_2}}))};for(const fn of [plan,vstPlan]){const a=fn(p,'com.chipdip.eq.capacity');assert.equal(a.params.length,64);assert.equal(layoutPlan(a).controls.length,64);}});
