'use strict';
const $=id=>document.getElementById(id),api=window.chipdip;
const config={"gain":{"min":-36,"max":12,"value":0,"label":"Gain (dB)","step":0.1},"lowpass":{"min":40,"max":18000,"value":1500,"label":"Low-pass (Hz)","step":1},"saturation":{"min":1,"max":8,"value":2,"label":"Saturation (drive)","step":0.1},"highpass":{"min":40,"max":18000,"value":100,"label":"High-pass (Hz)","step":1},"compressor":{"min":-60,"max":0,"value":-18,"label":"Compressor threshold (dB)","step":0.1},"limiter":{"min":-24,"max":0,"value":-1,"label":"Peak clipper (dB)","step":0.1},"gate":{"min":-60,"max":0,"value":-45,"label":"Gate threshold (dB)","step":0.1},"delay":{"min":1,"max":100,"value":75,"label":"Delay (ms)","step":1},"tremolo":{"min":0.1,"max":10,"value":3,"label":"Tremolo (Hz)","step":0.1},"chorus":{"min":0.1,"max":10,"value":0.8,"label":"Chorus (Hz)","step":0.1},"ambience":{"min":0,"max":0.75,"value":0.5,"label":"Comb ambience (feedback)","step":0.01}};
let modules=[{id:'gain-1',kind:'gain',value:0}],url=null,wavUrls=[];
function status(s){$('status').textContent=s;}
function project(){return {version:1,name:$('name').value,toneHz:$('hz').valueAsNumber,inputDb:$('db').valueAsNumber,modules:structuredClone(modules)};}
function invalidate(){clearWav();$('remember').disabled=true;$('metrics').textContent='';$('audio').pause();$('audio').removeAttribute('src');$('audio').load();if(url){URL.revokeObjectURL(url);url=null;}}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;}
function chain(){$('chain').replaceChildren();modules.forEach((m,i)=>{const d=document.createElement('div');d.className='stage';d.draggable=true;d.addEventListener('dragstart',e=>{e.dataTransfer.setData('application/x-chipdip-module',m.id);e.dataTransfer.effectAllowed='move';});d.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-chipdip-module')){e.preventDefault();e.dataTransfer.dropEffect='move';}});d.addEventListener('drop',e=>{if(!e.dataTransfer.types.includes('application/x-chipdip-module'))return;e.preventDefault();e.stopPropagation();const source=modules.findIndex(x=>x.id===e.dataTransfer.getData('application/x-chipdip-module'));if(source<0||source===i)return;const [item]=modules.splice(source,1);modules.splice(i,0,item);invalidate();chain();});const c=config[m.kind];const title=document.createElement('span');title.textContent=c.label;const input=document.createElement('input');input.type='number';input.min=c.min;input.max=c.max;input.step=c.step;input.value=m.value;input.setAttribute('aria-label',c.label);input.oninput=()=>{m.value=input.valueAsNumber;invalidate();};const move=delta=>{const j=i+delta;if(j>=0&&j<modules.length){[modules[i],modules[j]]=[modules[j],modules[i]];invalidate();chain();}};d.append(title,input,button('↑',()=>move(-1)),button('↓',()=>move(1)),button('×',()=>{modules.splice(i,1);invalidate();chain();}));$('chain').append(d);});}
function load(p){$('name').value=p.name;$('hz').value=p.toneHz;$('db').value=p.inputDb;modules=structuredClone(p.modules);invalidate();chain();}
function showLibrary(rows){$('library').replaceChildren();if(!rows.length){$('library').textContent='No measurements saved.';return;}rows.forEach(r=>{const d=document.createElement('div');d.className='entry';const strong=document.createElement('strong');strong.textContent=r.project.name;const detail=document.createElement('small');detail.textContent=r.project.toneHz+' Hz · '+r.metrics.outputRmsDb.toFixed(1)+' dBFS RMS';d.append(strong,detail,button('Restore recipe',()=>{load(r.project);status('Recipe restored.');}));$('library').append(d);});}
function showAnalysis(m){
 if(!m.analysis)return;
 const a=m.analysis,container=$('metrics');
 const h=document.createElement('h2');h.textContent='MEASURED RESPONSE';container.append(h);
 const desc=document.createElement('p');desc.textContent='48 kHz · '+(a.protocol==='builtin-fixed-window-tone-v1'?'Fixed-window response (time-varying/echo; not steady-state)':'Fixed-level fundamental response')+' · '+a.inputPeakDb+' dBFS peak · 1 kHz partial harmonic ratio (H2–H8): '+a.thdThrough8Percent.toFixed(3)+'%';container.append(desc);
 const table=document.createElement('table');table.className='measurements';
 const add=(values,header=false)=>{const row=document.createElement('tr');for(const v of values){const c=document.createElement(header?'th':'td');c.textContent=v;row.append(c);}table.append(row);};
 add(['Frequency','Gain','Phase'],true);
 for(const x of a.frequencyResponse)add([x.hz+' Hz',x.fundamentalGainDb.toFixed(2)+' dB',x.phaseDeg.toFixed(1)+'°']);
 container.append(table);
 const title=document.createElement('h2');title.textContent='LEVEL RESPONSE · 1 KHZ';container.append(title);
 const t=document.createElement('table');t.className='measurements';
 for(const x of a.levelResponse){const r=document.createElement('tr');for(const v of [x.inputPeakDb+' dBFS input peak',x.outputRmsDb.toFixed(2)+' dBFS output RMS']){const c=document.createElement('td');c.textContent=v;r.append(c);}t.append(r);}
 container.append(t);
}
async function run(fn){try{await fn();}catch(e){status(e.message||String(e));}}
for(const id of ['name','hz','db'])$(id).oninput=invalidate;
$('add').onclick=()=>{if(modules.length>=16){status('Maximum 16 modules.');return;}const k=$('kind').value;modules.push({id:crypto.randomUUID(),kind:k,value:config[k].value});invalidate();chain();};
$('save').onclick=()=>run(async()=>{if(await api.save(project()))status('Project saved.');});
$('open').onclick=()=>run(async()=>{const p=await api.open();if(p){load(p);status('Project opened.');}});
$('render').onclick=()=>run(async()=>{const p=project();invalidate();$('render').disabled=true;status('Rendering native DSP…');try{const r=await api.render(p);if(JSON.stringify(p)!==JSON.stringify(project())){status('Project changed; render again.');return;}url=URL.createObjectURL(new Blob([r.bytes],{type:'audio/wav'}));$('audio').src=url;const m=r.metrics;$('metrics').textContent='Input RMS '+m.inputRmsDb.toFixed(2)+' dBFS | Output RMS '+m.outputRmsDb.toFixed(2)+' dBFS | Pre-protection peak '+m.outputPeakDb.toFixed(2)+' dBFS | Preview-clipped frames '+m.previewClippedFrames;showAnalysis(m);$('remember').disabled=false;status('Native render and measurement complete.');}finally{$('render').disabled=false;}});
$('remember').onclick=()=>run(async()=>{showLibrary(await api.saveMeasurement());status('Measurement saved locally.');});
chain();run(async()=>showLibrary(await api.library()));

function pluginStatus(s){$('plugin-status').textContent=s;}
function showPlugins(rows){
 const root=$('plugins');root.replaceChildren();
 if(!rows.length){root.textContent='No reference plugins registered.';return;}
 for(const r of rows){
  const entry=document.createElement('div');entry.className='entry';
  const title=document.createElement('strong');title.textContent=r.name+' · '+r.format;
  const detail=document.createElement('small');detail.textContent=[r.vendor,r.version,r.metadataStatus==='declared'?'Declared bundle metadata':r.metadataStatus==='unreadable'?'Metadata unreadable':'Metadata unavailable','Not loaded'].filter(Boolean).join(' · ');
  entry.append(title,detail);
  for(const c of r.classes||[]){const line=document.createElement('small');line.textContent=[c.name,c.category,c.subcategories?.join(', ')].filter(Boolean).join(' · ');entry.append(line);}
  entry.append(button('Remove from inventory',()=>pluginRun(()=>api.removePlugin(r.id))));
  root.append(entry);
 }
}
let pluginPending=false;
async function pluginRun(action){
 if(pluginPending)return;pluginPending=true;pluginStatus('Inspecting local metadata…');
 try{const rows=await action();if(rows){showPlugins(rows);pluginStatus('Inventory updated. No plugin code executed.');}else pluginStatus('Selection canceled.');}catch(e){pluginStatus(e.message||String(e));}finally{pluginPending=false;}
}
$('plugin-file').onclick=()=>pluginRun(()=>api.choosePlugin('file'));
$('plugin-bundle').onclick=()=>pluginRun(()=>api.choosePlugin('bundle'));
window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>e.preventDefault());
$('plugin-drop').addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';$('plugin-drop').classList.add('active');});
$('plugin-drop').addEventListener('dragleave',()=>$('plugin-drop').classList.remove('active'));
$('plugin-drop').addEventListener('drop',e=>{
 e.preventDefault();$('plugin-drop').classList.remove('active');if(!e.isTrusted)return;
 const files=e.dataTransfer.files;if(files.length!==1){pluginStatus('Drop one plugin at a time.');return;}
 const file=files[0];pluginRun(()=>api.dropPlugin(file));
});
pluginRun(()=>api.plugins());

function presetStatus(s){$('preset-status').textContent=s;}
function showPresets(rows){
 const root=$('preset-list');root.replaceChildren();
 if(!rows.length){root.textContent='No project presets saved.';return;}
 for(const r of rows){
  const entry=document.createElement('div');entry.className='entry';
  const title=document.createElement('strong');title.textContent=r.name;
  const detail=document.createElement('small');detail.textContent=r.project.modules.length+' modules · user snapshot';
  entry.append(title,detail,button('Apply preset',()=>{load(r.project);presetStatus('Preset applied. Render to measure these settings.');}),button('Delete preset',()=>presetRun(()=>api.removePreset(r.id))));
  root.append(entry);
 }
}
let presetPending=false;
async function presetRun(fn){
 if(presetPending)return;presetPending=true;
 try{showPresets(await fn());presetStatus('Preset library updated.');}catch(e){presetStatus(e.message||String(e));}finally{presetPending=false;}
}
$('preset-save').onclick=()=>presetRun(()=>api.savePreset($('preset-name').value,project()));
presetRun(()=>api.listPresets());
$('proposal-example').onclick=async()=>{
 try{const {schema,project}=await api.proposalContract();$('proposal-json').value=JSON.stringify({schema,project},null,2);$('proposal-status').textContent='Example only. Edit it or paste a proposal.';}catch(e){$('proposal-status').textContent=e.message||String(e);}
};
$('proposal-apply').onclick=async()=>{
 const btn=$('proposal-apply');if(btn.disabled)return;btn.disabled=true;
 try{const p=await api.parseProposal($('proposal-json').value);load(p);$('proposal-status').textContent='Validated project applied. Render to hear it.';}catch(e){$('proposal-status').textContent=e.message||String(e);}finally{btn.disabled=false;}
};

$('ai-generate').onclick=async()=>{
 const b=$('ai-generate'),text=$('ai-prompt').value;if(b.disabled)return;b.disabled=true;
 $('ai-status').textContent='Generating with local Ollama…';
 try{
  const p=await api.generateProject(text);
  $('proposal-json').value=JSON.stringify({schema:'chipdip.project-proposal.v1',project:p},null,2);
  $('ai-status').textContent='Validated draft ready. Review and click Validate and apply.';
 }catch(e){$('ai-status').textContent='Generation failed. Check local Ollama and model availability. '+(e.message||'');}finally{b.disabled=false;}
};
function clearWav(){
 for(const id of ['wav-dry','wav-wet']){const audio=$(id);audio.pause();audio.removeAttribute('src');audio.load();}
 for(const u of wavUrls)URL.revokeObjectURL(u);wavUrls=[];$('wav-preview').hidden=true;
}
$('wav-process').onclick=()=>run(async()=>{
 const b=$('wav-process');if(b.disabled)return;b.disabled=true;clearWav();
 const p=project();$('wav-status').textContent='Choose a WAV file…';
 try{
  const r=await api.processFile(p);
  if(!r){$('wav-status').textContent='Canceled.';return;}
  if(JSON.stringify(p)!==JSON.stringify(project())){$('wav-status').textContent='Project changed; process again.';return;}
  for(const [id,bytes] of [['wav-dry',r.dry],['wav-wet',r.wet]]){const u=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));wavUrls.push(u);$(id).src=u;}
  $('wav-preview').hidden=false;const m=r.metrics;
  $('wav-metrics').textContent=m.sampleRate+' Hz · '+m.channels+' channels · dry '+m.inputRmsDb.toFixed(2)+' dBFS RMS · wet '+m.outputRmsDb.toFixed(2)+' dBFS RMS · clipped samples '+m.clippedSamples;
  $('wav-status').textContent='Processed locally.';
 }catch(e){$('wav-status').textContent=e.message||'WAV processing failed.';}finally{b.disabled=false;}
});
let wetActive=false;
for(const [a,b] of [['wav-dry','wav-wet'],['wav-wet','wav-dry']])$(a).addEventListener('play',()=>{$(b).pause();wetActive=a==='wav-wet';});
$('wav-ab').onclick=async()=>{
 const current=$(wetActive?'wav-wet':'wav-dry'),next=$(wetActive?'wav-dry':'wav-wet'),time=current.currentTime;
 current.pause();try{next.currentTime=Math.min(time,Number.isFinite(next.duration)?next.duration:time);await next.play();}catch{$('wav-status').textContent='Play the other preview manually.';}
};
$('wav-stop').onclick=()=>{for(const id of ['wav-dry','wav-wet']){$(id).pause();$(id).currentTime=0;}};
