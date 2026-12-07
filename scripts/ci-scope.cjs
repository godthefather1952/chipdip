'use strict';
const fs=require('node:fs'),{spawnSync}=require('node:child_process');
function match(pattern,file){
 const regex=pattern.split(/(\*\*|\*)/).map(x=>x==='**'?'[\\s\\S]*':x==='*'?'[^/]*':x.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('');
 return new RegExp('^'+regex+'$').test(file);
}
function full(env){
 const ref=env.GITHUB_REF_NAME||'';
 return env.GITHUB_EVENT_NAME!=='push'||ref==='develop'||ref==='main'||ref.endsWith('-integration')||ref.endsWith('-gate');
}
function decide(env,patterns,git=spawnSync){
 if(full(env))return true;
 const before=env.BEFORE||'',after=env.AFTER||'';
 if(!/^[0-9a-f]{40}$/.test(before)||!/[1-9a-f]/.test(before)||! /^[0-9a-f]{40}$/.test(after)||!/[1-9a-f]/.test(after))return true;
 const result=git('git',['diff','--name-only','-z','--no-renames',before,after,'--'],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:30000});
 if(result.error||result.status!==0||typeof result.stdout!=='string')return true;
 if(result.stdout&&!result.stdout.endsWith('\0'))return true;
 const files=result.stdout.split('\0').filter(Boolean);
 return files.some(f=>patterns.some(p=>match(p,f)));
}
if(require.main===module){
 const patterns=process.argv.slice(2);
 if(!patterns.length)throw Error('Missing scope patterns');
 const run=decide(process.env,[...patterns,'scripts/ci-scope.cjs','tests/ci-scope.test.cjs']);
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'run='+run+'\n');
 console.log('Scope decision: '+run);
}
module.exports={match,decide};
