'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {auPlan,exportAuv2}=require('../packages/export-engine/auv2.cjs');
const project=require('../native/export/layout.json');
test('AUv2 source wraps a validated VST3 layout with explicit unique AU codes',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-auv2-'));
 try{
  const p=auPlan({...project,name:'Gain & <Filter>'},'com.chipdip.test.au','ChDp','A001');
  assert.equal(p.params.length,2);
  const out=path.join(root,'output');
  await exportAuv2({...project,name:'Gain & <Filter>'},p.identity,p.manufacturer,p.subtype,out);
  const plist=await fs.readFile(path.join(out,'Info.plist'),'utf8');
  assert.match(plist,/<key>name<\/key><string>CHIPDIP: Gain &amp; &lt;Filter&gt;<\/string>/);
  assert.match(plist,/<string>ChDp<\/string>/);
  assert.match(plist,/<string>A001<\/string>/);
  assert.match(await fs.readFile(path.join(out,'CMakeLists.txt'),'utf8'),/include\("\$\{CMAKE_CURRENT_SOURCE_DIR\}\/auv2.cmake"\)/);
  assert.match(await fs.readFile(path.join(out,'CMakeLists.txt'),'utf8'),/set\(XCODE_VERSION 14\)/);
  assert.match(await fs.readFile(path.join(out,'editor.uidesc'),'utf8'),/<vstgui-ui-description/);
  const manifest=JSON.parse(await fs.readFile(path.join(out,'manifest-auv2.json'),'utf8'));
  assert.equal(manifest.underlyingFormat,'vst3');
  const wrapper=await fs.readFile(path.join(out,'auv2.cmake'),'utf8');
  const trust=require('../packages/build-engine/trusted-sdk/vst3.json');
  const expected=JSON.parse(JSON.stringify(trust));const hash="5da841fd9447a793c2eb311135a1364449931fb3caaf0bd71377e39a0aae6fa9";
  assert(JSON.stringify(expected).includes('"public.sdk/source/vst/auwrapper/auwrapper.mm":"'+hash+'"'));
  assert(wrapper.includes(hash));
  const corrected='385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0';assert.equal(wrapper.split(corrected).length-1,2);assert(wrapper.includes('string(SHA256 au_wrapper_patched_sha'));assert(wrapper.includes('file(SHA256 "${chipdip_au_wrapper_source}" au_wrapper_written_sha)'));assert(wrapper.includes('return kAudioUnitErr_InvalidPropertyValue;'));
  assert(wrapper.includes('file(WRITE "${chipdip_au_wrapper_source}" "${au_wrapper_text}")'));
  assert(!wrapper.includes('file(WRITE "${au_wrapper_input}"'));
  assert.equal(manifest.audioUnitSdkCommit,'bd98b31feff57a15989fcfab4cd86dc63382b1ac');
  await assert.rejects(exportAuv2(project,p.identity,'Bad!','A001',path.join(root,'invalid')),/four-character/);
  await assert.rejects(exportAuv2(project,p.identity,'ChDp','A001',out),/EEXIST/);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
