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
  assert.equal(manifest.audioUnitSdkCommit,'bd98b31feff57a15989fcfab4cd86dc63382b1ac');
  await assert.rejects(exportAuv2(project,p.identity,'Bad!','A001',path.join(root,'invalid')),/four-character/);
  await assert.rejects(exportAuv2(project,p.identity,'ChDp','A001',out),/EEXIST/);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
