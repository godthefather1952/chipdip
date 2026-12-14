'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const t=require('../apps/desktop/designer-tools.js');
const {validateLayout}=require('../packages/project-engine/layout.cjs');
const canvas={width:640,height:360};
const c=(x,y,extra={})=>({x,y,...extra});

test('grid snapping rounds to the configured step and validates grid size',()=>{
 assert.equal(t.snapToGrid(13,8),16);assert.equal(t.snapToGrid(11,8),8);assert.equal(t.snapToGrid(-3,8),0);assert.equal(t.snapToGrid(7.4,0),7);
 assert.equal(t.gridSize(16),16);assert.equal(t.gridSize('4'),4);
 for(const bad of [0,1,65,3.5,'x',null,undefined,NaN])assert.equal(t.gridSize(bad),8);
});

test('snapBox snaps to grid, clamps to the canvas and Alt bypasses snapping',()=>{
 const box={x:0,y:0,w:96,h:100};
 assert.deepEqual(t.snapBox(box,119.6,77,{canvas,guides:false}),{x:120,y:80,guides:[]});
 assert.deepEqual(t.snapBox(box,13,13,{canvas,grid:16,guides:false}),{x:16,y:16,guides:[]});
 assert.deepEqual(t.snapBox(box,13.4,13.6,{canvas,bypass:true}),{x:13,y:14,guides:[]});
 assert.deepEqual(t.snapBox(box,13.4,13.6,{canvas,snapGrid:false,guides:false}),{x:13,y:14,guides:[]});
 const far=t.snapBox(box,9999,-50,{canvas});assert.equal(far.x,640-96);assert.equal(far.y,0);
});

test('smart guides snap to other controls and the canvas centre and report guide lines',()=>{
 const box={x:0,y:0,w:96,h:100},others=[c(200,40)];
 // Left edge within threshold of other's left edge (200) wins over the 8 px grid (which would give 208 or 200).
 const a=t.snapBox(box,203,150,{canvas,others,grid:8});assert.equal(a.x,200);assert.ok(a.guides.some(g=>g.axis==='x'&&g.at===200));
 // Top aligns to other's bottom edge (140).
 const b=t.snapBox(box,400,137,{canvas,others,grid:8});assert.equal(b.y,140);assert.ok(b.guides.some(g=>g.axis==='y'&&g.at===140));
 // Centre of box to canvas centre (320): x+48=320 → x=272, from an off-grid 275.
 const d=t.snapBox(box,275,250,{canvas,others:[],grid:8});assert.equal(d.x,272);assert.ok(d.guides.some(g=>g.axis==='x'&&g.at===320));
 // Guides disabled → plain grid.
 assert.equal(t.snapBox(box,275,250,{canvas,guides:false,grid:8}).x,272);
 assert.equal(t.snapBox(box,277,250,{canvas,guides:false,grid:8}).x,280);
 assert.equal(t.snapBox(box,277,250,{canvas,grid:8}).x,272);
 // Nothing within threshold → grid.
 assert.equal(t.snapBox(box,58,250,{canvas,others,grid:8}).x,56);
 // Right edge (196) within threshold of the other's left edge (200).
 assert.equal(t.snapBox(box,100,250,{canvas,others,grid:8}).x,104);
});

test('align uses the selection bounds and stays on canvas',()=>{
 const items=[c(10,20),c(200,60),c(100,5)];
 assert.deepEqual(t.align(items,'left',canvas).map(p=>p.x),[10,10,10]);
 assert.deepEqual(t.align(items,'right',canvas).map(p=>p.x),[200,200,200]);
 assert.deepEqual(t.align(items,'center',canvas).map(p=>p.x),[105,105,105]);
 assert.deepEqual(t.align(items,'top',canvas).map(p=>p.y),[5,5,5]);
 assert.deepEqual(t.align(items,'bottom',canvas).map(p=>p.y),[60,60,60]);
 assert.deepEqual(t.align(items,'middle',canvas).map(p=>p.y),[33,33,33]);
 assert.deepEqual(t.align(items,'left',canvas).map(p=>p.y),[20,60,5],'other axis untouched');
 assert.deepEqual(t.align([c(3,4)],'left',canvas),[{x:3,y:4}],'single item is a no-op');
 assert.throws(()=>t.align(items,'diagonal',canvas),/alignment/);
});

test('distribute gives equal gaps, keeps outer items and ignores selection order',()=>{
 const h=t.distribute([c(400,0),c(0,0),c(100,0)],'horizontal',canvas);
 assert.deepEqual(h.map(p=>p.x),[400,0,200]);
 const v=t.distribute([c(0,0),c(0,250),c(0,30),c(0,40)],'vertical',{width:640,height:400});
 assert.deepEqual(v.map(p=>p.y),[0,250,83,167]);
 assert.deepEqual(t.distribute([c(1,2),c(3,4)],'horizontal',canvas),[{x:1,y:2},{x:3,y:4}]);
 assert.throws(()=>t.distribute([],'sideways',canvas),/axis/);
 // Overlapping controls still produce integer, on-canvas positions.
 for(const p of t.distribute([c(0,0),c(10,0),c(20,0)],'horizontal',canvas))assert.ok(t.validPosition(p,canvas));
});

