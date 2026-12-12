'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {validateLayout,migrateLayoutV3,toLayoutV2,SIZE}=require('../packages/project-engine/layout.cjs');
const {normalize}=require('../packages/project-engine/module-registry.cjs');
const {validate}=require('../packages/project-engine/project.cjs');
const {plan,exportSource}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs');
const {layoutPlan,layoutHeader,layoutPreflight}=require('../packages/export-engine/layout.cjs');
const {editorXml}=require('../packages/export-engine/vstgui.cjs');
const tools=require('../apps/desktop/designer-tools.js'),editor=require('../apps/desktop/designer-editor.js');
const identity='com.chipdip.layout.v3';
const modules=[{id:'g1',kind:'gain',parameters:{value:-6,mix:1}},{id:'lp1',kind:'lowpass',parameters:{value:3000,mix:1}}];
const legacyLayout=()=>({version:2,width:720,height:400,background:'#202024',accent:'#dcef48',controls:[
 {moduleId:'lp1',key:'value',type:'knob',label:'Cutoff',x:120,y:80},{moduleId:'g1',key:'value',type:'slider',label:'Output Gain',x:220,y:80},
 {moduleId:'g1',key:'mix',type:'knob',label:'Mix',x:320,y:80},{moduleId:'lp1',key:'mix',type:'knob',label:'Tone mix',x:420,y:80}]});
const project=layout=>({version:2,name:'v3',toneHz:1000,inputDb:-18,modules:structuredClone(modules),layout});

test('v2 layouts migrate to v3 as explicit 96x100 boxes and back without loss',()=>{
 const v2=validateLayout(legacyLayout(),modules),v3=migrateLayoutV3(v2,modules);
 assert.equal(v3.version,3);assert.ok(v3.controls.every(c=>c.w===96&&c.h===100));
 assert.deepEqual(v3.controls.map(({w,h,...c})=>c),v2.controls,'geometry, order and bindings unchanged');
 assert.deepEqual(toLayoutV2(v3,modules),v2);assert.deepEqual(migrateLayoutV3(v3,modules),v3,'idempotent');
 // A v1 layout inside a V2 project migrates too (key defaults to value).
 const v1={...legacyLayout(),version:1,height:400,controls:legacyLayout().controls.slice(0,2).map(({key,...c})=>c)};
 assert.deepEqual(migrateLayoutV3(v1,modules).controls.map(c=>[c.key,c.w,c.h]),[['value',96,100],['value',96,100]]);
 // Resized or flagged layouts cannot be silently downgraded.
 for(const change of [c=>{c.w=120;},c=>{c.h=64;},c=>{c.hidden=true;},c=>{c.locked=true;}]){const l=structuredClone(v3);change(l.controls[0]);assert.throws(()=>toLayoutV2(l,modules),/cannot save as v2/);}
});

test('v3 sizes are validated per control type and must stay on the canvas',()=>{
 const v3=migrateLayoutV3(legacyLayout(),modules),at=(i,patch)=>{const l=structuredClone(v3);Object.assign(l.controls[i],patch);return l;};
 // knob = control 0, slider = control 1
 for(const ok of [{w:48,h:48},{w:400,h:300}])assert.doesNotThrow(()=>validateLayout(at(0,{...ok,x:0,y:0}),modules));
 for(const ok of [{w:24,h:64},{w:400,h:400}])assert.doesNotThrow(()=>validateLayout(at(1,{...ok,x:0,y:0}),modules));
 for(const bad of [{w:47},{h:47},{w:401},{h:401},{w:96.5},{w:'96'},{h:null}])assert.throws(()=>validateLayout(at(0,bad),modules),/size/,JSON.stringify(bad));
 for(const bad of [{w:23},{h:63},{h:801},{w:401}])assert.throws(()=>validateLayout(at(1,bad),modules),/size/,JSON.stringify(bad));
 assert.throws(()=>validateLayout(at(0,{x:700}),modules),/Invalid interface control/);
 assert.throws(()=>validateLayout(at(1,{y:0,h:401}),modules),/Invalid interface control/,'taller than the canvas');
 const missing=structuredClone(v3);delete missing.controls[0].w;assert.throws(()=>validateLayout(missing,modules),/control/);
 assert.throws(()=>validateLayout(at(0,{hidden:'yes'}),modules),/control/);assert.throws(()=>validateLayout(at(0,{extra:1}),modules),/control/);
 // w/h belong to v3 only; v3 belongs to V2 projects only.
 assert.throws(()=>validateLayout({...legacyLayout(),controls:[{...legacyLayout().controls[0],w:96,h:100}]},modules),/control/);
 assert.throws(()=>validate({version:1,name:'x',toneHz:1000,inputDb:-18,modules:[{id:'g1',kind:'gain',value:0}],layout:{...v3,controls:[]}}),/V1 layout/);
 // Flags are saved only when true.
 assert.deepEqual(Object.keys(validateLayout(at(0,{hidden:false,locked:true}),modules).controls[0]).sort(),['h','key','label','locked','moduleId','type','w','x','y']);
 assert.equal(normalize(project(at(0,{w:200,h:180,hidden:true}))).layout.controls[0].w,200);
 assert.deepEqual(SIZE,editor.SIZE,'editor limits mirror the project engine');
});

