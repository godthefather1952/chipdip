'use strict';
const fs=require('node:fs'),path=require('node:path');
const [file,bundle]=process.argv.slice(2);
const target=path.resolve(bundle).replaceAll('\\','/');
if(!fs.statSync(target).isDirectory()||/[";\r\n$]/.test(target))throw Error('Invalid test bundle path');
const original=fs.readFileSync(file,'utf8');
const marker='R\\"vstpath('+ '$' + '{package})vstpath\\"';
if(!original.includes(marker))throw Error('Missing fixed host path');
fs.writeFileSync(file,original.replaceAll(marker,'R\\"vstpath('+target+')vstpath\\"'));
