'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{match,decide}=require('../scripts/ci-scope.cjs');
const env={GITHUB_EVENT_NAME:'push',GITHUB_REF_NAME:'track/bc09-eq',BEFORE:'a'.repeat(40),AFTER:'b'.repeat(40)};
const git=stdout=>()=>({status:0,stdout});
test('glob semantics preserve directory and exact filename matching',()=>{
 assert(match('native/**','native/src/dsp.hpp'));assert(match('native/**','native/line\nbreak'));assert(match('.github/workflows/clap-*-editor.yml','.github/workflows/clap-linux-editor.yml'));assert(!match('.github/workflows/clap-*-editor.yml','.github/workflows/clap/a-editor.yml'));assert(!match('tests/a.cjs','tests/aXcjs'));assert(match('x[1].cjs','x[1].cjs'));
});
test('integration, protected branches, manual and other nonpush events always run',()=>{
 for(const ref of ['develop','main','track/bc09-integration','track/bc09-ci-integration','track/bc09-gate','track/ci-runner-policy-gate','release-gate','release-integration'])assert(decide({...env,GITHUB_REF_NAME:ref},[],()=>{throw Error('must not call git')}));
 for(const event of ['workflow_dispatch','pull_request'])assert(decide({...env,GITHUB_EVENT_NAME:event},[],()=>{throw Error('must not call git')}));
});
test('scope checks NUL paths and fails open on unavailable history',()=>{
 const patterns=['native/**','tests/a.cjs'];
 assert(decide(env,patterns,git('native/file\nname\0')));
 assert(!decide(env,patterns,git('qa/file\0')));
 assert(!decide(env,patterns,git('')));
 for(const before of ['', '0'.repeat(40),'invalid'])assert(decide({...env,BEFORE:before},patterns,git('')));
 assert(decide(env,patterns,()=>({status:1})));assert(decide(env,patterns,()=>({status:null,error:Error('timeout')})));assert(decide(env,patterns,git('truncated')));
});
