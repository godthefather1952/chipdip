'use strict';
// W06 "New from template" chooser. Self-contained: it adds its own header button and dialog,
// asks the main process to instantiate a bundled template (fresh IDs, canonical validation),
// then hands the validated project to the renderer's existing load() entry point.
(()=>{
 const api=window.chipdipTemplates,header=document.querySelector('header div');
 if(!api||!header)return;
 const el=(tag,props={},...children)=>{const e=Object.assign(document.createElement(tag),props);e.append(...children);return e;};
 const trigger=el('button',{id:'template-new',type:'button',textContent:'New from template'});
 const list=el('div',{id:'template-list',role:'radiogroup'});
 const note=el('p',{id:'template-status',role:'status'});
 const create=el('button',{id:'template-create',type:'button',className:'primary',textContent:'Create project',disabled:true});
 const cancel=el('button',{id:'template-cancel',type:'button',textContent:'Cancel'});
 const dialog=el('dialog',{id:'template-dialog'},el('h2',{textContent:'NEW FROM TEMPLATE'}),
  el('p',{className:'muted',textContent:'Original CHIPDIP starting points built only from supported native DSP. The current project is replaced; save it first if needed.'}),
  list,el('div',{className:'row'},create,cancel),note);
 dialog.style.maxWidth='560px';
 header.insertBefore(trigger,header.firstChild);
 document.body.append(dialog);
 let chosen=null;
 function card(t){
  const input=el('input',{type:'radio',name:'template',value:t.id});
  input.onchange=()=>{chosen=t.id;create.disabled=false;};
  const meta=t.category+' · '+t.moduleKinds.join(', ')+' · '+t.controls+' bound controls · exports: '+t.exportTargets.join(', ').toUpperCase();
  return el('label',{className:'entry'},input,' ',el('strong',{textContent:t.title+' '}),el('small',{textContent:'v'+t.version}),
   el('br'),el('span',{textContent:t.description}),el('br'),el('small',{className:'muted',textContent:meta+' · '+t.provenance.origin+' / '+t.provenance.license}));
 }
 const open=async()=>{
  chosen=null;create.disabled=true;note.textContent='';list.replaceChildren();
  try{const items=await api.list();list.append(...items.map(card));if(!items.length)note.textContent='No templates available.';}
  catch(e){note.textContent=e.message||String(e);}
  dialog.showModal();
 };
 trigger.onclick=open;
 // Header entry remains available before a layout exists; the registered panel
 // uses W01's extension point and opens the same chooser without modifying its DOM.
 window.ChipdipDesignerPanels?.register({id:'templates',title:'Templates',mount(container){
  container.append(el('p',{className:'muted',textContent:'Create an independent project from an original CC0 template.'}),el('button',{id:'template-panel-new',type:'button',textContent:'New from template',onclick:open}));
 }});
 cancel.onclick=()=>dialog.close();
 create.onclick=async()=>{
  if(!chosen)return;create.disabled=true;
  try{
   const project=await api.instantiate(chosen);
   if(typeof window.load!=='function')throw Error('Designer is not ready');
   window.load(project);dialog.close();
   if(typeof window.status==='function')window.status('Project created from template: '+project.name+'.');
  }catch(e){note.textContent=e.message||String(e);create.disabled=false;}
 };
})();
