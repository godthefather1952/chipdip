'use strict';
// Extension point for the designer's left (element) panel. The built-in "Layers" panel is owned by
// the designer (W01). Other lanes add their own panel in their own file, loaded before renderer.js:
//
//   ChipdipDesignerPanels.register({id:'templates',title:'Templates',mount(container,ctx){...}});
//
// mount() runs once when the panel is first shown. ctx is provisional and data-only:
//   ctx.getLayout()          -> deep copy of the current layout, or null
//   ctx.freeBindings()       -> unbound parameters [{binding,moduleId,key,label}]
//   ctx.transact(label,fn)   -> fn(draft) edits a deep copy; if the result passes the editor's
//                               layout check it is applied as ONE undoable transaction.
//                               Returns {ok:true} or {ok:false,error}.
//   ctx.onChange(fn)         -> fn() after every designer redraw (returns an unsubscribe function)
// Panels must build DOM with textContent/createElement only (no innerHTML from data) under the
// app's CSP, must not execute imported content, and cannot reach IPC through ctx.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChipdipDesignerPanels=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const panels=[],RESERVED=new Set(['layers']);
 function register(panel){
  if(!panel||typeof panel!=='object')throw Error('Invalid designer panel');
  const {id,title,mount}=panel;
  if(typeof id!=='string'||!/^[a-z][a-z0-9-]{0,31}$/.test(id)||RESERVED.has(id))throw Error('Invalid designer panel id');
  if(typeof title!=='string'||!title.trim()||title.length>24||/[\x00-\x1f\x7f]/.test(title))throw Error('Invalid designer panel title');
  if(typeof mount!=='function')throw Error('Designer panel needs mount()');
  if(panels.some(p=>p.id===id))throw Error('Designer panel already registered: '+id);
  if(panels.length>=8)throw Error('Too many designer panels');
  panels.push(Object.freeze({id,title:title.trim(),mount}));
 }
 function list(){return panels.slice();}
 return Object.freeze({register,list});
});
