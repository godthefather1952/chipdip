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
 const search=el('input',{id:'template-search',type:'search',placeholder:'Search templates or DSP modules',maxLength:100});
 const searchLabel=el('label',{},'Search templates ',search);
 const note=el('p',{id:'template-status',role:'status'});
 const create=el('button',{id:'template-create',type:'button',className:'primary',textContent:'Create project',disabled:true});
 const cancel=el('button',{id:'template-cancel',type:'button',textContent:'Cancel'});
 const dialog=el('dialog',{id:'template-dialog'},el('h2',{textContent:'NEW FROM TEMPLATE'}),
  el('p',{className:'muted',textContent:'Original CHIPDIP starting points built only from supported native DSP. The current project is replaced; save it first if needed.'}),
  searchLabel,list,el('div',{className:'row'},create,cancel),note);
 dialog.style.maxWidth='560px';
 header.insertBefore(trigger,header.firstChild);
 document.body.append(dialog);
 let chosen=null,items=[];
 function card(t){
  const input=el('input',{type:'radio',name:'template',value:t.id});
  input.onchange=()=>{chosen=t.id;create.disabled=false;};
  const meta=t.category+' · '+t.moduleKinds.join(', ')+' · '+t.controls+' bound controls · exports: '+t.exportTargets.join(', ').toUpperCase();
  return el('label',{className:'entry'},input,' ',el('strong',{textContent:t.title+' '}),el('small',{textContent:'v'+t.version}),
   el('br'),el('span',{textContent:t.description}),el('br'),el('small',{className:'muted',textContent:meta+' · '+t.provenance.origin+' / '+t.provenance.license}));
 }
 function renderList(){
  const query=search.value.trim().toLowerCase();
  const visible=items.filter(t=>[t.title,t.description,t.category,...t.moduleKinds].join(' ').toLowerCase().includes(query));
  if(!visible.some(t=>t.id===chosen)){chosen=null;create.disabled=true;}
  list.replaceChildren(...visible.map(card));
  for(const radio of list.querySelectorAll('input'))radio.checked=radio.value===chosen;
  note.textContent=visible.length?visible.length+' template'+(visible.length===1?'':'s')+' available.':'No matching templates.';
 }
 search.oninput=renderList;
 trigger.onclick=async()=>{
  chosen=null;items=[];search.value='';create.disabled=true;note.textContent='';list.replaceChildren();
  try{items=await api.list();renderList();}
  catch(e){note.textContent=e.message||String(e);}
  dialog.showModal();
 };
 cancel.onclick=()=>dialog.close();
 create.onclick=async()=>{
  if(!chosen)return;create.disabled=true;
  try{
   const project=await api.instantiate(chosen);
   if(typeof window.load!=='function')throw Error('Designer is not ready');
   window.load(project);
   document.getElementById('recovery').hidden=true;
   document.getElementById('recovery-list').replaceChildren();
   dialog.close();
   if(typeof window.status==='function')window.status('Project created from template: '+project.name+'.');
  }catch(e){note.textContent=e.message||String(e);create.disabled=false;}
 };
})();
