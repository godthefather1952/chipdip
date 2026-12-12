'use strict';
// Synthetic test only; do not pass user data or repository contents to providers.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {execFile}=require('node:child_process'),{promisify}=require('node:util');
const {createEngine}=require('../packages/ai-engine/engine.cjs');
const {makeOllamaAdapter}=require('../packages/ai-engine/ollama.cjs');
const {makeOpenCodeAdapter}=require('../packages/ai-engine/opencode.cjs');
async function main(){
 const type=process.argv[2];
 const adapter=type==='ollama'?makeOllamaAdapter():type==='opencode'?makeOpenCodeAdapter({baseUrl:'http://127.0.0.1:4096',password:process.env.CHIPDIP_OPENCODE_PASSWORD}):null;
 if(!adapter)throw Error('Select ollama or opencode');
 const engine=createEngine(adapter,{repairAttempts:type==='opencode'?1:0,intentRepairAttempts:type==='opencode'?2:0,promptStyle:type==='opencode'?'compact':'example',onAttempt:e=>console.log('AI draft attempt',e.attempt,e.phase,e.reason||'',e.bytes??'')});
 const cases=[
  {label:'single-stage',prompt:'Create a project named Reference gain. Use a 1000 Hz tone at -18 dBFS peak and exactly one gain module with value -6 dB. No other modules.',values:[-6]},
  {label:'multi-stage',prompt:'Create a project named Reference two-stage gain. Use a 1000 Hz tone at -18 dBFS peak and exactly two gain modules with distinct IDs. First gain value +3 dB, second gain value -9 dB, in that order. Do not combine the modules or add any others.',values:[3,-9]}
 ];
 for(const fixture of cases){
 const checkIntent=project=>{
 const checks=[['toneHz',project.toneHz===1000],['inputDb',project.inputDb===-18],['module count',project.modules.length===fixture.values.length],...fixture.values.flatMap((value,i)=>[['module '+i+' kind',project.modules[i]?.kind==='gain'],['module '+i+' value',project.modules[i]?.value===value]])];
 return checks.filter(c=>!c[1]).map(c=>c[0]);
 };
 const project=await engine.generateProject(fixture.prompt,{checkIntent});
 // Keep the original intent gate immediately before native rendering, independently of the retry policy.
 const failed=checkIntent(project);if(failed.length){console.error('Synthetic intent mismatch fields:',failed.join(', '));const e=new Error('Generated project did not match synthetic request');e.code='AI_INTENT_MISMATCH';e.phase='intent';throw e;}
 console.log(fixture.label+' synthetic intent verified; rendering native audio.');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-ai-'));
 try{
  const wav=path.join(dir,'result.wav'),bin=path.resolve('build/native/bin/chipdip-render'+(process.platform==='win32'?'.exe':''));
  const {stdout}=await promisify(execFile)(bin,[wav,String(project.toneHz),String(project.inputDb),...project.modules.flatMap(m=>[m.kind,String(m.value)])],{timeout:10000,maxBuffer:65536,windowsHide:true});
  const m=JSON.parse(stdout),data=await fs.readFile(wav);
  assert.equal(data.length,384044);assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.ok(Math.abs(m.outputRmsDb-m.inputRmsDb-fixture.values.reduce((a,b)=>a+b,0))<0.001);assert.equal(m.previewClippedFrames,0);
  console.log(type+' '+fixture.label+' live inference → validated DSP project → native WAV and -6 dB measured gain passed.');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
 }
}
main().catch(e=>{console.error('AI smoke failed:',e.code||e.name,'phase:',e.phase||'unspecified','HTTP:',e.status||'n/a','reason:',e.reason||'n/a');if(e.code==='AI_INTENT_MISMATCH'&&Array.isArray(e.fields))console.error('Synthetic intent mismatch fields:',e.fields.join(', '));process.exitCode=1;});
