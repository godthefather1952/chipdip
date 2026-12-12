'use strict';
const $=id=>document.getElementById(id),api=window.chipdip;
const config={"gain":{"min":-36,"max":12,"label":"Gain (dB)","step":0.1,"value":0},"lowpass":{"min":40,"max":18000,"label":"Low-pass (Hz)","step":1,"value":1500},"saturation":{"min":1,"max":8,"label":"Saturation (drive)","step":0.1,"value":2},"highpass":{"min":40,"max":18000,"label":"High-pass (Hz)","step":1,"value":100},"compressor":{"min":-60,"max":0,"label":"Compressor threshold (dB)","step":0.1,"value":-18},"limiter":{"min":-24,"max":0,"label":"Peak clipper (dB)","step":0.1,"value":-1},"gate":{"min":-60,"max":0,"label":"Gate threshold (dB)","step":0.1,"value":-45},"delay":{"min":1,"max":100,"label":"Delay (ms)","step":1,"value":75},"tremolo":{"min":0.1,"max":10,"label":"Tremolo (Hz)","step":0.1,"value":3},"chorus":{"min":0.1,"max":10,"label":"Chorus (Hz)","step":0.1,"value":0.8},"ambience":{"min":0,"max":0.75,"label":"Comb ambience (feedback)","step":0.01,"value":0.5},"dc_blocker":{"min":5,"max":100,"label":"DC blocker cutoff (Hz)","step":1,"value":20},"stereo_width":{"min":0,"max":2,"label":"Stereo width","step":0.01,"value":1},"stereo_balance":{"min":-1,"max":1,"label":"Stereo balance","step":0.01,"value":0},"low_shelf":{"min":40,"max":18000,"label":"Low shelf (Hz)","step":1,"value":250},"high_shelf":{"min":40,"max":18000,"label":"High shelf (Hz)","step":1,"value":4000},"parametric_bell":{"min":40,"max":18000,"label":"Bell (Hz)","step":1,"value":1000},"notch":{"min":40,"max":18000,"label":"Notch (Hz)","step":1,"value":1000},"bandpass":{"min":40,"max":18000,"label":"Band-pass (Hz)","step":1,"value":1000},"allpass":{"min":40,"max":18000,"label":"All-pass (Hz)","step":1,"value":1000},"studio_compressor":{"min":-60,"max":0,"label":"Studio compressor threshold (dB)","step":0.1,"value":-18},"lookahead_limiter":{"min":-24,"max":0,"label":"Lookahead limiter ceiling (dB)","step":0.1,"value":-1},"studio_gate":{"min":-80,"max":0,"label":"Studio gate threshold (dB)","step":0.1,"value":-45},"downward_expander":{"min":-80,"max":0,"label":"Downward expander threshold (dB)","step":0.1,"value":-35},"resonant_lowpass":{"min":40,"max":18000,"label":"Resonant low-pass (Hz)","step":1,"value":1500},"resonant_highpass":{"min":40,"max":18000,"label":"Resonant high-pass (Hz)","step":1,"value":100},"tilt_eq":{"min":40,"max":18000,"label":"Tilt pivot (Hz)","step":1,"value":1000},"lowpass_24":{"min":40,"max":18000,"label":"24 dB low-pass (Hz)","step":1,"value":1500},"highpass_24":{"min":40,"max":18000,"label":"24 dB high-pass (Hz)","step":1,"value":100},"de_esser":{"min":-60,"max":0,"label":"De-esser threshold (dB)","step":0.1,"value":-30},"soft_clipper":{"min":-24,"max":0,"label":"Soft clip ceiling (dB)","step":0.1,"value":-6},"hard_clipper":{"min":-24,"max":0,"label":"Hard clip ceiling (dB)","step":0.1,"value":-6},"overdrive":{"min":0,"max":36,"label":"Overdrive drive (dB)","step":0.1,"value":12},"tube_saturation":{"min":0,"max":24,"label":"Tube drive (dB)","step":0.1,"value":6},"tape_saturation":{"min":0,"max":24,"label":"Tape drive (dB)","step":0.1,"value":6},"waveshaper":{"min":0,"max":0.95,"label":"Waveshaper amount","step":0.01,"value":0.5},"bitcrusher":{"min":1,"max":16,"label":"Bit depth","step":0.1,"value":8},"sample_rate_reducer":{"min":100,"max":48000,"label":"Hold rate (Hz)","step":1,"value":8000},"vibrato":{"min":0.1,"max":10,"label":"Vibrato rate (Hz)","step":0.01,"value":5},"flanger":{"min":0.05,"max":5,"label":"Flanger rate (Hz)","step":0.01,"value":0.3},"phaser":{"min":0.05,"max":5,"label":"Phaser rate (Hz)","step":0.01,"value":0.5},"ring_modulator":{"min":20,"max":2000,"label":"Ring carrier (Hz)","step":1,"value":440},"auto_filter":{"min":0.05,"max":10,"label":"Auto-filter rate (Hz)","step":0.01,"value":1},"harmonic_tremolo":{"min":0.1,"max":10,"label":"Harmonic tremolo rate (Hz)","step":0.01,"value":3},"auto_pan":{"min":0.1,"max":10,"label":"Auto-pan rate (Hz)","step":0.01,"value":1},"stereo_tremolo":{"min":0.1,"max":20,"label":"Stereo tremolo rate (Hz)","step":0.01,"value":4}};
const extraConfig={"low_shelf":{"gain":{"min":-18,"max":18,"default":0,"label":"Gain (dB)","step":0.1,"smoothingMs":5},"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"high_shelf":{"gain":{"min":-18,"max":18,"default":0,"label":"Gain (dB)","step":0.1,"smoothingMs":5},"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"parametric_bell":{"gain":{"min":-18,"max":18,"default":0,"label":"Gain (dB)","step":0.1,"smoothingMs":5},"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"notch":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"bandpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"allpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"studio_compressor":{"ratio":{"min":1,"max":20,"default":4,"label":"Ratio","step":0.1,"smoothingMs":5},"attack":{"min":0.1,"max":100,"default":10,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5},"makeup":{"min":-12,"max":24,"default":0,"label":"Makeup (dB)","step":0.1,"smoothingMs":5}},"lookahead_limiter":{"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5}},"studio_gate":{"attack":{"min":0.1,"max":100,"default":2,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5},"range":{"min":0,"max":80,"default":80,"label":"Range (dB)","step":0.1,"smoothingMs":5}},"downward_expander":{"ratio":{"min":1,"max":8,"default":2,"label":"Ratio","step":0.1,"smoothingMs":5},"attack":{"min":0.1,"max":100,"default":10,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5},"range":{"min":0,"max":80,"default":60,"label":"Range (dB)","step":0.1,"smoothingMs":5}},"resonant_lowpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"resonant_highpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"tilt_eq":{"gain":{"min":-18,"max":18,"default":0,"label":"Tilt (dB)","step":0.1,"smoothingMs":5}},"de_esser":{"frequency":{"min":2000,"max":12000,"default":6000,"label":"Detector (Hz)","step":1,"smoothingMs":5},"attack":{"min":0.1,"max":100,"default":2,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":60,"label":"Release (ms)","step":1,"smoothingMs":5},"range":{"min":0,"max":80,"default":12,"label":"Range (dB)","step":0.1,"smoothingMs":5}}};
const v2Only=new Set(["dc_blocker","stereo_width","stereo_balance","low_shelf","high_shelf","parametric_bell","notch","bandpass","allpass","studio_compressor","lookahead_limiter","studio_gate","downward_expander","resonant_lowpass","resonant_highpass","tilt_eq","lowpass_24","highpass_24","de_esser","soft_clipper","hard_clipper","overdrive","tube_saturation","tape_saturation","waveshaper","bitcrusher","sample_rate_reducer","vibrato","flanger","phaser","ring_modulator","auto_filter","harmonic_tremolo","auto_pan","stereo_tremolo"]);
const keysFor=m=>schema===2?['value','mix',...Object.keys(extraConfig[m.kind]||{})]:['value'];
const extrasFor=(kind,parameters={})=>Object.fromEntries(Object.entries(extraConfig[kind]||{}).map(([k,s])=>[k,parameters[k]??s.default]));
let schema=1;
const binding=(id,key='value')=>schema===1?id:JSON.stringify([id,key]);
const controlKey=c=>binding(c.moduleId,c.key||'value');
const specFor=(m,key)=>key==='mix'?{min:0,max:1,step:.01,label:config[m.kind].label+' · Wet mix'}:key==='value'?config[m.kind]:{...extraConfig[m.kind][key],label:config[m.kind].label+' · '+extraConfig[m.kind][key].label};
let modules=[{id:'gain-1',kind:'gain',value:0}],url=null,wavUrls=[];
let layout=null,selection=[],clipboard=[],layoutPast=[],layoutFuture=[],drag=null;
const maxChainParameters=96;
const parameterCount=(items=modules)=>items.reduce((n,m)=>n+keysFor(m).length,0);
function updateCapacity(){ $('schema-status').textContent=schema===2?'Project V2 · '+parameterCount()+'/'+maxChainParameters+' DSP parameters':'Project V1 · legacy values';}
function status(s){$('status').textContent=s;}
function project(){const count=parameterCount();if(count>maxChainParameters)throw Error('Chain has '+count+' DSP parameters; maximum '+maxChainParameters+'. Remove a module.');const p={version:schema,name:$('name').value,toneHz:$('hz').valueAsNumber,inputDb:$('db').valueAsNumber,modules:schema===2?modules.map(m=>({id:m.id,kind:m.kind,parameters:Object.fromEntries(keysFor(m).map(k=>[k,m[k]??(k==='mix'?1:specFor(m,k).default)]))})):modules.map(({id,kind,value})=>({id,kind,value}))};if(layout)p.layout=structuredClone(layout);return p;}
function invalidate(){clearWav();$('remember').disabled=true;$('metrics').textContent='';$('audio').pause();$('audio').removeAttribute('src');$('audio').load();if(url){URL.revokeObjectURL(url);url=null;}}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;}
function chain(){$('chain').replaceChildren();modules.forEach((m,i)=>{const d=document.createElement('div');d.className='stage';d.draggable=true;d.addEventListener('dragstart',e=>{e.dataTransfer.setData('application/x-chipdip-module',m.id);e.dataTransfer.effectAllowed='move';});d.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-chipdip-module')){e.preventDefault();e.dataTransfer.dropEffect='move';}});d.addEventListener('drop',e=>{if(!e.dataTransfer.types.includes('application/x-chipdip-module'))return;e.preventDefault();e.stopPropagation();const source=modules.findIndex(x=>x.id===e.dataTransfer.getData('application/x-chipdip-module'));if(source<0||source===i)return;const [item]=modules.splice(source,1);modules.splice(i,0,item);invalidate();chain();});const c=config[m.kind];const title=document.createElement('span');title.textContent=c.label;const input=document.createElement('input');input.type='number';input.min=c.min;input.max=c.max;input.step=c.step;input.value=m.value;input.setAttribute('aria-label',c.label);input.oninput=()=>{m.value=input.valueAsNumber;invalidate();drawDesigner();};const move=delta=>{const j=i+delta;if(j>=0&&j<modules.length){[modules[i],modules[j]]=[modules[j],modules[i]];invalidate();chain();}};d.append(title,input);if(schema===2){const mix=document.createElement('input');mix.type='number';mix.min=0;mix.max=1;mix.step=.01;mix.value=m.mix??1;mix.setAttribute('aria-label',c.label+' wet mix');mix.dataset.parameter='mix';mix.oninput=()=>{m.mix=mix.valueAsNumber;invalidate();drawDesigner();};const label=document.createElement('label');label.textContent='Wet mix';label.append(mix);d.append(label);for(const key of Object.keys(extraConfig[m.kind]||{})){const spec=specFor(m,key),field=document.createElement('input'),label=document.createElement('label');field.type='number';field.min=spec.min;field.max=spec.max;field.step=spec.step;field.value=m[key];field.dataset.parameter=key;field.setAttribute('aria-label',spec.label);field.oninput=()=>{m[key]=field.valueAsNumber;invalidate();drawDesigner();};label.textContent=extraConfig[m.kind][key].label;label.append(field);d.append(label);}}d.append(button('↑',()=>move(-1)),button('↓',()=>move(1)),button('×',()=>{modules.splice(i,1);invalidate();chain();}));$('chain').append(d);});reconcileDesigner();drawDesigner();updateCapacity();}
function load(p){$('name').value=p.name;$('hz').value=p.toneHz;$('db').value=p.inputDb;schema=p.version;modules=p.modules.map(m=>({id:m.id,kind:m.kind,value:schema===2?m.parameters.value:m.value,mix:schema===2?(m.parameters.mix??1):1,...extrasFor(m.kind,m.parameters)}));layout=p.layout?structuredClone(p.layout):null;if(schema===2&&layout?.version===1){layout.version=2;layout.controls=layout.controls.map(c=>({...c,key:'value'}));}syncSchema();selection=[];clipboard=[];layoutPast=[];layoutFuture=[];invalidate();chain();}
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
$('add').onclick=()=>{const k=$('kind').value;const count=parameterCount([...modules,{kind:k}]);if(count>maxChainParameters){status('Chain has '+count+' DSP parameters; maximum '+maxChainParameters+'. Remove a module.');return;}if(modules.length>=16){status('Maximum 16 modules.');return;}if(v2Only.has(k)&&schema!==2){status('Enable V2 to use this module.');return;}modules.push({id:crypto.randomUUID(),kind:k,value:config[k].value,mix:1,...extrasFor(k)});invalidate();chain();};
$('save').onclick=()=>run(async()=>{if(await api.save(project()))status('Project saved.');});
$('open').onclick=()=>run(async()=>{const p=await api.open();if(p){load(p);status('Project opened.');}});
$('export-source').onclick=async()=>{
 const b=$('export-source');if(b.disabled)return;let snapshot;try{snapshot=project();}catch(e){$('export-status').textContent=e.message;return;}b.disabled=true;
 $('export-status').textContent='Choose a destination for generated source…';
 try{const r=await api.exportSource(snapshot,$('export-format').value,$('export-identity').value.trim(),$('export-folder').value);
  $('export-status').textContent=r?'Source exported to '+r.destination+'. Build instructions are inside the folder.':'Export canceled.';
 }catch(e){$('export-status').textContent=e.message||'Source export failed.';}finally{$('build-format').disabled=false;b.disabled=false;}
};
$('render').onclick=()=>run(async()=>{const p=project();invalidate();$('render').disabled=true;status('Rendering native DSP…');try{const r=await api.render(p);if(JSON.stringify(p)!==JSON.stringify(project())){status('Project changed; render again.');return;}url=URL.createObjectURL(new Blob([r.bytes],{type:'audio/wav'}));$('audio').src=url;const m=r.metrics;$('metrics').textContent='Input RMS '+m.inputRmsDb.toFixed(2)+' dBFS | Output RMS '+m.outputRmsDb.toFixed(2)+' dBFS | Pre-protection peak '+m.outputPeakDb.toFixed(2)+' dBFS | Preview-clipped frames '+m.previewClippedFrames;showAnalysis(m);$('remember').disabled=false;status('Native render and measurement complete.');}finally{$('render').disabled=false;}});
$('remember').onclick=()=>run(async()=>{showLibrary(await api.saveMeasurement());status('Measurement saved locally.');});
run(async()=>showLibrary(await api.library()));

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

const NS='http://www.w3.org/2000/svg',CONTROL_W=96,CONTROL_H=100,tools=window.ChipdipDesignerTools;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function svgElement(tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
function syncSchema(){const select=$('kind'),previous=select.value;select.replaceChildren();for(const [kind,spec] of Object.entries(config)){if(schema===1&&v2Only.has(kind))continue;const o=document.createElement('option');o.value=kind;o.textContent=spec.label;select.append(o);}if([...select.options].some(o=>o.value===previous))select.value=previous;$('schema-upgrade').disabled=schema===2;$('schema-status').textContent=schema===2?'Project V2 · module parameters and wet mix':'Project V1 · legacy values';$('layout-height').max=schema===2?1200:800;}
$('schema-upgrade').onclick=()=>{if(schema===2)return;schema=2;for(const m of modules)m.mix=1;if(layout){layout.version=2;layout.controls=layout.controls.map(c=>({...c,key:'value'}));}layoutPast=[];layoutFuture=[];syncSchema();invalidate();chain();};
function layoutStatus(text){$('layout-status').textContent=text;}
// Editor-only preferences (never part of the saved layout). Stored locally and validated on read.
const editorPrefs={grid:8,showGrid:true,snapGrid:true,guides:true};
try{const p=JSON.parse(localStorage.getItem('chipdip.designer.v1')||'{}');if(p&&typeof p==='object'){editorPrefs.grid=tools.gridSize(p.grid);for(const k of ['showGrid','snapGrid','guides'])if(typeof p[k]==='boolean')editorPrefs[k]=p[k];}}catch{}
function savePrefs(){try{localStorage.setItem('chipdip.designer.v1',JSON.stringify(editorPrefs));}catch{}}
const controlLimit=()=>layout?.version===2?96:16;
function primary(){return selection.length===1?selection[0]:null;}
function selectedControls(){return layout?layout.controls.filter(c=>selection.includes(controlKey(c))):[];}
function reconcileDesigner(){
 if(!layout){selection=[];return;}
 const ids=new Set(modules.map(m=>m.id)),before=layout.controls.length;
 layout.controls=layout.controls.filter(c=>ids.has(c.moduleId));
 // A DSP deletion is not a layout-only operation; stale bindings cannot be restored by layout undo.
 if(before!==layout.controls.length){layoutPast=[];layoutFuture=[];}
 const present=new Set(layout.controls.map(controlKey));selection=selection.filter(k=>present.has(k));
}
function rememberLayout(){layoutPast.push(layout?structuredClone(layout):null);if(layoutPast.length>50)layoutPast.shift();layoutFuture=[];}
function editLayout(fn){rememberLayout();fn();reconcileDesigner();drawDesigner();invalidate();}
function history(from,to){
 if(!from.length)return;to.push(layout?structuredClone(layout):null);layout=from.pop();selection=[];reconcileDesigner();drawDesigner();invalidate();
}
function bound(){const k=primary();return k?layout?.controls.find(c=>controlKey(c)===k):undefined;}
function drawGrid(canvas){
 if(!editorPrefs.showGrid)return;
 const g=editorPrefs.grid,defs=svgElement('defs'),pattern=svgElement('pattern',{id:'layout-grid-pattern',width:g,height:g,patternUnits:'userSpaceOnUse'});
 pattern.append(svgElement('path',{d:'M '+g+' 0 L 0 0 0 '+g,fill:'none',stroke:'#ffffff','stroke-opacity':.08,'stroke-width':.5}));
 defs.append(pattern);canvas.append(defs,svgElement('rect',{id:'layout-grid',width:layout.width,height:layout.height,fill:'url(#layout-grid-pattern)','pointer-events':'none'}));
}
function drawDesigner(){
 $('layout-editor').hidden=!layout;$('layout-undo').disabled=!layoutPast.length;$('layout-redo').disabled=!layoutFuture.length;
 if(!layout)return;
 const canvas=$('layout-canvas');canvas.setAttribute('viewBox','0 0 '+layout.width+' '+layout.height);canvas.replaceChildren();
 $('layout-bg').value=layout.background;$('layout-accent').value=layout.accent;$('layout-width').value=layout.width;$('layout-height').value=layout.height;
 canvas.append(svgElement('rect',{width:layout.width,height:layout.height,fill:layout.background,'data-role':'background'}));
 drawGrid(canvas);
 for(const c of layout.controls){
  const m=modules.find(x=>x.id===c.moduleId);if(!m)continue;const key=c.key||'value',spec=specFor(m,key),value=m[key],v=Number.isFinite(value)?clamp((value-spec.min)/(spec.max-spec.min),0,1):0;
  const picked=selection.includes(controlKey(c));
  const g=svgElement('g',{transform:'translate('+c.x+' '+c.y+')',tabindex:0,role:'button','aria-label':c.label+' control, select to edit','aria-pressed':picked,'data-module':c.moduleId,'data-parameter':c.key||'value','data-binding':controlKey(c)});
  g.append(svgElement('rect',{x:1,y:1,width:94,height:98,rx:8,fill:'#ffffff','fill-opacity':.045,stroke:picked?layout.accent:'#85858b','stroke-opacity':picked?1:.3}));
  if(c.type==='knob'){
   g.append(svgElement('circle',{cx:48,cy:36,r:24,fill:'#27282d',stroke:'#666971','stroke-width':2}));
   const ang=(-135+270*v)*Math.PI/180;g.append(svgElement('line',{x1:48+11*Math.sin(ang),y1:36-11*Math.cos(ang),x2:48+21*Math.sin(ang),y2:36-21*Math.cos(ang),stroke:layout.accent,'stroke-width':4,'stroke-linecap':'round'}));
  }else{
   g.append(svgElement('rect',{x:44,y:10,width:8,height:50,rx:4,fill:'#151518',stroke:'#696973'}));
   g.append(svgElement('rect',{x:36,y:55-v*43,width:24,height:8,rx:3,fill:layout.accent}));
  }
  g.append(svgElement('text',{x:48,y:75,'text-anchor':'middle',fill:'#ffffff','font-size':11},c.label.length>13?c.label.slice(0,12)+'…':c.label));
  g.append(svgElement('text',{x:48,y:89,'text-anchor':'middle',fill:layout.accent,'font-size':10},Number.isFinite(value)?Number(value.toFixed(2)):'—'));
  g.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;e.preventDefault();e.stopPropagation();canvas.focus({preventScroll:true});const k=controlKey(c);
   if(e.shiftKey||e.ctrlKey||e.metaKey){selection=selection.includes(k)?selection.filter(x=>x!==k):[...selection,k];drawDesigner();return;}
   const wasGroup=selection.includes(k)&&selection.length>1;if(!selection.includes(k))selection=[k];drawDesigner();
   const point=canvasPoint(e);if(!point)return;
   const items=selectedControls(),elements=new Map(Array.from(canvas.querySelectorAll('g[data-binding]')).map(n=>[n.getAttribute('data-binding'),n]));
   drag={kind:'move',id:k,wasGroup,pointer:e.pointerId,startX:point.x,startY:point.y,items:items.map(i=>({key:controlKey(i),x:i.x,y:i.y,element:elements.get(controlKey(i))})),
    box:tools.bounds(items.map(tools.rectOf)),others:layout.controls.filter(o=>!selection.includes(controlKey(o))).map(tools.rectOf),dx:0,dy:0};
   canvas.setPointerCapture(e.pointerId);
  });
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selection=[controlKey(c)];drawDesigner();$('layout-label').focus();}});
  canvas.append(g);
 }
 canvas.append(svgElement('g',{id:'layout-overlay','pointer-events':'none'}));
 const select=$('layout-module'),previous=select.value;select.replaceChildren();
 for(const f of freeBindings()){const o=document.createElement('option');o.value=f.binding;o.textContent=f.label;select.append(o);}
 if(Array.from(select.options).some(o=>o.value===previous))select.value=previous;
 $('layout-add').disabled=!select.options.length;
 const n=selection.length;
 for(const id of ['align-left','align-center','align-right','align-top','align-middle','align-bottom'])$('layout-'+id).disabled=n<2;
 for(const id of ['distribute-h','distribute-v'])$('layout-'+id).disabled=n<3;
 $('layout-duplicate').disabled=$('layout-copy').disabled=!n;$('layout-paste').disabled=!clipboard.length;
 $('layout-selection').textContent=n>1?n+' controls selected':'';
 const c=bound();$('layout-inspector').hidden=!c;
 if(c){
  const m=modules.find(m=>m.id===c.moduleId),key=c.key||'value',spec=specFor(m,key);
  $('layout-label').value=c.label;$('layout-type').value=c.type;$('layout-x').value=c.x;$('layout-y').value=c.y;
  $('layout-x').max=layout.width-CONTROL_W;$('layout-y').max=layout.height-CONTROL_H;
  const range=$('layout-value');range.min=spec.min;range.max=spec.max;range.step='any';range.value=m[key];
  $('layout-value-label').textContent=spec.label+': '+m[key];
 }
}
// Unbound parameters in UI order; each parameter may carry at most one control.
function freeBindings(){
 const used=new Set(layout?layout.controls.map(controlKey):[]),out=[];
 for(const m of modules)for(const key of keysFor(m)){const b=binding(m.id,key);if(!used.has(b))out.push({binding:b,moduleId:m.id,key,label:specFor(m,key).label});}
 return out;
}
function drawOverlay(guides=[],area=null){
 const o=$('layout-overlay');if(!o)return;o.replaceChildren();
 for(const g of guides){const a=g.axis==='x'?{x1:g.at,y1:0,x2:g.at,y2:layout.height}:{x1:0,y1:g.at,x2:layout.width,y2:g.at};o.append(svgElement('line',{...a,class:'layout-guide','data-axis':g.axis,stroke:'#ff4fd8','stroke-width':1,'stroke-dasharray':'4 3'}));}
 if(area)o.append(svgElement('rect',{id:'layout-marquee',x:area.x,y:area.y,width:area.w,height:area.h,fill:layout.accent,'fill-opacity':.12,stroke:layout.accent,'stroke-dasharray':'3 2'}));
}
function canvasPoint(e){
 const canvas=$('layout-canvas'),matrix=canvas.getScreenCTM();if(!matrix)return null;
 const p=canvas.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(matrix.inverse());
}
$('layout-canvas').addEventListener('pointerdown',e=>{
 if(e.button!==0||!layout||drag)return;e.preventDefault();$('layout-canvas').focus({preventScroll:true});const p=canvasPoint(e);if(!p)return;
 drag={kind:'marquee',pointer:e.pointerId,start:{x:p.x,y:p.y},end:{x:p.x,y:p.y},additive:e.shiftKey||e.ctrlKey||e.metaKey,base:[...selection]};
 $('layout-canvas').setPointerCapture(e.pointerId);
});
$('layout-canvas').addEventListener('pointermove',e=>{
 if(!drag||drag.pointer!==e.pointerId||!layout)return;const p=canvasPoint(e);if(!p)return;
 if(drag.kind==='marquee'){drag.end={x:p.x,y:p.y};drawOverlay([],tools.marquee(drag.start,drag.end));return;}
 const r=tools.snapBox(drag.box,drag.box.x+p.x-drag.startX,drag.box.y+p.y-drag.startY,{canvas:layout,others:drag.others,grid:editorPrefs.grid,snapGrid:editorPrefs.snapGrid,guides:editorPrefs.guides,bypass:e.altKey});
 drag.dx=r.x-drag.box.x;drag.dy=r.y-drag.box.y;
 for(const i of drag.items)i.element?.setAttribute('transform','translate('+(i.x+drag.dx)+' '+(i.y+drag.dy)+')');
 drawOverlay(r.guides);
});
$('layout-canvas').addEventListener('pointerup',e=>{
 if(!drag||drag.pointer!==e.pointerId)return;const d=drag;drag=null;
 if(d.kind==='marquee'){
  const area=tools.marquee(d.start,d.end);
  if(area.w<2&&area.h<2){if(!d.additive)selection=[];}
  else{const hits=tools.hitTest(area,layout.controls).map(i=>controlKey(layout.controls[i]));selection=d.additive?[...new Set([...d.base,...hits])]:hits;}
  drawDesigner();return;
 }
 if(d.dx||d.dy)editLayout(()=>{for(const i of d.items){const c=layout.controls.find(c=>controlKey(c)===i.key);if(c){c.x=i.x+d.dx;c.y=i.y+d.dy;}}});
 else{if(d.wasGroup)selection=[d.id];drawDesigner();}
});
$('layout-canvas').addEventListener('pointercancel',()=>{drag=null;drawDesigner();});
function applyPositions(items,positions,message){
 if(!items.length)return;
 if(items.every((c,i)=>c.x===positions[i].x&&c.y===positions[i].y)){layoutStatus(message+' (no change).');return;}
 editLayout(()=>{items.forEach((c,i)=>{c.x=positions[i].x;c.y=positions[i].y;});});layoutStatus(message+'.');
}
for(const mode of tools.ALIGN)$('layout-align-'+mode).onclick=()=>{const items=selectedControls();if(items.length>=2)applyPositions(items,tools.align(items,mode,layout),'Aligned '+items.length+' controls '+mode);};
for(const [id,axis] of [['h','horizontal'],['v','vertical']])$('layout-distribute-'+id).onclick=()=>{const items=selectedControls();if(items.length>=3)applyPositions(items,tools.distribute(items,axis,layout),'Distributed '+items.length+' controls '+axis+'ly');};
function snapshot(c){return {binding:controlKey(c),moduleId:c.moduleId,key:c.key||'value',type:c.type,label:c.label,x:c.x,y:c.y};}
function insertCopies(sources,verb){
 if(!layout||!sources.length)return;
 const plan=tools.planCopies(sources,{free:freeBindings(),used:layout.controls.map(controlKey),canvas:layout,offset:editorPrefs.grid*2,limit:controlLimit(),count:layout.controls.length});
 const rebound=plan.created.filter(c=>!c.kept).length,blocked=plan.skipped.length;
 if(plan.created.length)editLayout(()=>{for(const c of plan.created)layout.controls.push({moduleId:c.moduleId,...(layout.version===2?{key:c.key}:{}),type:c.type,label:c.label,x:c.x,y:c.y});selection=plan.created.map(c=>c.binding);});
 const parts=[];
 if(plan.created.length)parts.push(verb+' '+plan.created.length+' control'+(plan.created.length>1?'s':'')+'.');
 if(rebound)parts.push(rebound+' bound to the next unbound parameter (each parameter can have only one control).');
 if(blocked)parts.push(blocked+' not '+verb.toLowerCase()+': '+(plan.skipped.some(s=>s.reason==='limit')?'control limit reached.':'no unbound parameters left; add a DSP module first.'));
 layoutStatus(parts.join(' '));
}
function copySelection(){const items=selectedControls();if(!items.length)return;clipboard=items.map(snapshot);drawDesigner();layoutStatus('Copied '+items.length+' control'+(items.length>1?'s':'')+'.');}
$('layout-duplicate').onclick=()=>insertCopies(selectedControls().map(snapshot),'Duplicated');
$('layout-copy').onclick=copySelection;
$('layout-paste').onclick=()=>insertCopies(clipboard,'Pasted');
function removeSelection(){const items=selectedControls();if(items.length)editLayout(()=>{layout.controls=layout.controls.filter(x=>!items.includes(x));selection=[];});}
function nudge(dx,dy){const items=selectedControls();if(items.length)applyPositions(items,tools.moveGroup(items,dx,dy,layout),'Moved '+items.length+' control'+(items.length>1?'s':''));}
$('layout-canvas').addEventListener('keydown',e=>{
 if(!layout||drag)return;const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 const arrows={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
 if(arrows[k]&&!mod&&!e.altKey){e.preventDefault();const s=e.shiftKey?editorPrefs.grid:1;nudge(arrows[k][0]*s,arrows[k][1]*s);}
 else if(mod&&!e.altKey&&k==='d'){e.preventDefault();$('layout-duplicate').click();}
 else if(mod&&!e.altKey&&k==='c'){e.preventDefault();copySelection();}
 else if(mod&&!e.altKey&&k==='v'){e.preventDefault();$('layout-paste').click();}
 else if(mod&&!e.altKey&&k==='a'){e.preventDefault();selection=layout.controls.map(controlKey);drawDesigner();}
 else if(mod&&!e.altKey&&k==='z'){e.preventDefault();if(e.shiftKey)history(layoutFuture,layoutPast);else history(layoutPast,layoutFuture);}
 else if(mod&&!e.altKey&&k==='y'){e.preventDefault();history(layoutFuture,layoutPast);}
 else if((k==='delete'||k==='backspace')&&!mod){e.preventDefault();removeSelection();}
 else if(k==='escape'){selection=[];drawDesigner();}
});
function syncPrefs(){$('layout-grid-size').value=editorPrefs.grid;$('layout-show-grid').checked=editorPrefs.showGrid;$('layout-snap-grid').checked=editorPrefs.snapGrid;$('layout-guides').checked=editorPrefs.guides;}
$('layout-grid-size').onchange=()=>{const v=$('layout-grid-size').valueAsNumber;if(!Number.isInteger(v)||v<tools.GRID_MIN||v>tools.GRID_MAX){layoutStatus('Grid size must be '+tools.GRID_MIN+'–'+tools.GRID_MAX+' px.');syncPrefs();return;}editorPrefs.grid=v;savePrefs();drawDesigner();};
for(const [id,key] of [['layout-show-grid','showGrid'],['layout-snap-grid','snapGrid'],['layout-guides','guides']])$(id).onchange=()=>{editorPrefs[key]=$(id).checked;savePrefs();drawDesigner();};
syncPrefs();
$('layout-new').onclick=()=>editLayout(()=>{
 layout={version:schema,width:640,height:360,background:'#202024',accent:'#dcef48',controls:[]};selection=[];
});
$('layout-undo').onclick=()=>history(layoutPast,layoutFuture);
$('layout-redo').onclick=()=>history(layoutFuture,layoutPast);
for(const [id,key] of [['layout-bg','background'],['layout-accent','accent']])$(id).onchange=()=>{const value=$(id).value;editLayout(()=>{layout[key]=value;});};
$('layout-resize').onclick=()=>{
 const w=$('layout-width').valueAsNumber,h=$('layout-height').valueAsNumber;
 if(!Number.isInteger(w)||w<320||w>1200||!Number.isInteger(h)||h<240||h>(schema===2?1200:800)){layoutStatus('Width 320–1200; height 240–'+(schema===2?1200:800)+'.');return;}
 editLayout(()=>{layout.width=w;layout.height=h;for(const c of layout.controls){c.x=clamp(c.x,0,w-CONTROL_W);c.y=clamp(c.y,0,h-CONTROL_H);}});layoutStatus('Canvas resized.');
};
$('layout-add').onclick=()=>{
 const chosen=$('layout-module').value;let m,key;
 for(const mod of modules)for(const k of keysFor(mod))if(binding(mod.id,k)===chosen){m=mod;key=k;}
 if(!m||layout.controls.some(c=>controlKey(c)===chosen))return;
 if(layout.controls.length>=controlLimit()){layoutStatus('Control limit reached ('+controlLimit()+').');return;}
 editLayout(()=>{const i=layout.controls.length,cols=Math.max(1,Math.floor(layout.width/104));layout.controls.push({moduleId:m.id,...(schema===2?{key}:{}),type:'knob',label:specFor(m,key).label.slice(0,40),x:clamp((i%cols)*104,0,layout.width-CONTROL_W),y:clamp(Math.floor(i/cols)*108,0,layout.height-CONTROL_H)});selection=[chosen];});

};
$('layout-apply').onclick=()=>{
 const c=bound();if(!c)return;const label=$('layout-label').value.trim(),x=$('layout-x').valueAsNumber,y=$('layout-y').valueAsNumber,type=$('layout-type').value;
 if(!label||label.length>40||/[\x00-\x1f\x7f]/.test(label)||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>layout.width-CONTROL_W||y>layout.height-CONTROL_H){layoutStatus('Enter a valid label and on-canvas integer coordinates.');return;}
 editLayout(()=>Object.assign(c,{label,x,y,type}));layoutStatus('Control updated.');
};
$('layout-value').oninput=()=>{
 const c=bound(),m=c&&modules.find(m=>m.id===c.moduleId);if(!m)return;const v=$('layout-value').valueAsNumber;
 if(!Number.isFinite(v))return;const key=c.key||'value',spec=specFor(m,key);m[key]=clamp(v,spec.min,spec.max);invalidate();chain();
};
$('layout-remove').onclick=()=>{const c=bound();if(c)editLayout(()=>{layout.controls=layout.controls.filter(x=>x!==c);selection=[];});};
syncSchema();chain();

const buildStages=['toolchain','source','configure','compile','validate','export'];
function paintBuild(stage,done=false){$('build-stages').replaceChildren(...buildStages.map((s,i)=>{const li=document.createElement('li');li.textContent=s+' — '+(done||i<buildStages.indexOf(stage)?'complete':s===stage?'running':'pending');return li;}));}
const builtArtifacts=new Map();
const buildLabels={clap:'CLAP',vst3:'VST3',auv2:'AUv2',standalone:'Standalone'};
function selectBuild(){const f=$('build-format').value;$('build-au-codes').hidden=f!=='auv2';$('build-start').textContent='Build '+buildLabels[f];$('build-artifact').textContent=builtArtifacts.get(f)||'';$('build-reveal').disabled=!builtArtifacts.has(f);}
$('build-format').onchange=selectBuild;
api.buildPlatform().then(p=>{$('build-format').querySelector('[value=auv2]').disabled=p!=='darwin';}).catch(()=>{});
selectBuild();paintBuild('');
api.onBuildStage(stage=>{if(buildStages.includes(stage)){paintBuild(stage);$('build-status').textContent='Building: '+stage; }});
$('build-start').onclick=async()=>{
 const b=$('build-start');if(b.disabled)return;let snapshot;try{snapshot=project();}catch(e){$('build-status').textContent=e.message;return;}const format=$('build-format').value;builtArtifacts.delete(format);$('build-artifact').textContent='';$('build-format').disabled=true;b.disabled=true;$('build-cancel').disabled=false;$('build-reveal').disabled=true;$('export-source').disabled=true;$('build-errors').hidden=true;$('build-log').textContent='';paintBuild('');
 $('build-status').textContent='Choose build destination…';
 try{const result=await api.startBuild(snapshot,$('export-identity').value.trim(),$('build-folder').value,format,$('build-manufacturer').value,$('build-subtype').value);
 if(result.ok){builtArtifacts.set(format,result.artifact);$('build-artifact').textContent=result.artifact;paintBuild('',true);$('build-status').textContent='Build complete: '+result.artifact;$('build-reveal').disabled=false;}
 else{$('build-status').textContent='Build '+(result.reason==='cancelled'?'cancelled':'failed: '+result.reason);$('build-log').textContent=(result.stage?'Stage: '+result.stage+'\n':'')+(result.log||JSON.stringify(result.issues||[],null,2));$('build-errors').hidden=result.reason==='cancelled';}
 }catch(e){$('build-status').textContent='Build failed';$('build-log').textContent=e.message;$('build-errors').hidden=false;}
 finally{$('build-format').disabled=false;b.disabled=false;$('build-cancel').disabled=true;$('export-source').disabled=false;}
};
$('build-cancel').onclick=async()=>{try{await api.cancelBuild();$('build-status').textContent='Cancellation requested…';}catch(e){$('build-status').textContent=e.message;}};
$('build-reveal').onclick=async()=>{try{await api.revealBuild($('build-format').value);}catch(e){$('build-status').textContent=e.message;}};
