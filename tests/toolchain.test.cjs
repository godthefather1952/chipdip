'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs/promises');
const {detectToolchain,findExecutable}=require('../packages/build-engine/toolchain.cjs');
test('missing CMake gives actionable diagnostic',async()=>{const old=process.env.PATH;try{process.env.PATH='';const r=await detectToolchain();assert.equal(r.ready,false);assert.equal(r.issues[0].code,'missing-cmake');assert.match(r.issues[0].message,/Install CMake/);}finally{process.env.PATH=old;}});
test('relative executable search is rejected',async()=>{assert.equal(await findExecutable('cmake',['.'],process.platform),null);});
test('real native C++20 compile and execute probe', {timeout:120000},async()=>{const r=await detectToolchain();console.log(JSON.stringify(r));assert.equal(r.ready,true,JSON.stringify(r.issues));assert.equal(r.probe,'passed');assert.equal(r.platform,process.platform);});

test('cancelled detector cannot report ready',async()=>{const ac=new AbortController();ac.abort();const r=await detectToolchain({signal:ac.signal});assert.equal(r.ready,false);});
