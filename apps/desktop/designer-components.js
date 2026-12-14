'use strict';
// Original reusable components using only the canonical native-supported layout.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ChipdipDesignerPanels.register({id:'components',title:'Components',mount:api.mount});
})(globalThis,function(){
 const THEMES=Object.freeze([
  Object.freeze({id:'modern',title:'Modern',background:'#1b1d22',accent:'#dcef48'}),
  Object.freeze({id:'vintage',title:'Vintage',background:'#33281f',accent:'#dfb77a'}),
  Object.freeze({id:'midnight',title:'Midnight',background:'#141c30',accent:'#8ccaff'}),
  Object.freeze({id:'minimal',title:'Minimal',background:'#e6e4de',accent:'#334155'}),
  Object.freeze({id:'amber',title:'Amber',background:'#242020',accent:'#f5b453'})
 ]);
 function theme(layout,id){
  const t=THEMES.find(t=>t.id===id);if(!t||!layout)throw Error('Unknown theme or missing layout');
  layout.background=t.background;layout.accent=t.accent;
 }
 const PRESETS=Object.freeze([{id:'standard-knob',title:'Standard knob',type:'knob',w:96,h:100},{id:'large-knob',title:'Large knob',type:'knob',w:144,h:144},{id:'standard-slider',title:'Standard slider',type:'slider',w:96,h:100},{id:'tall-fader',title:'Tall fader',type:'slider',w:64,h:200}].map(Object.freeze));
 function insert(layout,slot,type,presetId){
  if(!layout||!slot||!['knob','slider'].includes(type))throw Error('Choose a supported control and free parameter');
  if(layout.version===1&&slot.key!=='value')throw Error('Legacy layout supports only value controls');
  const preset=presetId===undefined?PRESETS.find(p=>p.type===type&&p.w===96&&p.h===100):PRESETS.find(p=>p.id===presetId&&p.type===type);
  if(!preset)throw Error('Unknown component preset');
  const {w,h}=preset;if(layout.version!==3&&(w!==96||h!==100))throw Error('Resizable components require layout v3');
  const key=c=>JSON.stringify([c.moduleId,c.key||'value']);
  const c={moduleId:slot.moduleId,type,label:String(slot.label).slice(0,40),x:0,y:0,...(layout.version>=2?{key:slot.key}:{}),...(layout.version===3?{w,h}:{})};
  if(layout.controls.some(x=>key(x)===key(c)))throw Error('Parameter already bound');
  for(let y=0;y<=layout.height-h;y+=20)for(let x=0;x<=layout.width-w;x+=20){
   if(layout.controls.every(o=>x+w<=o.x||x>=o.x+(o.w??96)||y+h<=o.y||y>=o.y+(o.h??100))){
    layout.controls.push({...c,x,y});return;
   }
  }throw Error('No space for a control; enlarge the canvas');
 }
 function mount(host,ctx){
  const el=(tag,label)=>{const n=document.createElement(tag);if(label)n.textContent=label;return n;};
  const status=el('p');status.setAttribute('role','status');
  const result=r=>{status.textContent=r.ok?'Applied.':r.error;};
  host.append(el('h3','Original themes'));
  for(const t of THEMES){const b=el('button',t.title);b.type='button';b.onclick=()=>result(ctx.transact('Applied '+t.title+' theme',d=>theme(d,t.id)));host.append(b);}
  host.append(el('h3','Bound controls'));
  const select=el('select');select.setAttribute('aria-label','Free DSP parameter');host.append(select);
  let free=[];const buttons=[];
  for(const preset of PRESETS){const b=el('button','Insert '+preset.title.toLowerCase());b.type='button';b.onclick=()=>result(ctx.transact('Inserted '+preset.title,d=>insert(d,free[Number(select.value)],preset.type,preset.id)));buttons.push({b,preset});host.append(b);}
  function refresh(){const l=ctx.getLayout();free=l?ctx.freeBindings().filter(f=>l.version!==1||f.key==='value'):[];select.replaceChildren(...free.map((f,i)=>{const o=el('option',f.label);o.value=String(i);return o;}));select.disabled=!free.length;for(const {b,preset} of buttons)b.disabled=!free.length||(l?.version!==3&&(preset.w!==96||preset.h!==100));}
  host.append(status);ctx.onChange(refresh);refresh();
 }
 return Object.freeze({THEMES,PRESETS,theme,insert,mount});
});