test('a migrated legacy layout exports byte-identical native and VSTGUI layout sources',()=>{
 const v2=project(legacyLayout()),v3=project(migrateLayoutV3(legacyLayout(),modules));
 for(const make of [plan,vstPlan])assert.equal(layoutHeader(make(v3,identity)),layoutHeader(make(v2,identity)));
 assert.equal(editorXml(vstPlan(v3,identity)),editorXml(vstPlan(v2,identity)));
 assert.match(layoutHeader(plan(v2,identity)),/,120,80,96,100,/);
 assert.match(editorXml(vstPlan(v2,identity)),/class="CKnob"[^>]*origin="139, 84" size="58, 58"/);
});

test('resized controls export their own size and scaled VSTGUI geometry',()=>{
 const l=migrateLayoutV3(legacyLayout(),modules);Object.assign(l.controls[0],{x:0,y:0,w:192,h:200});Object.assign(l.controls[1],{x:300,y:0,w:48,h:320});
 const p=vstPlan(project(l),identity),q=layoutPlan(p);
 assert.deepEqual(q.controls.slice(0,2).map(c=>[c.width,c.height]),[[192,200],[48,320]]);
 assert.match(layoutHeader(p),/,0,0,192,200,/);assert.match(layoutHeader(p),/,300,0,48,320,/);
 const xml=editorXml(p);
 assert.match(xml,/class="CKnob"[^>]*origin="38, 8" size="116, 116"/);
 assert.match(xml,/class="CSlider"[^>]*origin="319, 13" size="10, 211"/);
 assert.match(xml,/title="Output Gain" origin="300, 296" size="48, 20"/);
});

test('export preflight refuses undrawable sizes by name and never clamps',()=>{
 const l=migrateLayoutV3(legacyLayout(),modules),raw=structuredClone(l);raw.controls[0].w=20;raw.controls[1].h=900;
 const pre=layoutPreflight({layout:raw});
 assert.equal(pre.errors.length,2);assert.match(pre.errors[0],/"Cutoff" \(lp1\.value\) size 20×100 cannot be drawn natively/);assert.match(pre.errors[1],/"Output Gain".*slider: width 24–400, height 64–800/);
 // Even when handed an unvalidated project, layout generation stops at the preflight.
 const p=plan(project(l),identity);
 assert.throws(()=>layoutPlan({...p,project:{...p.project,layout:raw}}),/Export preflight failed: Control "Cutoff"/);
 assert.throws(()=>plan(project(raw),identity),/size/);
});

test('hidden controls are skipped with a preflight warning, never silently',async()=>{
 const l=migrateLayoutV3(legacyLayout(),modules);l.controls[2].hidden=true;l.controls[3].locked=true;
 const p=plan(project(l),identity),q=layoutPlan(p);
 assert.deepEqual(q.warnings,['Hidden control "Mix" (g1.mix) is not included in the exported interface.']);
 assert.deepEqual(q.controls.map(c=>c.label),['Cutoff','Output Gain','Tone mix'],'hidden control and its parameter are not drawn or re-added');
 assert.ok(!layoutHeader(p).includes('Mix"')&&!editorXml(vstPlan(project(l),identity)).includes('title="Mix"'));
 assert.deepEqual(layoutPreflight({layout:legacyLayout()}),{errors:[],warnings:[]});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-v3-'));
 try{await exportSource(project(l),identity,path.join(dir,'out'));const m=JSON.parse(await fs.readFile(path.join(dir,'out','manifest.json'),'utf8'));assert.deepEqual(m.preflightWarnings,q.warnings);}
 finally{await fs.rm(dir,{recursive:true,force:true});}
});

test('corner resize snaps moving edges to guides then grid, keeps the opposite corner and respects limits',()=>{
 const canvas={width:640,height:360},limits=SIZE.knob,orig={x:100,y:100,w:96,h:100};
 assert.deepEqual(tools.resizeBox(orig,'se',37,13,{canvas,limits,guides:false}),{x:100,y:100,w:132,h:116,guides:[]});
 const nw=tools.resizeBox(orig,'nw',-21,-30,{canvas,limits,guides:false});assert.deepEqual([nw.x+nw.w,nw.y+nw.h],[196,200],'opposite corner fixed');assert.deepEqual([nw.x,nw.y],[80,72]);
 const guided=tools.resizeBox(orig,'se',105,0,{canvas,limits,others:[{x:300,y:0,w:96,h:100}]});assert.equal(guided.x+guided.w,300);assert.ok(guided.guides.some(g=>g.axis==='x'&&g.at===300));
 assert.equal(tools.resizeBox(orig,'se',3.4,0,{canvas,limits,bypass:true}).w,99);
 assert.deepEqual(tools.resizeBox(orig,'se',-500,-500,{canvas,limits,guides:false}).w,48);
 const big=tools.resizeBox(orig,'se',2000,2000,{canvas,limits,guides:false});assert.deepEqual([big.w,big.h],[400,260],'max size and canvas edge');
 const west=tools.resizeBox(orig,'sw',-500,0,{canvas,limits,guides:false});assert.deepEqual([west.x,west.w],[0,196],'stays on canvas');
 assert.throws(()=>tools.resizeBox(orig,'n',0,0,{canvas,limits}),/corner/);
 const l=migrateLayoutV3(legacyLayout(),modules);Object.assign(l.controls[0],{x:big.x,y:big.y,w:big.w,h:big.h});assert.doesNotThrow(()=>validateLayout(l,modules));
});
