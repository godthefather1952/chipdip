'use strict';
const $=id=>document.getElementById(id),api=window.chipdip;
const config={"gain":{"min":-36,"max":12,"label":"Gain (dB)","step":0.1,"value":0},"lowpass":{"min":40,"max":18000,"label":"Low-pass (Hz)","step":1,"value":1500},"saturation":{"min":1,"max":8,"label":"Saturation (drive)","step":0.1,"value":2},"highpass":{"min":40,"max":18000,"label":"High-pass (Hz)","step":1,"value":100},"compressor":{"min":-60,"max":0,"label":"Compressor threshold (dB)","step":0.1,"value":-18},"limiter":{"min":-24,"max":0,"label":"Peak clipper (dB)","step":0.1,"value":-1},"gate":{"min":-60,"max":0,"label":"Gate threshold (dB)","step":0.1,"value":-45},"delay":{"min":1,"max":100,"label":"Delay (ms)","step":1,"value":75},"tremolo":{"min":0.1,"max":10,"label":"Tremolo (Hz)","step":0.1,"value":3},"chorus":{"min":0.1,"max":10,"label":"Chorus (Hz)","step":0.1,"value":0.8},"ambience":{"min":0,"max":0.75,"label":"Comb ambience (feedback)","step":0.01,"value":0.5},"dc_blocker":{"min":5,"max":100,"label":"DC blocker cutoff (Hz)","step":1,"value":20},"stereo_width":{"min":0,"max":2,"label":"Stereo width","step":0.01,"value":1},"stereo_balance":{"min":-1,"max":1,"label":"Stereo balance","step":0.01,"value":0},"low_shelf":{"min":40,"max":18000,"label":"Low shelf (Hz)","step":1,"value":250},"high_shelf":{"min":40,"max":18000,"label":"High shelf (Hz)","step":1,"value":4000},"parametric_bell":{"min":40,"max":18000,"label":"Bell (Hz)","step":1,"value":1000},"notch":{"min":40,"max":18000,"label":"Notch (Hz)","step":1,"value":1000},"bandpass":{"min":40,"max":18000,"label":"Band-pass (Hz)","step":1,"value":1000},"allpass":{"min":40,"max":18000,"label":"All-pass (Hz)","step":1,"value":1000},"studio_compressor":{"min":-60,"max":0,"label":"Studio compressor threshold (dB)","step":0.1,"value":-18},"lookahead_limiter":{"min":-24,"max":0,"label":"Lookahead limiter ceiling (dB)","step":0.1,"value":-1},"studio_gate":{"min":-80,"max":0,"label":"Studio gate threshold (dB)","step":0.1,"value":-45},"downward_expander":{"min":-80,"max":0,"label":"Downward expander threshold (dB)","step":0.1,"value":-35},"resonant_lowpass":{"min":40,"max":18000,"label":"Resonant low-pass (Hz)","step":1,"value":1500},"resonant_highpass":{"min":40,"max":18000,"label":"Resonant high-pass (Hz)","step":1,"value":100},"tilt_eq":{"min":40,"max":18000,"label":"Tilt pivot (Hz)","step":1,"value":1000},"lowpass_24":{"min":40,"max":18000,"label":"24 dB low-pass (Hz)","step":1,"value":1500},"highpass_24":{"min":40,"max":18000,"label":"24 dB high-pass (Hz)","step":1,"value":100},"de_esser":{"min":-60,"max":0,"label":"De-esser threshold (dB)","step":0.1,"value":-30},"soft_clipper":{"min":-24,"max":0,"label":"Soft clip ceiling (dB)","step":0.1,"value":-6},"hard_clipper":{"min":-24,"max":0,"label":"Hard clip ceiling (dB)","step":0.1,"value":-6},"overdrive":{"min":0,"max":36,"label":"Overdrive drive (dB)","step":0.1,"value":12},"tube_saturation":{"min":0,"max":24,"label":"Tube drive (dB)","step":0.1,"value":6},"tape_saturation":{"min":0,"max":24,"label":"Tape drive (dB)","step":0.1,"value":6},"waveshaper":{"min":0,"max":0.95,"label":"Waveshaper amount","step":0.01,"value":0.5},"bitcrusher":{"min":1,"max":16,"label":"Bit depth","step":0.1,"value":8},"sample_rate_reducer":{"min":100,"max":48000,"label":"Hold rate (Hz)","step":1,"value":8000},"vibrato":{"min":0.1,"max":10,"label":"Vibrato rate (Hz)","step":0.01,"value":5},"flanger":{"min":0.05,"max":5,"label":"Flanger rate (Hz)","step":0.01,"value":0.3},"phaser":{"min":0.05,"max":5,"label":"Phaser rate (Hz)","step":0.01,"value":0.5},"ring_modulator":{"min":20,"max":2000,"label":"Ring carrier (Hz)","step":1,"value":440},"auto_filter":{"min":0.05,"max":10,"label":"Auto-filter rate (Hz)","step":0.01,"value":1},"harmonic_tremolo":{"min":0.1,"max":10,"label":"Harmonic tremolo rate (Hz)","step":0.01,"value":3},"auto_pan":{"min":0.1,"max":10,"label":"Auto-pan rate (Hz)","step":0.01,"value":1},"stereo_tremolo":{"min":0.1,"max":20,"label":"Stereo tremolo rate (Hz)","step":0.01,"value":4},"rotary_speaker":{"min":0.1,"max":8,"label":"Rotary speed (Hz)","step":0.01,"value":1.5},"ping_pong_delay":{"min":10,"max":1000,"label":"Ping-pong delay (ms)","step":1,"value":250},"feedback_delay":{"min":1,"max":100,"label":"Feedback delay (ms)","step":1,"value":75},"transient_shaper":{"min":-18,"max":18,"label":"Transient attack (dB)","step":0.1,"value":0},"upward_compressor":{"min":-60,"max":0,"label":"Upward compressor threshold (dB)","step":0.1,"value":-30},"plate_reverb":{"min":0.2,"max":6,"label":"Plate decay (s)","step":0.01,"value":1.8},"room_reverb":{"min":0.15,"max":3,"label":"Room decay (s)","step":0.01,"value":0.7},"hall_reverb":{"min":0.5,"max":12,"label":"Hall decay (s)","step":0.01,"value":3.5},"pan":{"min":-1,"max":1,"label":"Pan (constant power)","step":0.01,"value":0},"mono":{"min":0,"max":2,"label":"Mono source (0 sum, 1 left, 2 right)","step":1,"value":0},"polarity_invert":{"min":0,"max":3,"label":"Polarity (0 none, 1 L, 2 R, 3 both)","step":1,"value":3},"mid_side":{"min":-18,"max":18,"label":"Mid level (dB)","step":0.1,"value":0},"graphic_eq":{"min":-12,"max":12,"label":"Graphic EQ 62.5 Hz (dB)","step":0.1,"value":0}};
const extraConfig={"low_shelf":{"gain":{"min":-18,"max":18,"default":0,"label":"Gain (dB)","step":0.1,"smoothingMs":5},"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"high_shelf":{"gain":{"min":-18,"max":18,"default":0,"label":"Gain (dB)","step":0.1,"smoothingMs":5},"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"parametric_bell":{"gain":{"min":-18,"max":18,"default":0,"label":"Gain (dB)","step":0.1,"smoothingMs":5},"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"notch":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"bandpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"allpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"studio_compressor":{"ratio":{"min":1,"max":20,"default":4,"label":"Ratio","step":0.1,"smoothingMs":5},"attack":{"min":0.1,"max":100,"default":10,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5},"makeup":{"min":-12,"max":24,"default":0,"label":"Makeup (dB)","step":0.1,"smoothingMs":5}},"lookahead_limiter":{"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5}},"studio_gate":{"attack":{"min":0.1,"max":100,"default":2,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5},"range":{"min":0,"max":80,"default":80,"label":"Range (dB)","step":0.1,"smoothingMs":5}},"downward_expander":{"ratio":{"min":1,"max":8,"default":2,"label":"Ratio","step":0.1,"smoothingMs":5},"attack":{"min":0.1,"max":100,"default":10,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5},"range":{"min":0,"max":80,"default":60,"label":"Range (dB)","step":0.1,"smoothingMs":5}},"resonant_lowpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"resonant_highpass":{"q":{"min":0.25,"max":8,"default":0.7071067811865476,"label":"Q","step":0.001,"smoothingMs":5}},"tilt_eq":{"gain":{"min":-18,"max":18,"default":0,"label":"Tilt (dB)","step":0.1,"smoothingMs":5}},"de_esser":{"frequency":{"min":2000,"max":12000,"default":6000,"label":"Detector (Hz)","step":1,"smoothingMs":5},"attack":{"min":0.1,"max":100,"default":2,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":60,"label":"Release (ms)","step":1,"smoothingMs":5},"range":{"min":0,"max":80,"default":12,"label":"Range (dB)","step":0.1,"smoothingMs":5}},"ping_pong_delay":{"feedback":{"min":0,"max":0.95,"default":0.25,"label":"Feedback","step":0.01,"smoothingMs":5}},"feedback_delay":{"feedback":{"min":0,"max":0.95,"default":0.25,"label":"Feedback","step":0.01,"smoothingMs":5}},"transient_shaper":{"gain":{"min":-18,"max":18,"default":0,"label":"Sustain (dB)","step":0.1,"smoothingMs":5}},"upward_compressor":{"ratio":{"min":1,"max":20,"default":4,"label":"Ratio","step":0.1,"smoothingMs":5},"attack":{"min":0.1,"max":100,"default":10,"label":"Attack (ms)","step":0.1,"smoothingMs":5},"release":{"min":5,"max":1000,"default":100,"label":"Release (ms)","step":1,"smoothingMs":5},"range":{"min":0,"max":24,"default":12,"label":"Maximum lift (dB)","step":0.1,"smoothingMs":5}},"plate_reverb":{"damping":{"min":0,"max":1,"default":0.35,"label":"High-frequency damping","step":0.01,"smoothingMs":5}},"room_reverb":{"damping":{"min":0,"max":1,"default":0.35,"label":"High-frequency damping","step":0.01,"smoothingMs":5}},"hall_reverb":{"damping":{"min":0,"max":1,"default":0.35,"label":"High-frequency damping","step":0.01,"smoothingMs":5}},"mid_side":{"gain":{"min":-18,"max":18,"default":0,"label":"Side level (dB)","step":0.1,"smoothingMs":5}},"graphic_eq":{"graphic_band_125":{"min":-12,"max":12,"default":0,"label":"125 Hz (dB)","step":0.1,"smoothingMs":5},"graphic_band_250":{"min":-12,"max":12,"default":0,"label":"250 Hz (dB)","step":0.1,"smoothingMs":5},"graphic_band_500":{"min":-12,"max":12,"default":0,"label":"500 Hz (dB)","step":0.1,"smoothingMs":5},"graphic_band_1000":{"min":-12,"max":12,"default":0,"label":"1000 Hz (dB)","step":0.1,"smoothingMs":5},"graphic_band_2000":{"min":-12,"max":12,"default":0,"label":"2000 Hz (dB)","step":0.1,"smoothingMs":5},"graphic_band_4000":{"min":-12,"max":12,"default":0,"label":"4000 Hz (dB)","step":0.1,"smoothingMs":5},"graphic_band_8000":{"min":-12,"max":12,"default":0,"label":"8000 Hz (dB)","step":0.1,"smoothingMs":5}}};
const v2Only=new Set(["dc_blocker","stereo_width","stereo_balance","low_shelf","high_shelf","parametric_bell","notch","bandpass","allpass","studio_compressor","lookahead_limiter","studio_gate","downward_expander","resonant_lowpass","resonant_highpass","tilt_eq","lowpass_24","highpass_24","de_esser","soft_clipper","hard_clipper","overdrive","tube_saturation","tape_saturation","waveshaper","bitcrusher","sample_rate_reducer","vibrato","flanger","phaser","ring_modulator","auto_filter","harmonic_tremolo","auto_pan","stereo_tremolo","rotary_speaker","ping_pong_delay","feedback_delay","transient_shaper","upward_compressor","plate_reverb","room_reverb","hall_reverb","pan","mono","polarity_invert","mid_side","graphic_eq"]);
const keysFor=m=>schema===2?['value','mix',...Object.keys(extraConfig[m.kind]||{})]:['value'];
const extrasFor=(kind,parameters={})=>Object.fromEntries(Object.entries(extraConfig[kind]||{}).map(([k,s])=>[k,parameters[k]??s.default]));
let schema=1;
const binding=(id,key='value')=>schema===1?id:JSON.stringify([id,key]);
const controlKey=c=>binding(c.moduleId,c.key||'value');
const specFor=(m,key)=>key==='mix'?{min:0,max:1,step:.01,label:config[m.kind].label+' · Wet mix'}:key==='value'?config[m.kind]:{...extraConfig[m.kind][key],label:config[m.kind].label+' · '+extraConfig[m.kind][key].label};
let modules=[{id:'gain-1',kind:'gain',value:0}],url=null,wavUrls=[];
let layout=null,selection=[],clipboard=[],layoutPast=[],layoutFuture=[],drag=null;
// Editor-only layer view state (hidden/locked bindings) and artboard zoom; never saved in the layout.
let view={hidden:[],locked:[]},zoom=1,zoomMode='fit',pan=null,spaceHeld=false;
const maxChainParameters=96;
const parameterCount=(items=modules)=>items.reduce((n,m)=>n+keysFor(m).length,0);
function updateCapacity(){ $('schema-status').textContent=schema===2?'Project V2 · '+parameterCount()+'/'+maxChainParameters+' DSP parameters':'Project V1 · legacy values';}
function status(s){$('status').textContent=s;}
function project(){const count=parameterCount();if(count>maxChainParameters)throw Error('Chain has '+count+' DSP parameters; maximum '+maxChainParameters+'. Remove a module.');const p={version:schema,name:$('name').value,toneHz:$('hz').valueAsNumber,inputDb:$('db').valueAsNumber,modules:schema===2?modules.map(m=>({id:m.id,kind:m.kind,parameters:Object.fromEntries(keysFor(m).map(k=>[k,m[k]??(k==='mix'?1:specFor(m,k).default)]))})):modules.map(({id,kind,value})=>({id,kind,value}))};if(layout)p.layout=structuredClone(layout);return p;}
function invalidate(){clearWav();$('studio-meter-status').textContent='Render a native tone to measure its preview PCM.';$('studio-meter').getContext('2d').clearRect(0,0,640,140);$('remember').disabled=true;$('metrics').textContent='';$('audio').pause();$('audio').removeAttribute('src');$('audio').load();if(url){URL.revokeObjectURL(url);url=null;}}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;}
function chain(){$('chain').replaceChildren();modules.forEach((m,i)=>{const d=document.createElement('div');d.className='stage';d.draggable=true;d.addEventListener('dragstart',e=>{e.dataTransfer.setData('application/x-chipdip-module',m.id);e.dataTransfer.effectAllowed='move';});d.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-chipdip-module')){e.preventDefault();e.dataTransfer.dropEffect='move';}});d.addEventListener('drop',e=>{if(!e.dataTransfer.types.includes('application/x-chipdip-module'))return;e.preventDefault();e.stopPropagation();const source=modules.findIndex(x=>x.id===e.dataTransfer.getData('application/x-chipdip-module'));if(source<0||source===i)return;const [item]=modules.splice(source,1);modules.splice(i,0,item);invalidate();chain();});const c=config[m.kind];const title=document.createElement('span');title.textContent=c.label;const input=document.createElement('input');input.type='number';input.min=c.min;input.max=c.max;input.step=c.step;input.value=m.value;input.setAttribute('aria-label',c.label);input.oninput=()=>{m.value=input.valueAsNumber;invalidate();drawDesigner();};const move=delta=>{const j=i+delta;if(j>=0&&j<modules.length){[modules[i],modules[j]]=[modules[j],modules[i]];invalidate();chain();}};d.append(title,input);if(schema===2){const mix=document.createElement('input');mix.type='number';mix.min=0;mix.max=1;mix.step=.01;mix.value=m.mix??1;mix.setAttribute('aria-label',c.label+' wet mix');mix.dataset.parameter='mix';mix.oninput=()=>{m.mix=mix.valueAsNumber;invalidate();drawDesigner();};const label=document.createElement('label');label.textContent='Wet mix';label.append(mix);d.append(label);for(const key of Object.keys(extraConfig[m.kind]||{})){const spec=specFor(m,key),field=document.createElement('input'),label=document.createElement('label');field.type='number';field.min=spec.min;field.max=spec.max;field.step=spec.step;field.value=m[key];field.dataset.parameter=key;field.setAttribute('aria-label',spec.label);field.oninput=()=>{m[key]=field.valueAsNumber;invalidate();drawDesigner();};label.textContent=extraConfig[m.kind][key].label;label.append(field);d.append(label);}}d.append(button('↑',()=>move(-1)),button('↓',()=>move(1)),button('×',()=>{modules.splice(i,1);invalidate();chain();}));$('chain').append(d);});reconcileDesigner();drawDesigner();updateCapacity();if(typeof graphChainChanged==='function')graphChainChanged();}
function load(p,session=null){$('name').value=p.name;$('hz').value=p.toneHz;$('db').value=p.inputDb;schema=p.version;modules=p.modules.map(m=>({id:m.id,kind:m.kind,value:schema===2?m.parameters.value:m.value,mix:schema===2?(m.parameters.mix??1):1,...extrasFor(m.kind,m.parameters)}));layout=p.layout?structuredClone(p.layout):null;if(schema===2&&layout?.version===1){layout.version=2;layout.controls=layout.controls.map(c=>({...c,key:'value'}));}syncSchema();selection=[];clipboard=[];layoutPast=[];layoutFuture=[];view={hidden:[],locked:[]};zoomMode='fit';invalidate();if(typeof graphProjectLoaded==='function')graphProjectLoaded(session);chain();}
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
function graphGuard(){const m=typeof graphBlocks==='function'?graphBlocks():null;if(m)throw Error(m);}
async function run(fn){try{await fn();}catch(e){status(e.message||String(e));}}
for(const id of ['name','hz','db'])$(id).oninput=invalidate;
$('add').onclick=()=>{const k=$('kind').value;const count=parameterCount([...modules,{kind:k}]);if(count>maxChainParameters){status('Chain has '+count+' DSP parameters; maximum '+maxChainParameters+'. Remove a module.');return;}if(modules.length>=16){status('Maximum 16 modules.');return;}if(v2Only.has(k)&&schema!==2){status('Enable V2 to use this module.');return;}modules.push({id:crypto.randomUUID(),kind:k,value:config[k].value,mix:1,...extrasFor(k)});invalidate();chain();};
$('save').onclick=()=>run(async()=>{await graphQueue;if(await api.save(project(),(graphRestored||graphEdited||graphSession?.revision)?graphSession:null))status('Project saved.');});
$('open').onclick=()=>run(async()=>{const r=await api.open();if(!r)return;if(r.status==='ok'){load(r.project,r.session);status('Project opened.');if(r.newerRevision)showRecovery('A newer revision from an interrupted save was found. The opened file is unchanged.',[r.newerRevision]);else $('recovery').hidden=true;}else{showRecovery('This project file could not be opened ('+r.error+'). It has not been changed. Restore the last valid revision:',r.revisions);status('Project could not be opened: '+r.error+(r.revisions.length?' Recovery is available.':''));}});
function showRecovery(message,revisions){const list=$('recovery-list');$('recovery-message').textContent=message;list.replaceChildren();if(!revisions.length)list.textContent='No valid restore points exist for this project.';for(const r of revisions){const d=document.createElement('div');d.className='entry';const name=document.createElement('strong');name.textContent=r.valid?r.name:'Damaged restore point';const detail=document.createElement('small');detail.textContent=new Date(r.savedAt).toLocaleString()+(r.valid?' · V'+r.version+' · '+r.modules+' modules':' · cannot be restored');d.append(name,detail);if(r.valid){const b=button('Restore',()=>run(async()=>{const p=await api.restoreRevision(r.id);load(p.project??p,p.session??null);$('recovery').hidden=true;status('Restored revision from '+new Date(r.savedAt).toLocaleString()+'.');}));b.dataset.revision=r.id;d.append(b);}list.append(d);}$('recovery').hidden=false;}
$('revisions').onclick=()=>run(async()=>showRecovery('Restore points for the current project (newest first). Restoring keeps the current file as a restore point.',await api.revisions()));
$('recovery-close').onclick=()=>{$('recovery').hidden=true;};
let sourceViewEpoch=0;
async function readSource(){
 const epoch=++sourceViewEpoch,name=$('source-file').value;$('source-text').value='';
 try{const r=await api.sourceRead(name);if(epoch!==sourceViewEpoch)return;$('source-text').value=r.text;$('source-status').textContent=r.name+' · '+r.bytes+' bytes · SHA-256 '+r.sha256;}catch(e){if(epoch===sourceViewEpoch)$('source-status').textContent=e.message;}
}
async function refreshSource(){
 const epoch=++sourceViewEpoch,select=$('source-file');select.disabled=true;select.replaceChildren();$('source-text').value='';
 try{const files=await api.sourceList();if(epoch!==sourceViewEpoch)return;for(const f of files.filter(x=>x.readable)){const o=document.createElement('option');o.value=f.name;o.textContent=f.name;select.append(o);}select.disabled=!select.options.length;if(!select.disabled)await readSource();}catch(e){if(epoch===sourceViewEpoch)$('source-status').textContent=e.message;}
}
$('source-file').onchange=readSource;
$('export-source').onclick=async()=>{
 const b=$('export-source');if(b.disabled)return;let snapshot;try{await graphQueue;graphGuard();snapshot=project();}catch(e){$('export-status').textContent=e.message;return;}b.disabled=true;
 $('export-status').textContent='Choose a destination for generated source…';
 try{const r=await api.exportSource(snapshot,$('export-format').value,$('export-identity').value.trim(),$('export-folder').value);
  $('export-status').textContent=r?'Source exported to '+r.destination+'. Build instructions are inside the folder.'+(r.warnings?.length?' Preflight warnings: '+r.warnings.join(' '):''):'Export canceled.';
  if(r)await refreshSource();
 }catch(e){$('export-status').textContent=e.message||'Source export failed.';}finally{$('build-format').disabled=false;b.disabled=false;}
};
$('render').onclick=()=>run(async()=>{await graphQueue;graphGuard();const p=project();invalidate();$('render').disabled=true;status('Rendering native DSP…');try{const r=await api.render(p);await graphQueue;if(graphBlocks()||JSON.stringify(p)!==JSON.stringify(project())){status('Project changed; render again.');return;}url=URL.createObjectURL(new Blob([r.bytes],{type:'audio/wav'}));$('audio').src=url;const m=r.metrics;$('metrics').textContent='Input RMS '+m.inputRmsDb.toFixed(2)+' dBFS | Output RMS '+m.outputRmsDb.toFixed(2)+' dBFS | Pre-protection peak '+m.outputPeakDb.toFixed(2)+' dBFS | Preview-clipped frames '+m.previewClippedFrames;showAnalysis(m);drawStudioMeter(r.meter);$('remember').disabled=false;status('Native render and measurement complete.');}finally{$('render').disabled=false;}});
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
$('preset-save').onclick=()=>presetRun(async()=>{await graphQueue;graphGuard();return api.savePreset($('preset-name').value,project());});
presetRun(()=>api.listPresets());
$('proposal-example').onclick=async()=>{
 try{cancelPreview();const {schema,project}=await api.proposalContract();$('proposal-json').value=JSON.stringify({schema,project},null,2);$('proposal-status').textContent='Example only. Edit it or paste a proposal.';}catch(e){$('proposal-status').textContent=e.message||String(e);}
};
let proposalPreview=null,proposalUndo=null;
$('proposal-undo').onclick=()=>{try{if(!proposalUndo||JSON.stringify(project())!==proposalUndo.applied)throw Error('Project changed; proposal undo is no longer safe.');const prior=proposalUndo.prior;proposalUndo=null;load(prior);cancelPreview();$('proposal-undo').hidden=true;$('proposal-status').textContent='Previous project restored.';}catch(e){proposalUndo=null;$('proposal-undo').hidden=true;$('proposal-status').textContent=e.message;}};
function cancelPreview(){
 proposalPreview=null;
 $('proposal-apply').textContent='Validate and apply';
 $('proposal-cancel').hidden=true;
 $('proposal-status').textContent='';
}
$('proposal-json').oninput=cancelPreview;
$('proposal-cancel').onclick=cancelPreview;
$('proposal-example-v2').onclick=async()=>{
 try{cancelPreview();$('proposal-json').value=JSON.stringify(await api.exampleV2(),null,2);$('proposal-status').textContent='Validate to review changes before applying.';}
 catch(e){$('proposal-status').textContent=e.message;}
};
$('proposal-apply').onclick=async()=>{
 const btn=$('proposal-apply');if(btn.disabled)return;btn.disabled=true;
 const raw=$('proposal-json').value;
 try{
  let p;
  if(raw.length<=32768&&JSON.parse(raw)?.schema==='chipdip.project-proposal.v2'){
   const base=project(),snapshot=JSON.stringify(base),review=proposalPreview;
   const unchanged=()=>raw===$('proposal-json').value&&snapshot===JSON.stringify(project());
   if(!review||review.raw!==raw){
    const {revision,changes}=await api.previewProposal(raw,base);
    if(!unchanged())throw Error('Project or proposal changed. Review again.');
    proposalPreview={revision,raw,snapshot};
    const stages=changes.stages.map(s=>s.op+' '+s.id+' ('+s.module+')'+(s.changed?.length?' '+s.changed.join(', '):''));
    $('proposal-status').textContent=['Full project replacement',...stages,changes.order?'Reorder stages':'',changes.layout?'Replace layout with '+changes.controls+' controls':'',changes.name?'Rename project':'',changes.tone?'Change test tone':''].filter(Boolean).join(' · ');
    btn.textContent='Apply reviewed v2 project';$('proposal-cancel').hidden=false;
    return;
   }
   if(review.snapshot!==snapshot)throw Error('Project changed. Review again.');
   p=await api.applyProposal(base,review.revision);
   if(!unchanged()||review!==proposalPreview)throw Error('Project or proposal changed. Review again.');
  }else p=await api.parseProposal(raw);
  const prior=project();cancelPreview();load(p);proposalUndo={prior,applied:JSON.stringify(project())};$('proposal-undo').hidden=false;$('proposal-status').textContent='Validated project applied. Render to hear it.';
 }catch(e){cancelPreview();$('proposal-status').textContent=e.message||String(e);}finally{btn.disabled=false;}
};

function aiFailureMessage(error){
 const message=String(error?.message||'');
 const messages={
  AI_MODEL_MISSING:'Required model missing. Run: ollama pull qwen2.5-coder:3b',
  AI_TRANSPORT:'Cannot reach local Ollama. Start Ollama and retry.',
  AI_TIMEOUT:'Local AI timed out. Try a shorter prompt or the basic DSP draft. No project changes were applied.',
  AI_RESPONSE_LIMIT:'AI response exceeded the safe size limit. Try a smaller project.',
  AI_RESPONSE:'Local AI returned an incomplete or invalid response. Try a shorter prompt.',
  AI_BUSY:'AI generation is already running.',
  AI_HTTP:'Local Ollama returned an HTTP error. Check the server and retry.',
  AI_PROPOSAL_INVALID:'AI draft did not pass project validation. Try a more specific prompt.'
 };
 const code=Object.keys(messages).find(k=>new RegExp('\\b'+k+'\\b').test(message));
 return code?messages[code]:'Generation failed. No draft was applied. Review the prompt and retry.';
}
async function generateAI(advanced){
 const a=$('ai-generate'),b=$('ai-generate-v2'),description=$('ai-prompt').value;if(a.disabled||b.disabled)return;
 a.disabled=b.disabled=true;$('ai-status').textContent='Checking local Ollama and generating draft…';
 try{
  if(advanced){
   const base=project(),snapshot=JSON.stringify(base),priorRaw=$('proposal-json').value;
   const raw=await api.generateProjectV2(description,base);
   if(snapshot!==JSON.stringify(project())||description!==$('ai-prompt').value||priorRaw!==$('proposal-json').value)throw Error('Project or proposal changed; generate again.');
   cancelPreview();$('proposal-json').value=raw;
  }else{const p=await api.generateProject(description);cancelPreview();$('proposal-json').value=JSON.stringify({schema:'chipdip.project-proposal.v1',project:p},null,2);}
  $('ai-status').textContent='Validated draft ready. Review and click Validate and apply.';
 }catch(e){$('ai-status').textContent=aiFailureMessage(e);}finally{a.disabled=b.disabled=false;}
}
$('ai-generate').onclick=()=>generateAI(false);
$('ai-generate-v2').onclick=()=>generateAI(true);
let abPair=null,abMonitor=null,abTimer=null;
const fmtTime=t=>t.toFixed(3);
function showAB(){
 const m=abMonitor;if(!m){$('wav-ab-state').textContent='Stopped';$('wav-position').textContent='0.000 / 0.000 s';$('wav-seek').value='0';$('wav-play').textContent='Play';return;}
 const t=m.position();
 $('wav-ab-state').textContent=m.state==='playing'?'Playing '+m.side:m.state==='paused'?'Paused '+m.side:'Stopped';
 $('wav-position').textContent=fmtTime(t)+' / '+fmtTime(m.duration)+' s';
 if(document.activeElement!==$('wav-seek'))$('wav-seek').value=String(t);
 $('wav-play').textContent=m.state==='playing'?'Pause':'Play';
 if(m.state==='playing'&&!abTimer)abTimer=setInterval(showAB,50);
 else if(m.state!=='playing'&&abTimer){clearInterval(abTimer);abTimer=null;}
}
function stopAB(){if(abMonitor)abMonitor.stop();showAB();}
function closeAB(){if(abTimer){clearInterval(abTimer);abTimer=null;}if(abMonitor){const m=abMonitor;abMonitor=null;void m.close();}showAB();}
function drawPreviewAnalysis(pair){
 const {analyzePreview}=window.ChipdipPreviewAnalysis,dry=analyzePreview(pair.dry),wet=analyzePreview(pair.wet);
 const fmt=v=>v===null?'silence':v.toFixed(2)+' dBFS',corr=v=>v===null?'n/a':v.toFixed(3);
 $('wav-analysis').textContent=[['Dry',dry],['Wet',wet]].map(([name,a])=>name+' '+a.channels.map((c,i)=>'Ch '+(i+1)+' peak '+fmt(c.peakDbfs)+', RMS '+fmt(c.rmsDbfs)+', full-scale '+c.fullScaleSamples).join(' / ')+' · correlation '+corr(a.correlation)).join(' | ')+' · sample peak, not true peak; RMS, not LUFS. 0–'+(dry.rate/2)+' Hz.';
 for(const id of ['wav-waveform','wav-spectrum']){
  const c=$(id),ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);
  for(const [a,color] of [[dry,'#999999'],[wet,'#dcef48']]){
   const ch=a.channels[0];ctx.strokeStyle=color;ctx.beginPath();
   if(id==='wav-waveform'){ch.wave.forEach((b,i)=>{const x=i*w/ch.wave.length;ctx.moveTo(x,h*(1-b.min)/2);ctx.lineTo(x,h*(1-b.max)/2);});}
   else ch.spectrum.forEach((b,i)=>{const x=i*(w-1)/(ch.spectrum.length-1),y=h-1-Math.max(0,Math.min(1,((b.dbfs??-100)+100)/100))*(h-1);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
   ctx.stroke();
  }
 }
}
function clearWav(){
 closeAB();abPair=null;$('wav-analysis').textContent='';for(const id of ['wav-waveform','wav-spectrum']){const c=$(id);c.getContext('2d').clearRect(0,0,c.width,c.height);}$('wav-match').checked=false;$('wav-match').disabled=true;
 for(const id of ['wav-dry','wav-wet']){const audio=$(id);audio.pause();audio.removeAttribute('src');audio.load();}
 for(const u of wavUrls)URL.revokeObjectURL(u);wavUrls=[];$('wav-preview').hidden=true;$('wav-ab-level').textContent='';
}
function processAudioFile(file){return run(async()=>{
 const b=$('wav-process');if(b.disabled)return;await graphQueue;graphGuard();b.disabled=true;clearWav();
 const p=project();$('wav-status').textContent=file?'Importing local audio…':'Choose an audio file…';
 try{
  const r=await (file?api.dropAudio(p,file):api.processFile(p));
  if(!r){$('wav-status').textContent='Canceled.';return;}
  await graphQueue;if(graphBlocks()||JSON.stringify(p)!==JSON.stringify(project())){$('wav-status').textContent='Project changed; process again.';return;}
  const AB=window.ChipdipPreviewAB,rawPair=AB.prepare(Uint8Array.from(r.dry),Uint8Array.from(r.wet),{expanded:true});
  let pair=rawPair,latencyText='Latency metadata unavailable; A/B is uncompensated.';
  if(Number.isSafeInteger(r.metrics.latencyFrames)){try{pair=AB.alignPair(rawPair,r.metrics.latencyFrames);latencyText='A/B latency: '+r.metrics.latencyFrames+' frames ('+(1000*r.metrics.latencyFrames/rawPair.dry.rate).toFixed(2)+' ms). '+(r.metrics.latencyFrames?'Aligned common interval; final delayed frames were not rendered.':'No compensation needed.')+' Raw audio players and measurements are unchanged.';}catch{latencyText='Latency compensation unavailable for this clip; A/B is uncompensated.';}}
  $('wav-latency').textContent=latencyText;
  for(const [id,bytes] of [['wav-dry',r.dry],['wav-wet',r.wet]]){const u=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));wavUrls.push(u);$(id).src=u;}
  drawPreviewAnalysis(rawPair);
  abPair=pair;$('wav-match').disabled=!pair.available;$('wav-match').checked=pair.available;
  abMonitor=AB.monitor(pair,{createContext:()=>new AudioContext(),matched:pair.available,onchange:showAB});
  $('wav-seek').max=String(abMonitor.duration);$('wav-loop').checked=false;$('wav-loop-start').value='0';$('wav-loop-end').value=String(abMonitor.duration);
  $('wav-ab-level').textContent=AB.describe(pair);
  $('wav-preview').hidden=false;const m=r.metrics;showAB();
  $('wav-metrics').textContent=m.sampleRate+' Hz · '+m.channels+' channels · dry '+m.inputRmsDb.toFixed(2)+' dBFS RMS · wet '+m.outputRmsDb.toFixed(2)+' dBFS RMS · clipped samples '+m.clippedSamples;
  $('wav-status').textContent='Processed locally.';
 }catch(e){clearWav();$('wav-status').textContent=e.message||'Audio processing failed.';}finally{b.disabled=false;}
});}
$('wav-process').onclick=()=>processAudioFile();
const audioDrop=$('wav-drop');
audioDrop.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';audioDrop.classList.add('active');});
audioDrop.addEventListener('dragleave',()=>audioDrop.classList.remove('active'));
audioDrop.addEventListener('drop',e=>{e.preventDefault();audioDrop.classList.remove('active');const files=e.dataTransfer.files;if(files.length!==1){$('wav-status').textContent='Drop exactly one local audio file.';return;}void processAudioFile(files[0]);});
for(const [a,b] of [['wav-dry','wav-wet'],['wav-wet','wav-dry']])$(a).addEventListener('play',()=>{stopAB();$(b).pause();});
async function playAB(){
 const m=abMonitor;if(!m)return;
 for(const id of ['wav-dry','wav-wet'])$(id).pause();
 try{await m.play();}catch(e){if(m===abMonitor){stopAB();$('wav-status').textContent='Synchronized preview failed: '+e.message;}}
}
$('wav-match').onchange=()=>{if(abMonitor)$('wav-match').checked=abMonitor.setMatched($('wav-match').checked);};
$('wav-play').onclick=()=>{if(!abMonitor)return;if(abMonitor.state==='playing')abMonitor.pause();else void playAB();};
$('wav-ab').onclick=()=>{if(!abMonitor)return;if(abMonitor.state==='stopped')void playAB();else abMonitor.toggle();};
$('wav-seek').addEventListener('input',()=>{if(abMonitor)abMonitor.seek($('wav-seek').valueAsNumber);});
function updateLoop(){if(!abMonitor)return;try{abMonitor.setLoop($('wav-loop').checked?{start:$('wav-loop-start').valueAsNumber,end:$('wav-loop-end').valueAsNumber}:null);$('wav-status').textContent=$('wav-loop').checked?'Loop region applied.':'Loop disabled.';}catch(e){$('wav-loop').checked=!!abMonitor.loop;$('wav-status').textContent=e.message;}}
$('wav-loop').onchange=updateLoop;$('wav-loop-apply').onclick=updateLoop;
$('wav-stop').onclick=()=>{stopAB();for(const id of ['wav-dry','wav-wet']){$(id).pause();$(id).currentTime=0;}};

const NS='http://www.w3.org/2000/svg',CONTROL_W=96,CONTROL_H=100,tools=window.ChipdipDesignerTools,editor=window.ChipdipDesignerEditor,panels=window.ChipdipDesignerPanels;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const sizeOf=c=>({w:c.w??CONTROL_W,h:c.h??CONTROL_H});
// Layout v3 (project V2 only) adds per-control w/h and saved hidden/locked flags. A v2 layout is
// upgraded inside the first transaction that needs a v3 field, so that change and the upgrade undo together.
const canUseV3=()=>schema===2&&!!layout&&(layout.version===2||layout.version===3);
function ensureV3(){if(layout.version===2){layout.version=3;for(const c of layout.controls){c.w??=CONTROL_W;c.h??=CONTROL_H;}}}
function svgElement(tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
function syncSchema(){const select=$('kind'),previous=select.value;select.replaceChildren();for(const [kind,spec] of Object.entries(config)){if(schema===1&&v2Only.has(kind))continue;const o=document.createElement('option');o.value=kind;o.textContent=spec.label;select.append(o);}if([...select.options].some(o=>o.value===previous))select.value=previous;$('schema-upgrade').disabled=schema===2;$('schema-status').textContent=schema===2?'Project V2 · module parameters and wet mix':'Project V1 · legacy values';$('layout-height').max=schema===2?1200:800;}
$('schema-upgrade').onclick=()=>{if(schema===2)return;schema=2;for(const m of modules)m.mix=1;if(layout){layout.version=2;layout.controls=layout.controls.map(c=>({...c,key:'value'}));view={hidden:view.hidden.map(id=>binding(id,'value')),locked:view.locked.map(id=>binding(id,'value'))};selection=selection.map(id=>binding(id,'value'));}layoutPast=[];layoutFuture=[];syncSchema();invalidate();chain();};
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
 const keys=layout.controls.map(controlKey),present=new Set(keys);
 // v3 layouts save hidden/locked on the control; older layouts keep them as editor-only view state.
 view=layout.version===3?{hidden:layout.controls.filter(c=>c.hidden).map(controlKey),locked:layout.controls.filter(c=>c.locked).map(controlKey)}:editor.normalizeView(view,keys);
 // Hidden and locked layers cannot be selected, moved, nudged, aligned or deleted on the canvas.
 selection=selection.filter(k=>present.has(k)&&editor.isEditable(view,k));
}
// One history entry = one transaction: the layout plus the editor-only layer view.
const editorSnapshot=()=>({layout:layout?structuredClone(layout):null,view:structuredClone(view)});
function rememberLayout(){layoutPast.push(editorSnapshot());if(layoutPast.length>50)layoutPast.shift();layoutFuture=[];}
function editLayout(fn){rememberLayout();fn();reconcileDesigner();drawDesigner();invalidate();}
// View-only transaction (hide/lock): undoable, but the project data and audio preview are unchanged.
function editView(fn){rememberLayout();fn();reconcileDesigner();drawDesigner();}
function history(from,to){
 if(!from.length)return;to.push(editorSnapshot());const entry=from.pop();layout=entry.layout;view=entry.view;selection=[];reconcileDesigner();drawDesigner();invalidate();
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
  const m=modules.find(x=>x.id===c.moduleId);if(!m||editor.isHidden(view,controlKey(c)))continue;const locked=editor.isLocked(view,controlKey(c));const key=c.key||'value',spec=specFor(m,key),value=m[key],v=Number.isFinite(value)?clamp((value-spec.min)/(spec.max-spec.min),0,1):0;
  const picked=selection.includes(controlKey(c));
  const g=svgElement('g',{transform:'translate('+c.x+' '+c.y+')',tabindex:locked?-1:0,role:'button','aria-label':c.label+(locked?' control, locked':' control, select to edit'),'aria-pressed':picked,'data-module':c.moduleId,'data-parameter':c.key||'value','data-binding':controlKey(c),...(locked?{'data-locked':'true','pointer-events':'none'}:{})});
  // Same scaling rule as the native painters: legacy 96x100 geometry scaled to the control box.
  const {w,h}=sizeOf(c),sx=w/96,sy=h/100,ks=Math.min(sx,sy),cx=w/2;
  g.append(svgElement('rect',{x:1,y:1,width:w-2,height:h-2,rx:8,fill:'#ffffff','fill-opacity':.045,stroke:picked?layout.accent:'#85858b','stroke-opacity':picked?1:.3,'data-role':'box'}));
  if(c.type==='knob'){
   const cy=36*sy;g.append(svgElement('circle',{cx,cy,r:24*ks,fill:'#27282d',stroke:'#666971','stroke-width':2}));
   const ang=(-135+270*v)*Math.PI/180;g.append(svgElement('line',{x1:cx+11*ks*Math.sin(ang),y1:cy-11*ks*Math.cos(ang),x2:cx+21*ks*Math.sin(ang),y2:cy-21*ks*Math.cos(ang),stroke:layout.accent,'stroke-width':4,'stroke-linecap':'round'}));
  }else{
   g.append(svgElement('rect',{x:cx-4,y:10*sy,width:8,height:50*sy,rx:4,fill:'#151518',stroke:'#696973'}));
   g.append(svgElement('rect',{x:cx-12*sx,y:(55-v*43)*sy,width:24*sx,height:8,rx:3,fill:layout.accent}));
  }
  g.append(svgElement('text',{x:cx,y:h-25,'text-anchor':'middle',fill:'#ffffff','font-size':11},c.label.length>13?c.label.slice(0,12)+'…':c.label));
  g.append(svgElement('text',{x:cx,y:h-11,'text-anchor':'middle',fill:layout.accent,'font-size':10},Number.isFinite(value)?Number(value.toFixed(2)):'—'));
  g.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;e.preventDefault();e.stopPropagation();canvas.focus({preventScroll:true});const k=controlKey(c);
   if(e.shiftKey||e.ctrlKey||e.metaKey){selection=selection.includes(k)?selection.filter(x=>x!==k):[...selection,k];drawDesigner();return;}
   const wasGroup=selection.includes(k)&&selection.length>1;if(!selection.includes(k))selection=[k];drawDesigner();
   const point=canvasPoint(e);if(!point)return;
   const items=selectedControls(),elements=new Map(Array.from(canvas.querySelectorAll('g[data-binding]')).map(n=>[n.getAttribute('data-binding'),n]));
   drag={kind:'move',id:k,wasGroup,pointer:e.pointerId,startX:point.x,startY:point.y,items:items.map(i=>({key:controlKey(i),x:i.x,y:i.y,element:elements.get(controlKey(i))})),
    box:tools.bounds(items.map(tools.rectOf)),others:layout.controls.filter(o=>!selection.includes(controlKey(o))&&!editor.isHidden(view,controlKey(o))).map(tools.rectOf),dx:0,dy:0};
   canvas.setPointerCapture(e.pointerId);
  });
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selection=[controlKey(c)];drawDesigner();$('layout-label').focus();}});
  canvas.append(g);
 }
 drawHandles(canvas);
 canvas.append(svgElement('g',{id:'layout-overlay','pointer-events':'none'}));
 const select=$('layout-module'),previous=select.value;select.replaceChildren();
 for(const f of freeBindings()){const o=document.createElement('option');o.value=f.binding;o.textContent=f.label;select.append(o);}
 if(Array.from(select.options).some(o=>o.value===previous))select.value=previous;
 $('layout-add').disabled=!select.options.length;
 const n=selection.length;
 for(const id of ['align-left','align-center','align-right','align-top','align-middle','align-bottom'])$('layout-'+id).disabled=n<2;
 for(const id of ['distribute-h','distribute-v'])$('layout-'+id).disabled=n<3;
 $('layout-duplicate').disabled=$('layout-copy').disabled=!n;$('layout-paste').disabled=!clipboard.length;
 $('layout-select-all').disabled=!layout.controls.some(c=>editor.isEditable(view,controlKey(c)));$('layout-select-none').disabled=!n;
 $('layout-selection').textContent=n?n+' control'+(n===1?'':'s')+' selected':'';
 const c=bound();$('layout-inspector').hidden=!c;
 if(c){
  const m=modules.find(m=>m.id===c.moduleId),key=c.key||'value',spec=specFor(m,key);
  $('layout-label').value=c.label;$('layout-type').value=c.type;$('layout-x').value=c.x;$('layout-y').value=c.y;
  const sz=sizeOf(c),lim=editor.SIZE[c.type];$('layout-x').max=layout.width-sz.w;$('layout-y').max=layout.height-sz.h;
  for(const [id,v,l] of [['layout-w',sz.w,lim.w],['layout-h',sz.h,lim.h]]){const f=$(id);f.readOnly=!canUseV3();f.min=l[0];f.max=l[1];if(document.activeElement!==f)f.value=v;}
  $('layout-size-note').textContent=canUseV3()?'Knob 48–400 × 48–400 px; slider 24–400 × 64–800 px. Drag a corner handle or enter a size.':'Control size is fixed at 96 × 100 in V1 projects. Enable V2 to resize.';
  const range=$('layout-value');range.min=spec.min;range.max=spec.max;range.step='any';range.value=m[key];
  $('layout-value-label').textContent=spec.label+': '+m[key];
  const exact=$('layout-value-number');exact.min=spec.min;exact.max=spec.max;if(document.activeElement!==exact)exact.value=m[key];
 }
 const group=n>1?tools.bounds(selectedControls().map(tools.rectOf)):null;$('layout-group-inspector').hidden=!group;
 if(group){
  $('layout-group-size').textContent=n+' controls · '+group.w+' × '+group.h+' px';
  for(const [id,v,max] of [['layout-group-x',group.x,layout.width-group.w],['layout-group-y',group.y,layout.height-group.h]]){const f=$(id);f.max=max;if(document.activeElement!==f)f.value=v;}
 }
 drawLayers();applyZoom();
 for(const fn of [...changeListeners])try{fn();}catch(e){console.error('Designer panel listener failed: '+e.message);}
}
// Unbound parameters in UI order; each parameter may carry at most one control.
function freeBindings(){
 const used=new Set(layout?layout.controls.map(controlKey):[]),out=[];
 for(const m of modules)for(const key of keysFor(m)){const b=binding(m.id,key);if(!used.has(b))out.push({binding:b,moduleId:m.id,key,label:specFor(m,key).label});}
 return out;
}
// Corner handles for the single selected control (V2 projects). One drag = one undoable resize.
function drawHandles(canvas){
 const c=bound();if(!c||!canUseV3()||!editor.isEditable(view,controlKey(c)))return;
 const {w,h}=sizeOf(c),size=Math.max(6,Math.round(10/zoom)),g=svgElement('g',{id:'layout-handles'});
 for(const corner of tools.CORNERS){
  const hx=c.x+(corner[1]==='e'?w:0),hy=c.y+(corner[0]==='s'?h:0);
  const r=svgElement('rect',{x:hx-size/2,y:hy-size/2,width:size,height:size,fill:layout.accent,stroke:'#141416','stroke-width':1,'data-handle':corner,class:'layout-handle',style:'cursor:'+(corner==='nw'||corner==='se'?'nwse':'nesw')+'-resize'});
  r.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag)return;e.preventDefault();e.stopPropagation();const p=canvasPoint(e);if(!p)return;
   drag={kind:'resize',corner,key:controlKey(c),pointer:e.pointerId,startX:p.x,startY:p.y,orig:{x:c.x,y:c.y,w,h},limits:editor.SIZE[c.type],
    others:layout.controls.filter(o=>o!==c&&!editor.isHidden(view,controlKey(o))).map(tools.rectOf),result:null};
   canvas.setPointerCapture(e.pointerId);
  });
  g.append(r);
 }
 canvas.append(g);
}
function drawOverlay(guides=[],area=null,preview=null){
 const o=$('layout-overlay');if(!o)return;o.replaceChildren();
 for(const g of guides){const a=g.axis==='x'?{x1:g.at,y1:0,x2:g.at,y2:layout.height}:{x1:0,y1:g.at,x2:layout.width,y2:g.at};o.append(svgElement('line',{...a,class:'layout-guide','data-axis':g.axis,stroke:'#ff4fd8','stroke-width':1,'stroke-dasharray':'4 3'}));}

 if(preview)o.append(svgElement('rect',{id:'layout-resize-preview',x:preview.x,y:preview.y,width:preview.w,height:preview.h,fill:'none',stroke:layout.accent,'stroke-width':1.5,'stroke-dasharray':'5 3'}));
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
 if(drag.kind==='resize'){
  const r=tools.resizeBox(drag.orig,drag.corner,p.x-drag.startX,p.y-drag.startY,{canvas:layout,limits:drag.limits,others:drag.others,grid:editorPrefs.grid,snapGrid:editorPrefs.snapGrid,guides:editorPrefs.guides,bypass:e.altKey});
  drag.result=r;drawOverlay(r.guides,null,r);$('layout-selection').textContent=r.w+' × '+r.h;return;
 }
 const r=tools.snapBox(drag.box,drag.box.x+p.x-drag.startX,drag.box.y+p.y-drag.startY,{canvas:layout,others:drag.others,grid:editorPrefs.grid,snapGrid:editorPrefs.snapGrid,guides:editorPrefs.guides,bypass:e.altKey});
 drag.dx=r.x-drag.box.x;drag.dy=r.y-drag.box.y;
 for(const i of drag.items)i.element?.setAttribute('transform','translate('+(i.x+drag.dx)+' '+(i.y+drag.dy)+')');
 drawOverlay(r.guides);
});
$('layout-canvas').addEventListener('pointerup',e=>{
 if(!drag||drag.pointer!==e.pointerId)return;const d=drag;drag=null;
 if(d.kind==='resize'){
  const r=d.result,c=layout.controls.find(x=>controlKey(x)===d.key);
  if(r&&c&&(r.x!==d.orig.x||r.y!==d.orig.y||r.w!==d.orig.w||r.h!==d.orig.h)){editLayout(()=>{ensureV3();Object.assign(c,{x:r.x,y:r.y,w:r.w,h:r.h});});layoutStatus('Control resized to '+r.w+' × '+r.h+'.');}
  else drawDesigner();
  return;
 }
 if(d.kind==='marquee'){
  const area=tools.marquee(d.start,d.end);
  if(area.w<2&&area.h<2){if(!d.additive)selection=[];}
  else{const pickable=layout.controls.filter(c=>editor.isEditable(view,controlKey(c))),hits=tools.hitTest(area,pickable).map(i=>controlKey(pickable[i]));selection=d.additive?[...new Set([...d.base,...hits])]:hits;}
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
function snapshot(c){return {binding:controlKey(c),moduleId:c.moduleId,key:c.key||'value',type:c.type,label:c.label,x:c.x,y:c.y,...(c.w!==undefined?{w:c.w,h:c.h}:{})};}
function insertCopies(sources,verb){
 if(!layout||!sources.length)return;
 const plan=tools.planCopies(sources,{free:freeBindings(),used:layout.controls.map(controlKey),canvas:layout,offset:editorPrefs.grid*2,limit:controlLimit(),count:layout.controls.length});
 const rebound=plan.created.filter(c=>!c.kept).length,blocked=plan.skipped.length;
 if(plan.created.length)editLayout(()=>{for(const c of plan.created)layout.controls.push({moduleId:c.moduleId,...(layout.version>=2?{key:c.key}:{}),type:c.type,label:c.label,x:c.x,y:c.y,...(layout.version===3?{w:c.w??CONTROL_W,h:c.h??CONTROL_H}:{})});selection=plan.created.map(c=>c.binding);});
 const parts=[];
 if(plan.created.length)parts.push(verb+' '+plan.created.length+' control'+(plan.created.length>1?'s':'')+'.');
 if(rebound)parts.push(rebound+' bound to the next unbound parameter (each parameter can have only one control).');
 if(blocked)parts.push(blocked+' not '+verb.toLowerCase()+': '+(plan.skipped.some(s=>s.reason==='limit')?'control limit reached.':'no unbound parameters left; add a DSP module first.'));
 layoutStatus(parts.join(' '));
}
function copySelection(){const items=selectedControls();if(!items.length)return;clipboard=items.map(snapshot);drawDesigner();layoutStatus('Copied '+items.length+' control'+(items.length>1?'s':'')+'.');}
$('layout-duplicate').onclick=()=>insertCopies(selectedControls().map(snapshot),'Duplicated');
$('layout-copy').onclick=copySelection;
function selectAllEditable(){if(!layout||drag)return;selection=layout.controls.map(controlKey).filter(b=>editor.isEditable(view,b));drawDesigner();}
$('layout-select-all').onclick=selectAllEditable;
$('layout-select-none').onclick=()=>{if(!layout||drag)return;selection=[];drawDesigner();};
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
 else if(mod&&!e.altKey&&k==='a'){e.preventDefault();selectAllEditable();}
 else if(mod&&!e.altKey&&(e.code==='BracketRight'||e.code==='BracketLeft')){e.preventDefault();reorderSelection(e.code==='BracketRight'?(e.shiftKey?'front':'forward'):(e.shiftKey?'back':'backward'));}
 else if(mod&&e.shiftKey&&!e.altKey&&(k==='h'||k==='l')){e.preventDefault();const keys=[...selection];if(keys.length)setLayerFlag(k==='h'?'hidden':'locked',keys,true);}
 else if(!mod&&!e.altKey&&(k==='+'||k==='=')){e.preventDefault();setZoom(editor.stepZoom(zoom,1));}
 else if(!mod&&!e.altKey&&k==='-'){e.preventDefault();setZoom(editor.stepZoom(zoom,-1));}
 else if(!mod&&!e.altKey&&k==='0'){e.preventDefault();fitCanvas();}
 else if(!mod&&!e.altKey&&k==='1'){e.preventDefault();setZoom(1);}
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
 const big=layout.controls.find(c=>sizeOf(c).w>w||sizeOf(c).h>h);if(big){layoutStatus('"'+big.label+'" is larger than '+w+' × '+h+'; make it smaller first.');return;}
 editLayout(()=>{layout.width=w;layout.height=h;for(const c of layout.controls){const z=sizeOf(c);c.x=clamp(c.x,0,w-z.w);c.y=clamp(c.y,0,h-z.h);}});layoutStatus('Canvas resized.');
};
$('layout-add').onclick=()=>{
 const chosen=$('layout-module').value;let m,key;
 for(const mod of modules)for(const k of keysFor(mod))if(binding(mod.id,k)===chosen){m=mod;key=k;}
 if(!m||layout.controls.some(c=>controlKey(c)===chosen))return;
 if(layout.controls.length>=controlLimit()){layoutStatus('Control limit reached ('+controlLimit()+').');return;}
 editLayout(()=>{const i=layout.controls.length,cols=Math.max(1,Math.floor(layout.width/104));layout.controls.push({moduleId:m.id,...(schema===2?{key}:{}),...(layout.version===3?{w:CONTROL_W,h:CONTROL_H}:{}),type:'knob',label:specFor(m,key).label.slice(0,40),x:clamp((i%cols)*104,0,layout.width-CONTROL_W),y:clamp(Math.floor(i/cols)*108,0,layout.height-CONTROL_H)});selection=[chosen];});

};
$('layout-apply').onclick=()=>{
 const c=bound();if(!c)return;const label=$('layout-label').value.trim(),x=$('layout-x').valueAsNumber,y=$('layout-y').valueAsNumber,type=$('layout-type').value;
 const old=sizeOf(c),v3=canUseV3(),w=v3?$('layout-w').valueAsNumber:old.w,h=v3?$('layout-h').valueAsNumber:old.h,lim=editor.SIZE[type];
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<lim.w[0]||w>lim.w[1]||h<lim.h[0]||h>lim.h[1]){layoutStatus('A '+type+' must be '+lim.w.join('–')+' px wide and '+lim.h.join('–')+' px high.');return;}
 if(!label||label.length>40||/[\x00-\x1f\x7f]/.test(label)||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>layout.width-w||y>layout.height-h){layoutStatus('Enter a valid label and on-canvas integer coordinates.');return;}
 const resized=w!==old.w||h!==old.h;
 editLayout(()=>{if(resized)ensureV3();Object.assign(c,{label,x,y,type},layout.version===3?{w,h}:{});});layoutStatus(resized?'Control resized to '+w+' × '+h+'.':'Control updated.');
};
for(const id of ['layout-label','layout-x','layout-y','layout-w','layout-h'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('layout-apply').click();}});
$('layout-group-apply').onclick=()=>{
 const items=selectedControls();if(items.length<2)return;const b=tools.bounds(items.map(tools.rectOf));
 const x=editor.parseInteger($('layout-group-x').value,0,layout.width-b.w,'X'),y=editor.parseInteger($('layout-group-y').value,0,layout.height-b.h,'Y');
 if(!x.ok||!y.ok){layoutStatus((x.ok?'':x.error+' ')+(y.ok?'':y.error));drawDesigner();return;}
 applyPositions(items,tools.moveGroup(items,x.value-b.x,y.value-b.y,layout),'Moved '+items.length+' controls');
};
for(const id of ['layout-group-x','layout-group-y'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('layout-group-apply').click();}});
$('layout-value-number').onchange=()=>{
 const c=bound(),m=c&&modules.find(m=>m.id===c.moduleId);if(!m)return;const key=c.key||'value',spec=specFor(m,key);
 const r=editor.parseParameter($('layout-value-number').value,spec);
 if(!r.ok){layoutStatus(r.error);$('layout-value-number').value=m[key];return;}
 if(r.value===m[key])return;
 m[key]=r.value;invalidate();chain();layoutStatus(spec.label+' set to '+r.value+'.');
};
$('layout-value-number').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('layout-value-number').dispatchEvent(new Event('change'));}});
$('layout-value').oninput=()=>{
 const c=bound(),m=c&&modules.find(m=>m.id===c.moduleId);if(!m)return;const v=$('layout-value').valueAsNumber;
 if(!Number.isFinite(v))return;const key=c.key||'value',spec=specFor(m,key);m[key]=clamp(v,spec.min,spec.max);invalidate();chain();
};
$('layout-remove').onclick=()=>{const c=bound();if(c)editLayout(()=>{layout.controls=layout.controls.filter(x=>x!==c);selection=[];});};
// ---- Layer panel: z-order, hide and lock. Each action is exactly one undoable transaction. ----
function reorderSelection(op){
 if(!layout||!selection.length)return;
 const next=editor.reorder(layout.controls,selection,op,controlKey),n=selection.length;
 const names={front:'brought to front',back:'sent to back',forward:'brought forward',backward:'sent backward'};
 if(next===layout.controls){layoutStatus('Layer order unchanged.');return;}
 editLayout(()=>{layout.controls=next;});layoutStatus(n+' layer'+(n>1?'s':'')+' '+names[op]+'.');
}
for(const op of editor.REORDER)$('layout-layer-'+op).onclick=()=>reorderSelection(op);
function setLayerFlag(flag,keys,on){
 if(!layout||!keys.length)return;
 const next=editor.setFlag(view,flag,keys,on),value=next[flag].includes(keys[0]);
 if(keys.every(k=>view[flag].includes(k)===value)){return;}
 const saved=canUseV3();
 if(saved)editLayout(()=>{ensureV3();for(const c of layout.controls)if(keys.includes(controlKey(c))){if(value)c[flag]=true;else delete c[flag];}});
 else editView(()=>{view=next;});
 layoutStatus(keys.length+' layer'+(keys.length>1?'s':'')+' '+(flag==='hidden'?(value?'hidden':'shown'):(value?'locked':'unlocked'))+(saved?'.':' (editor only in V1 projects).'));
}
function layerButton(cls,text,label,pressed,fn){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.setAttribute('aria-label',label);if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=fn;return b;}
let layerDrag=null;
function drawLayers(){
 const list=$('layout-layers');list.replaceChildren();
 for(const id of ['front','forward','backward','back'])$('layout-layer-'+id).disabled=!selection.length;
 if(!layout)return;
 for(const row of editor.layerRows(layout.controls,controlKey,view)){
  const li=document.createElement('li');li.dataset.binding=row.key;li.draggable=true;li.setAttribute('aria-selected',String(selection.includes(row.key)));
  if(row.hidden)li.classList.add('is-hidden');if(row.locked)li.classList.add('is-locked');
  const name=layerButton('layer-name',row.label,'Select layer '+row.label+(row.hidden?' (hidden)':row.locked?' (locked)':''),undefined,e=>{
   if(!editor.isEditable(view,row.key)){layoutStatus('Show and unlock "'+row.label+'" to edit it.');return;}
   selection=e.shiftKey||e.ctrlKey||e.metaKey?(selection.includes(row.key)?selection.filter(k=>k!==row.key):[...selection,row.key]):[row.key];drawDesigner();
  });
  name.title=row.label+' · '+row.type;
  const eye=layerButton('layer-flag layer-hide',row.hidden?'Show':'Hide',(row.hidden?'Show ':'Hide ')+row.label,row.hidden,()=>setLayerFlag('hidden',[row.key],!row.hidden));
  const lock=layerButton('layer-flag layer-lock',row.locked?'Unlock':'Lock',(row.locked?'Unlock ':'Lock ')+row.label,row.locked,()=>setLayerFlag('locked',[row.key],!row.locked));
  li.addEventListener('dragstart',e=>{layerDrag=row.key;e.dataTransfer.setData('application/x-chipdip-layer',row.key);e.dataTransfer.effectAllowed='move';});
  li.addEventListener('dragover',e=>{if(layerDrag&&layerDrag!==row.key){e.preventDefault();e.dataTransfer.dropEffect='move';li.classList.add('drop-target');}});
  li.addEventListener('dragleave',()=>li.classList.remove('drop-target'));
  li.addEventListener('dragend',()=>{layerDrag=null;});
  li.addEventListener('drop',e=>{
   e.preventDefault();li.classList.remove('drop-target');const key=layerDrag;layerDrag=null;if(!key||!layout)return;
   const next=editor.moveTo(layout.controls,key,row.index,controlKey);
   if(next!==layout.controls){editLayout(()=>{layout.controls=next;});layoutStatus('Layer moved.');}
  });
  li.append(eye,lock,name);list.append(li);
 }
}
// ---- Artboard zoom and pan. Editor-only: the saved layout keeps canvas pixel coordinates. ----
function applyZoom(){
 if(!layout)return;
 const viewport=$('layout-viewport');
 if(zoomMode==='fit'&&viewport.clientWidth>0)zoom=editor.fitZoom(layout,{width:viewport.clientWidth,height:viewport.clientHeight});
 const canvas=$('layout-canvas'),w=Math.round(layout.width*zoom),h=Math.round(layout.height*zoom);
 if(canvas.getAttribute('width')!==String(w))canvas.setAttribute('width',w);if(canvas.getAttribute('height')!==String(h))canvas.setAttribute('height',h);
 $('layout-zoom-level').textContent=Math.round(zoom*100)+'%';$('layout-zoom-level').dataset.zoom=String(zoom);
 $('layout-zoom-in').disabled=zoom>=editor.ZOOM_MAX;$('layout-zoom-out').disabled=zoom<=editor.ZOOM_MIN;
 $('layout-zoom-fit').setAttribute('aria-pressed',String(zoomMode==='fit'));
}
// Zoom keeping the canvas point under `anchor` (client coordinates) fixed; default anchor is the viewport centre.
function setZoom(next,anchor){
 if(!layout)return;
 const viewport=$('layout-viewport'),canvas=$('layout-canvas'),vr=viewport.getBoundingClientRect();
 const at=anchor||{x:vr.left+vr.width/2,y:vr.top+vr.height/2},before=canvas.getBoundingClientRect(),old=zoom;
 const cx=(at.x-before.left)/old,cy=(at.y-before.top)/old;
 zoomMode='manual';zoom=editor.clampZoom(next);applyZoom();
 const after=canvas.getBoundingClientRect();
 viewport.scrollLeft+=after.left+cx*zoom-at.x;viewport.scrollTop+=after.top+cy*zoom-at.y;
}
function fitCanvas(){zoomMode='fit';applyZoom();const v=$('layout-viewport');v.scrollLeft=0;v.scrollTop=0;}
$('layout-zoom-in').onclick=()=>setZoom(editor.stepZoom(zoom,1));
$('layout-zoom-out').onclick=()=>setZoom(editor.stepZoom(zoom,-1));
$('layout-zoom-fit').onclick=fitCanvas;
$('layout-zoom-100').onclick=()=>setZoom(1);
$('layout-viewport').addEventListener('wheel',e=>{
 if(!layout||!(e.ctrlKey||e.metaKey))return;e.preventDefault();
 setZoom(zoom*Math.exp(-clamp(e.deltaY,-100,100)*.002),{x:e.clientX,y:e.clientY});
},{passive:false});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(zoomMode==='fit')applyZoom();}).observe($('layout-viewport'));
// Space-drag or middle-drag pans the viewport. Captured before the canvas sees the pointer.
$('layout-viewport').addEventListener('pointerdown',e=>{
 if(!layout||drag||!(e.button===1||(e.button===0&&spaceHeld)))return;
 e.preventDefault();e.stopPropagation();const v=$('layout-viewport');
 pan={pointer:e.pointerId,x:e.clientX,y:e.clientY,left:v.scrollLeft,top:v.scrollTop};v.setPointerCapture(e.pointerId);v.classList.add('panning');
},true);
$('layout-viewport').addEventListener('pointermove',e=>{if(!pan||pan.pointer!==e.pointerId)return;const v=$('layout-viewport');v.scrollLeft=pan.left-(e.clientX-pan.x);v.scrollTop=pan.top-(e.clientY-pan.y);});
for(const type of ['pointerup','pointercancel'])$('layout-viewport').addEventListener(type,e=>{if(pan&&pan.pointer===e.pointerId){pan=null;$('layout-viewport').classList.remove('panning');}});
$('layout-viewport').addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault();});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&e.target===$('layout-canvas')){spaceHeld=true;e.preventDefault();}});
window.addEventListener('keyup',e=>{if(e.code==='Space')spaceHeld=false;});
window.addEventListener('blur',()=>{spaceHeld=false;});
$('layout-focus').onclick=()=>{
 const on=!$('layout-workspace').classList.contains('focus');$('layout-workspace').classList.toggle('focus',on);document.body.classList.toggle('designer-focus',on);$('layout-focus').setAttribute('aria-pressed',String(on));
 $('layout-focus').textContent=on?'Exit focus':'Focus workspace';applyZoom();
};
// ---- Left-panel extension point (designer-panels.js). ----
const changeListeners=new Set();
function allBindings(){const out=new Set();for(const m of modules)for(const k of keysFor(m))out.add(binding(m.id,k));return out;}
const panelContext=Object.freeze({
 getLayout:()=>layout?structuredClone(layout):null,
 freeBindings:()=>freeBindings().map(f=>({...f})),
 transact(label,fn){
  if(!layout)return {ok:false,error:'Create a layout first.'};
  if(typeof fn!=='function')return {ok:false,error:'Missing edit function.'};
  const draft=structuredClone(layout);
  try{fn(draft);}catch(e){return {ok:false,error:String(e?.message||e).slice(0,200)};}
  const error=draft.version!==layout.version?'Layout version cannot change here':editor.checkLayout(draft,{bindings:allBindings(),keyOf:controlKey,controlW:CONTROL_W,controlH:CONTROL_H,maxControls:controlLimit()});
  if(error){layoutStatus(error+'.');return {ok:false,error};}
  editLayout(()=>{layout=draft;});layoutStatus(String(label||'Layout updated').slice(0,80)+'.');return {ok:true};
 },
 onChange(fn){if(typeof fn!=='function')throw Error('Listener must be a function');changeListeners.add(fn);return ()=>changeListeners.delete(fn);}
});
function selectPanel(id){
 for(const tab of document.querySelectorAll('#designer-panel-tabs [role=tab]')){
  const on=tab.dataset.panel===id;tab.setAttribute('aria-selected',String(on));const panel=$(tab.getAttribute('aria-controls'));if(panel)panel.hidden=!on;
 }
}
function setupPanels(){
 const tabs=$('designer-panel-tabs'),host=$('designer-left'),mounted=new Set();
 $('designer-tab-layers').onclick=()=>selectPanel('layers');
 for(const p of panels?panels.list():[]){
  const tab=document.createElement('button');tab.setAttribute('role','tab');tab.id='designer-tab-'+p.id;tab.dataset.panel=p.id;tab.setAttribute('aria-selected','false');tab.setAttribute('aria-controls','designer-panel-'+p.id);tab.textContent=p.title;
  const panel=document.createElement('div');panel.id='designer-panel-'+p.id;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);panel.hidden=true;
  tab.onclick=()=>{selectPanel(p.id);if(!mounted.has(p.id)){mounted.add(p.id);try{p.mount(panel,panelContext);}catch(e){panel.textContent='Panel failed to load.';console.error('Designer panel '+p.id+' failed: '+e.message);}}};
  tabs.append(tab);host.append(panel);
 }
}
setupPanels();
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
 const b=$('build-start');if(b.disabled)return;let snapshot;try{await graphQueue;graphGuard();snapshot=project();}catch(e){$('build-status').textContent=e.message;return;}const format=$('build-format').value;builtArtifacts.delete(format);$('build-artifact').textContent='';$('build-format').disabled=true;b.disabled=true;$('build-cancel').disabled=false;$('build-reveal').disabled=true;$('export-source').disabled=true;$('build-errors').hidden=true;$('build-log').textContent='';paintBuild('');
 $('build-status').textContent='Choose build destination…';
 try{const result=await api.startBuild(snapshot,$('export-identity').value.trim(),$('build-folder').value,format,$('build-manufacturer').value,$('build-subtype').value);
 if(result.ok){builtArtifacts.set(format,result.artifact);$('build-artifact').textContent=result.artifact;paintBuild('',true);$('build-status').textContent='Build complete: '+result.artifact;$('build-reveal').disabled=false;}
 else{$('build-status').textContent='Build '+(result.reason==='cancelled'?'cancelled':'failed: '+result.reason);$('build-log').textContent=(result.stage?'Stage: '+result.stage+'\n':'')+(result.log||JSON.stringify(result.issues||[],null,2));$('build-errors').hidden=result.reason==='cancelled';}
 }catch(e){$('build-status').textContent='Build failed';$('build-log').textContent=e.message;$('build-errors').hidden=false;}
 finally{$('build-format').disabled=false;b.disabled=false;$('build-cancel').disabled=true;$('export-source').disabled=false;}
};
$('build-cancel').onclick=async()=>{try{await api.cancelBuild();$('build-status').textContent='Cancellation requested…';}catch(e){$('build-status').textContent=e.message;}};
$('build-reveal').onclick=async()=>{try{await api.revealBuild($('build-format').value);}catch(e){$('build-status').textContent=e.message;}};

 // Studio integrations: main-process validated read-only operations. No model output is applied.