test('moveGroup nudges preserving relative layout and never leaves the canvas',()=>{
 const items=[c(0,10),c(50,200)];
 assert.deepEqual(t.moveGroup(items,1,0,canvas),[{x:1,y:10},{x:51,y:200}]);
 assert.deepEqual(t.moveGroup(items,-8,0,canvas),[{x:0,y:10},{x:50,y:200}],'clamped at left edge');
 assert.deepEqual(t.moveGroup(items,0,999,canvas),[{x:0,y:70},{x:50,y:260}],'whole group stops at bottom edge');
 assert.deepEqual(t.moveGroup([],1,1,canvas),[]);
});

test('marquee hit testing selects intersecting controls in any drag direction',()=>{
 const items=[c(0,0),c(200,0),c(400,200)];
 assert.deepEqual(t.hitTest(t.marquee({x:250,y:150},{x:90,y:50}),items),[0,1]);
 assert.deepEqual(t.hitTest(t.marquee({x:300,y:100},{x:310,y:110}),items),[]);
 assert.deepEqual(t.hitTest(t.marquee({x:0,y:0},{x:640,y:360}),items),[0,1,2]);
});

test('planCopies gives unique bindings, prefers the same module and reports exhaustion',()=>{
 const free=[{binding:'["g","mix"]',moduleId:'g',key:'mix',label:'Gain · Wet mix'},{binding:'["l","value"]',moduleId:'l',key:'value',label:'Low-pass'},{binding:'["l","mix"]',moduleId:'l',key:'mix',label:'Low-pass · Wet mix'}];
 const used=['["g","value"]','["l","value"]'].slice(0,1);
 const src={binding:'["g","value"]',moduleId:'g',key:'value',type:'slider',label:'Out',x:600,y:300};
 const r=t.planCopies([src,src,src,src],{free,used,canvas,offset:16});
 assert.equal(r.created.length,3);assert.equal(r.skipped.length,1);assert.equal(r.skipped[0].reason,'no-free-parameter');
 assert.equal(r.created[0].binding,'["g","mix"]','same module first');
 const all=[...used,...r.created.map(x=>x.binding)];assert.equal(new Set(all).size,all.length,'bindings unique');
 for(const x of r.created){assert.equal(x.type,'slider');assert.equal(x.kept,false);assert.ok(t.validPosition(x,canvas));}
 assert.equal(r.created[0].label,'Gain · Wet mix','rebound copy takes the new parameter label');
 assert.deepEqual([r.created[0].x,r.created[0].y],[640-96,360-100],'offset clamped to canvas');
 // Paste after the source was removed keeps the original binding, label and position.
 const kept=t.planCopies([{...src,binding:'["l","value"]',moduleId:'l',label:'Tone',x:24,y:32}],{free,used,canvas,offset:16});
 assert.deepEqual(kept.created[0],{binding:'["l","value"]',moduleId:'l',key:'value',type:'slider',label:'Tone',kept:true,x:24,y:32});
 // Control limit is respected.
 const lim=t.planCopies([src,src],{free,used,canvas,offset:16,limit:2,count:1});
 assert.equal(lim.created.length,1);assert.equal(lim.skipped[0].reason,'limit');
});

test('editor results remain valid saved layouts for the existing validator',()=>{
 const modules=[{id:'g',kind:'gain'},{id:'l',kind:'lowpass'},{id:'h',kind:'highpass'}];
 const layout={version:2,width:640,height:360,background:'#202024',accent:'#dcef48',controls:[
  {moduleId:'g',key:'value',type:'knob',label:'Gain',x:3,y:7},{moduleId:'l',key:'value',type:'knob',label:'LP',x:301,y:150},{moduleId:'h',key:'value',type:'slider',label:'HP',x:530,y:250}]};
 const steps=[items=>t.align(items,'bottom',layout),items=>t.distribute(items,'horizontal',layout),items=>t.moveGroup(items,999,999,layout),items=>t.align(items,'center',layout)];
 for(const step of steps){const pos=step(layout.controls);layout.controls.forEach((x,i)=>Object.assign(x,pos[i]));assert.doesNotThrow(()=>validateLayout(layout,modules));}
 const free=[{binding:'["g","mix"]',moduleId:'g',key:'mix',label:'Gain (dB) · Wet mix'}];
 const plan=t.planCopies([{binding:'["g","value"]',...layout.controls[0]}],{free,used:layout.controls.map(x=>JSON.stringify([x.moduleId,x.key])),canvas:layout,offset:16});
 for(const n of plan.created)layout.controls.push({moduleId:n.moduleId,key:n.key,type:n.type,label:n.label,x:n.x,y:n.y});
 assert.equal(validateLayout(layout,modules).controls.length,4);
 // A duplicate that kept the same binding would be rejected by the model, which is why planCopies rebinds.
 assert.throws(()=>validateLayout({...layout,controls:[...layout.controls,{...layout.controls[0]}]},modules),/control/);
});

test('exact smart-guide alignment cannot be replaced by a less accurate nearby guide',()=>{
 const box={x:0,y:0,w:96,h:100},r=t.snapBox(box,200,40,{canvas,others:[c(200,40),c(203,44)],grid:8});
 assert.equal(r.x,200);assert.equal(r.y,40);assert.ok(r.guides.some(g=>g.axis==='x'&&g.at===200));
});
