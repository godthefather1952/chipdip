'use strict';
// Pure, editor-only geometry helpers for the interface designer: grid snapping, smart guides,
// marquee hit testing, align/distribute, nudging and duplicate/paste planning.
// No DOM, IPC or I/O. Every returned position is an integer inside the canvas, so results stay
// ordinary layout coordinates accepted by packages/project-engine/layout.cjs.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChipdipDesignerTools=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const CONTROL_W=96,CONTROL_H=100,GRID_MIN=2,GRID_MAX=64,GUIDE_THRESHOLD=6;
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const isInt=v=>Number.isInteger(v);
 function gridSize(v,fallback=8){const n=Number(v);return Number.isInteger(n)&&n>=GRID_MIN&&n<=GRID_MAX?n:fallback;}
 function snapToGrid(v,step){return (step>0?Math.round(v/step)*step:Math.round(v))+0;}
 function rectOf(c){return {x:c.x,y:c.y,w:c.w??CONTROL_W,h:c.h??CONTROL_H};}
 function bounds(rects){
  if(!rects.length)return null;
  const x=Math.min(...rects.map(r=>r.x)),y=Math.min(...rects.map(r=>r.y));
  return {x,y,w:Math.max(...rects.map(r=>r.x+r.w))-x,h:Math.max(...rects.map(r=>r.y+r.h))-y};
 }
 // Lines of a box along one axis: start, centre, end.
 const lines=(start,size)=>[start,start+size/2,start+size];
 function bestSnap(start,size,targets,threshold){
  let best=null;
  for(const line of lines(start,size))for(const t of targets){const d=t-line;if(Math.abs(d)<=threshold&&(best===null||Math.abs(d)<Math.abs(best)))best=d;}
  return best;
 }
 // Target lines from the non-moving controls and the canvas (edges and centre).
 function guideTargets(others,canvas){
  const xs=[0,canvas.width/2,canvas.width],ys=[0,canvas.height/2,canvas.height];
  for(const o of others.map(rectOf)){xs.push(...lines(o.x,o.w));ys.push(...lines(o.y,o.h));}
  return {xs,ys};
 }
 function activeGuides(box,targets){
  const guides=[];
  for(const t of new Set(targets.xs))if(lines(box.x,box.w).some(l=>Math.abs(l-t)<.5))guides.push({axis:'x',at:t});
  for(const t of new Set(targets.ys))if(lines(box.y,box.h).some(l=>Math.abs(l-t)<.5))guides.push({axis:'y',at:t});
  return guides;
 }
 // Snap a moving group's bounding box whose unsnapped top-left is (x,y).
 // Smart guides win over the grid; `bypass` (Alt) disables both. The result keeps the box on canvas.
 function snapBox(box,x,y,{canvas,others=[],grid=8,snapGrid=true,guides=true,bypass=false,threshold=GUIDE_THRESHOLD}={}){
  const maxX=canvas.width-box.w,maxY=canvas.height-box.h;
  let nx=Math.round(x),ny=Math.round(y),targets={xs:[],ys:[]};
  if(!bypass){
   if(guides)targets=guideTargets(others,canvas);
   const dx=guides?bestSnap(x,box.w,targets.xs,threshold):null,dy=guides?bestSnap(y,box.h,targets.ys,threshold):null;
   nx=dx!==null?Math.round(x+dx):snapGrid?snapToGrid(x,grid):Math.round(x);
   ny=dy!==null?Math.round(y+dy):snapGrid?snapToGrid(y,grid):Math.round(y);
  }
  nx=clamp(nx,0,Math.max(0,maxX));ny=clamp(ny,0,Math.max(0,maxY));
  return {x:nx,y:ny,guides:bypass||!guides?[]:activeGuides({x:nx,y:ny,w:box.w,h:box.h},targets)};
 }
 // Move a group by (dx,dy) keeping relative positions; the whole group stays inside the canvas.
 function moveGroup(items,dx,dy,canvas){
  if(!items.length)return [];
  const b=bounds(items.map(rectOf));
  const ox=clamp(Math.round(dx),-b.x,canvas.width-b.x-b.w),oy=clamp(Math.round(dy),-b.y,canvas.height-b.y-b.h);
  return items.map(c=>({x:c.x+ox,y:c.y+oy}));
 }
 function intersects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
 function marquee(a,b){return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};}
 function hitTest(area,items){return items.map((c,i)=>intersects(area,rectOf(c))?i:-1).filter(i=>i>=0);}
 const ALIGN=['left','center','right','top','middle','bottom'];
 // Align to the selection's bounding box (Canva/Figma behaviour). Needs two or more items.
 function align(items,mode,canvas){
  if(!ALIGN.includes(mode))throw Error('Unknown alignment');
  const rects=items.map(rectOf);if(rects.length<2)return rects.map(r=>({x:r.x,y:r.y}));
  const b=bounds(rects);
  return rects.map(r=>{
   let {x,y}=r;
   if(mode==='left')x=b.x;else if(mode==='right')x=b.x+b.w-r.w;else if(mode==='center')x=Math.round(b.x+b.w/2-r.w/2);
   else if(mode==='top')y=b.y;else if(mode==='bottom')y=b.y+b.h-r.h;else y=Math.round(b.y+b.h/2-r.h/2);
   return {x:clamp(x,0,canvas.width-r.w),y:clamp(y,0,canvas.height-r.h)};
  });
 }
 // Equal gaps between items along an axis; the outermost two stay put. Needs three or more.
 function distribute(items,axis,canvas){
  if(axis!=='horizontal'&&axis!=='vertical')throw Error('Unknown distribution axis');
  const rects=items.map(rectOf),out=rects.map(r=>({x:r.x,y:r.y}));if(rects.length<3)return out;
  const p=axis==='horizontal'?'x':'y',s=axis==='horizontal'?'w':'h',limit=axis==='horizontal'?canvas.width:canvas.height;
  const order=rects.map((r,i)=>i).sort((a,b)=>rects[a][p]-rects[b][p]||a-b);
  const first=rects[order[0]],start=first[p],end=Math.max(...rects.map(r=>r[p]+r[s]));
  const gap=(end-start-rects.reduce((n,r)=>n+r[s],0))/(rects.length-1);
  let cursor=start;
  for(const i of order){out[i][p]=clamp(Math.round(cursor),0,limit-rects[i][s]);cursor+=rects[i][s]+gap;}
  return out;
 }
 // Plan duplicated or pasted controls. The layout model allows exactly one control per parameter
 // binding and every control must be bound, so a copy keeps its source binding only while that
 // parameter has no control; otherwise it takes the next free parameter (same module first).
 // `free` lists unbound parameters in UI order: [{binding,moduleId,key,label}].
 function planCopies(sources,{free,used,canvas,offset=0,limit=Infinity,count=0}){
  const taken=new Set(used),pool=free.filter(f=>!taken.has(f.binding)),created=[],skipped=[];
  for(const src of sources){
   if(count+created.length>=limit){skipped.push({source:src,reason:'limit'});continue;}
   let slot=null,kept=false;
   const own=pool.findIndex(f=>f.binding===src.binding);
   if(own>=0){slot=pool[own];kept=true;}
   else slot=pool.find(f=>f.moduleId===src.moduleId)||pool[0]||null;
   if(!slot){skipped.push({source:src,reason:'no-free-parameter'});continue;}
   pool.splice(pool.indexOf(slot),1);taken.add(slot.binding);
   const o=kept?0:offset,label=kept?src.label:String(slot.label).slice(0,40);
   const w=src.w??CONTROL_W,h=src.h??CONTROL_H;
   created.push({binding:slot.binding,moduleId:slot.moduleId,key:slot.key,type:src.type,label,kept,
    x:clamp(Math.round(src.x+o),0,canvas.width-w),y:clamp(Math.round(src.y+o),0,canvas.height-h),...(src.w!==undefined?{w,h}:{})});
  }
  return {created,skipped};
 }
 function validPosition(c,canvas){const r=rectOf(c);return isInt(c.x)&&isInt(c.y)&&c.x>=0&&c.y>=0&&c.x<=canvas.width-r.w&&c.y<=canvas.height-r.h;}
 // Corner resize. `corner` is nw|ne|sw|se; the opposite corner stays fixed. Each moving edge snaps
 // to smart guides first, then the grid (Alt/bypass: neither). Size stays inside `limits`
 // ({w:[min,max],h:[min,max]}) and the box stays on the canvas. Returns integers and active guides.
 const CORNERS=['nw','ne','sw','se'];
 function resizeBox(orig,corner,dx,dy,{canvas,limits,others=[],grid=8,snapGrid=true,guides=true,bypass=false,threshold=GUIDE_THRESHOLD}){
  if(!CORNERS.includes(corner))throw Error('Unknown resize corner');
  const west=corner[1]==='w',north=corner[0]==='n',targets=guides&&!bypass?guideTargets(others,canvas):{xs:[],ys:[]};
  const snapEdge=(v,list)=>{
   if(bypass)return Math.round(v);
   let best=null;for(const t of list){const d=t-v;if(Math.abs(d)<=threshold&&(best===null||Math.abs(d)<Math.abs(best)))best=d;}
   return best!==null?Math.round(v+best):snapGrid?snapToGrid(v,grid):Math.round(v);
  };
  const right=orig.x+orig.w,bottom=orig.y+orig.h;
  let x,y,w,h;
  if(west){const e=snapEdge(orig.x+dx,targets.xs);w=clamp(right-e,limits.w[0],Math.min(limits.w[1],right));x=right-w;}
  else{const e=snapEdge(right+dx,targets.xs);w=clamp(e-orig.x,limits.w[0],Math.min(limits.w[1],canvas.width-orig.x));x=orig.x;}
  if(north){const e=snapEdge(orig.y+dy,targets.ys);h=clamp(bottom-e,limits.h[0],Math.min(limits.h[1],bottom));y=bottom-h;}
  else{const e=snapEdge(bottom+dy,targets.ys);h=clamp(e-orig.y,limits.h[0],Math.min(limits.h[1],canvas.height-orig.y));y=orig.y;}
  const edgeX=west?x:x+w,edgeY=north?y:y+h,active=[];
  if(!bypass&&guides){if(new Set(targets.xs).has(edgeX))active.push({axis:'x',at:edgeX});if(new Set(targets.ys).has(edgeY))active.push({axis:'y',at:edgeY});}
  return {x,y,w,h,guides:active};
 }
 return Object.freeze({CONTROL_W,CONTROL_H,GRID_MIN,GRID_MAX,GUIDE_THRESHOLD,ALIGN,CORNERS,gridSize,snapToGrid,bounds,rectOf,snapBox,moveGroup,marquee,hitTest,align,distribute,planCopies,validPosition,resizeBox});
});
