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
  Object.freeze({id:'midnight',title:'Midnight',background:'#141c30',accent:'#8ccaff'})
 ]);
 function theme(layout,id){
  const t=THEMES.find(t=>t.id===id);if(!t||!layout)throw Error('Unknown theme or missing layout');
  layout.background=t.background;layout.accent=t.accent;
 }
 function insert(layout,slot,type){
  if(!layout||!slot||!['knob','slider'].includes(type))throw Error('Choose a supported control and free parameter');
  if(layout.version===1&&slot.key!=='value')throw Error('Legacy layout supports only value controls');
  const key=c=>JSON.stringify([c.moduleId,c.key||'value']);
  const c={moduleId:slot.moduleId,type,label:String(slot.label).slice(0,40),x:0,y:0,...(layout.version>=2?{key:slot.key}:{}),...(layout.version===3?{w:96,h:100}:{})};
  if(layout.controls.some(x=>key(x)===key(c)))throw Error('Parameter already bound');
  for(let y=0;y<=layout.height-100;y+=20)for(let x=0;x<=layout.width-96;x+=20){
   if(layout.controls.every(o=>x+96<=o.x||x>=o.x+(o.w??96)||y+100<=o.y||y>=o.y+(o.h??100))){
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
  for(const type of ['knob','slider']){const b=el('button','Insert '+type);b.type='button';b.onclick=()=>result(ctx.transact('Inserted '+type,d=>insert(d,free[Number(select.value)],type)));buttons.push(b);host.append(b);}
  function refresh(){const l=ctx.getLayout();free=l?ctx.freeBindings().filter(f=>l.version!==1||f.key==='value'):[];select.replaceChildren(...free.map((f,i)=>{const o=el('option',f.label);o.value=String(i);return o;}));select.disabled=!free.length;for(const b of buttons)b.disabled=!free.length;}
  host.append(status);ctx.onChange(refresh);refresh();
 }
 return Object.freeze({THEMES,theme,insert,mount});
});
