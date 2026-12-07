'use strict';
const {spawnSync}=require('node:child_process'),path=require('node:path');
const executable=require('electron');
const result=spawnSync(executable,[path.resolve(__dirname,'../tests/packaged-integrity.cjs')],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},encoding:'utf8',timeout:300000});
process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');
if(result.error)throw result.error;
if(result.status!==0)throw Error('Electron integrity test failed: '+result.status);
const passes=(result.stdout||'').split(/\r?\n/).filter(s=>/^PASS (template|sdk|helper|manifest)\/(modify|remove) all supported compile entry points$/.test(s));
if(new Set(passes).size!==8)throw Error('Expected eight executed negative scenarios; got '+passes.length);