function drawStudioMeter(m){
 const c=$('studio-meter'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
 const fmt=v=>v===null?'silence':v.toFixed(2)+' dBFS';
 $('studio-meter-status').textContent='Offline native PCM · '+m.frames+' frames · '+m.channels.map((q,i)=>'Ch '+(i+1)+' peak '+fmt(q.peakDb)+', RMS '+fmt(q.rmsDb)).join(' | ');
 ctx.strokeStyle='#dcef48';ctx.beginPath();m.channels[0].amplitudes.forEach((v,i)=>{const x=i*520/(m.channels[0].amplitudes.length-1),db=v?20*Math.log10(v):-100,y=139-Math.max(0,Math.min(1,(db+100)/100))*138;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();
 for(const [i,q] of m.channels.entries()){const x=550+i*35;ctx.fillStyle='#333438';ctx.fillRect(x,4,23,132);ctx.fillStyle='#dcef48';const h=132*Math.max(0,Math.min(1,((q.peakDb??-60)+60)/60));ctx.fillRect(x,136-h,23,h);}
}
const studio=window.chipdipStudio;
void studio.hostingStatus().then(r=>{$('studio-host-status').textContent=r.externalExecution?'External execution enabled.':'External execution disabled — metadata only; containment acceptance outstanding.';}).catch(()=>{$('studio-host-status').textContent='External execution disabled — status unavailable.';});
$('studio-audit').onclick=async()=>{const b=$('studio-audit');b.disabled=true;try{await graphQueue;graphGuard();const p=project(),r=await studio.auditNative(p,$('studio-audit-format').value);if(JSON.stringify(p)!==JSON.stringify(project()))throw Error('Project changed; audit again');$('studio-audit-status').textContent=(r.geometryMatches?'Authored geometry and bindings match.':'Geometry or binding differences: '+r.differences.length+'.')+' Added controls: '+r.added.length+'. Canvas changed: '+(r.canvasChanged?'yes':'no')+'. '+r.warnings.join(' ')+' Planner audit only; not native pixel or DAW acceptance.';}catch(e){$('studio-audit-status').textContent=e.message||'Audit failed.';}finally{b.disabled=false;}};
let reviewedVision=null,reviewedFit=null;
function drawStudioDraft(r){
 const c=$('studio-draft'),ctx=c.getContext('2d'),d=r.draft;c.width=d.width;c.height=d.height;ctx.fillStyle=d.background;ctx.fillRect(0,0,d.width,d.height);
 for(const e of d.elements){if(e.kind==='rectangle'){ctx.fillStyle=e.color;ctx.fillRect(e.x,e.y,e.w,e.h);}else if(e.kind==='text'){ctx.fillStyle=e.color;ctx.font='14px sans-serif';ctx.save();ctx.beginPath();ctx.rect(e.x,e.y,e.w,e.h);ctx.clip();ctx.fillText(e.label,e.x,e.y+14);ctx.restore();}}
 $('studio-draft-details').textContent=JSON.stringify({draft:d,unresolved:r.unresolved,requiresReview:r.requiresReview},null,2);
 const host=$('studio-bindings');host.replaceChildren();reviewedVision={result:r,project:JSON.stringify(project())};
 for(const q of r.unresolved){const label=document.createElement('label');label.textContent=q.label+' · '+q.control;const select=document.createElement('select');select.dataset.annotation=q.id;const empty=document.createElement('option');empty.value='';empty.textContent='Do not transfer';select.append(empty);
  for(const m of modules)for(const k of keysFor(m)){const o=document.createElement('option');o.value=JSON.stringify({moduleId:m.id,key:k});o.textContent=config[m.kind].label+' · '+specFor(m,k).label;select.append(o);}label.append(select);host.append(label);
 }
 $('studio-draft-apply').disabled=schema!==2||!r.unresolved.length;
}
$('studio-vision').onclick=async()=>{const b=$('studio-vision');b.disabled=true;$('studio-vision-cancel').disabled=false;reviewedVision=null;$('studio-draft-apply').disabled=true;$('studio-bindings').replaceChildren();$('studio-vision-status').textContent='Waiting for authorized image and local model…';$('studio-draft-details').textContent='';$('studio-draft').getContext('2d').clearRect(0,0,$('studio-draft').width,$('studio-draft').height);try{await graphQueue;graphGuard();const p=project(),r=await studio.visionDraft(p,$('studio-vision-model').value.trim());if(!r){$('studio-vision-status').textContent='Canceled.';return;}if(JSON.stringify(p)!==JSON.stringify(project()))throw Error('Project changed; generate again');drawStudioDraft(r);$('studio-vision-status').textContent='Review-only draft. '+r.unresolved.length+' controls need manual bindings. Project unchanged.';}catch(e){$('studio-vision-status').textContent=e.message||'Vision unavailable.';}finally{b.disabled=false;$('studio-vision-cancel').disabled=true;}};
$('studio-vision-cancel').onclick=()=>void studio.cancelVision();

$('studio-draft-apply').onclick=async()=>{const b=$('studio-draft-apply');b.disabled=true;try{await graphQueue;graphGuard();const p=project(),r=reviewedVision;if(!r||r.project!==JSON.stringify(p))throw Error('Project changed; regenerate the draft');
 const bindings=Array.from($('studio-bindings').querySelectorAll('select')).filter(s=>s.value).map(s=>({id:s.dataset.annotation,...JSON.parse(s.value)}));
 const next=await studio.reviewedControls(p,r.result,bindings);if(JSON.stringify(p)!==JSON.stringify(project()))throw Error('Project changed; regenerate');
 editLayout(()=>{layout=next;selection=[];view={hidden:[],locked:[]};});$('studio-vision-status').textContent='Selected bound controls applied. Decorations remain review-only. Undo in designer to restore previous layout.';reviewedVision=null;
 }catch(e){$('studio-vision-status').textContent=e.message||'Layout transfer failed.';}finally{b.disabled=!reviewedVision;}};
$('studio-fit').onclick=async()=>{const b=$('studio-fit');b.disabled=true;reviewedFit=null;$('studio-fit-apply').disabled=true;$('studio-fit-report').textContent='';$('studio-fit-status').textContent='Choose authorized audio…';try{await graphQueue;graphGuard();const before=JSON.stringify(project()),r=await studio.fitAudio();if(!r){$('studio-fit-status').textContent='Canceled.';return;}if(before!==JSON.stringify(project()))throw Error('Project changed; fit again');reviewedFit={before,result:r};$('studio-fit-report').textContent=JSON.stringify(r,null,2);$('studio-fit-status').textContent='Review the candidate and independent evaluation. Offline model prediction, not native host verification.';$('studio-fit-apply').disabled=false;}catch(e){$('studio-fit-status').textContent=e.message||'Fit failed.';}finally{b.disabled=false;}};
$('studio-fit-apply').onclick=async()=>{try{await graphQueue;graphGuard();if(!reviewedFit||reviewedFit.before!==JSON.stringify(project()))throw Error('Project changed; fit again');load(reviewedFit.result.project);reviewedFit=null;$('studio-fit-apply').disabled=true;$('studio-fit-status').textContent='Reviewed recipe loaded; render native audio and save as a new project.';}catch(e){$('studio-fit-status').textContent=e.message||'Apply failed.';}};
