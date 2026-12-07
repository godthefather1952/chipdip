'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const specs=[['vst3','https://github.com/steinbergmedia/vst3sdk.git','9fad9770f2ae8542ab1a548a68c1ad1ac690abe0'],['audio-unit','https://github.com/apple/AudioUnitSDK.git','bd98b31feff57a15989fcfab4cd86dc63382b1ac']];
const git=(...args)=>execFileSync('git',['-c','core.autocrlf=false',...args],{encoding:'utf8',maxBuffer:16*1024*1024}).trimEnd();
(async()=>{const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);await fs.mkdir(root,{recursive:true});await fs.mkdir(out,{recursive:true});
for(const [name,url,revision] of specs){
 const dir=path.join(root,name);git('clone','--no-checkout',url,dir);git('-C',dir,'checkout','--detach',revision);git('-C',dir,'submodule','update','--init','--recursive','--checkout');
 if(git('-C',dir,'rev-parse','HEAD')!==revision)throw Error('revision mismatch');
 const submodules=git('-C',dir,'submodule','status','--recursive').split('\n').filter(Boolean);
 if(submodules.some(s=>!/^ [a-f0-9]{40} /.test(s)))throw Error('submodule mismatch');
 const files={},symlinks={};
 async function walk(d){for(const e of (await fs.readdir(d,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){if(e.name==='.git')continue;const p=path.join(d,e.name),rel=path.relative(dir,p).split(path.sep).join('/');if(e.isSymbolicLink()){symlinks[rel]=await fs.readlink(p);console.log('SDK SYMLINK',name,rel,symlinks[rel]);}else if(e.isDirectory())await walk(p);else if(e.isFile())files[rel]=crypto.createHash('sha256').update(await fs.readFile(p)).digest('hex');else throw Error('unsupported entry '+rel);}}
 await walk(dir);console.log(name,Object.keys(files).length,'files',Object.keys(symlinks).length,'symlinks');
 await fs.writeFile(path.join(out,name+'.json'),JSON.stringify({schema:1,revision,submodules,files,symlinks},null,2)+'\n');
}
})().catch(e=>{console.error(e);process.exitCode=1;});
