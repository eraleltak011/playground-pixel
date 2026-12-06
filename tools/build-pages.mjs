import {execFileSync} from 'node:child_process';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readCatalog,repositoryRoot} from './catalog.mjs';
import {renderHub} from './generate-hub.mjs';

const json=path=>JSON.parse(readFileSync(path,'utf8'));
const isFile=path=>existsSync(path)&&lstatSync(path).isFile();
const isDir=path=>existsSync(path)&&lstatSync(path).isDirectory();
const command=(file,args,options)=>execFileSync(file,args,{...options,stdio:'inherit'});

function checkCopy(source){
  const stat=lstatSync(source);
  if(stat.isSymbolicLink()||(!stat.isDirectory()&&!stat.isFile()))throw Error('Not a deployable path: '+source);
  if(stat.isDirectory())for(const name of readdirSync(source))checkCopy(join(source,name));
}
function copy(source,destination){
  checkCopy(source);
  cpSync(source,destination,{recursive:true,errorOnExist:true,force:false});
}
function buildApp(root,app,dest,run,log){
  log('Building '+app.id+' ('+app.type+')');
  if(app.type==='vite'){
    // Compatibility for the hotel before its source moves into apps/tokiwa-hotel.
    const declared=join(root,app.source);
    const relocated=join(root,'apps','tokiwa-hotel');
    const source=app.id==='tokiwa-hotel'&&isFile(join(relocated,'package.json'))?relocated:declared;
    if(!isDir(source)||!isFile(join(source,'package.json'))||!isFile(join(source,'package-lock.json')))
      throw Error(app.id+': Vite requires package.json and package-lock.json');
    const {scripts}=json(join(source,'package.json'));
    if(typeof scripts?.build!=='string'||!scripts.build.trim())throw Error(app.id+': missing npm build script');
    const dist=join(source,'dist');
    if(existsSync(dist)){
      if(!isDir(dist))throw Error(app.id+': dist is not a regular directory');
      rmSync(dist,{recursive:true});
    }
    run('npm',['ci'],{cwd:source});
    if(typeof scripts.test==='string'&&scripts.test.trim())run('npm',['test'],{cwd:source});
    run('npm',['run','build'],{cwd:source});
    if(!isDir(dist)||!isFile(join(dist,'index.html')))throw Error(app.id+': missing dist/index.html after build');
    copy(dist,dest);
    return;
  }
  // Preserve the older sandbox's public paths without copying its tools or hidden files.
  const appDir=join(root,app.source);
  if(app.id==='pixel-sandbox'&&!isDir(join(appDir,'public'))){
    for(const sub of ['src','tools']){
      for(const file of readdirSync(join(appDir,sub)).sort()){
        if(/\.(js|mjs)$/.test(file))run(process.execPath,['--check',join(sub,file)],{cwd:appDir});
      }
    }
    run(process.execPath,['tools/validate.mjs'],{cwd:appDir});
    mkdirSync(dest);
    for(const path of ['index.html','src','data','README.md'])if(existsSync(join(appDir,path)))copy(join(appDir,path),join(dest,path));
    if(!isFile(join(dest,'index.html')))throw Error(app.id+': missing index.html');
    return;
  }
  const source=join(appDir,'public');
  if(!isDir(source)||!isFile(join(source,'index.html')))throw Error(app.id+': missing public/index.html');
  copy(source,dest);
}

export function buildPages(root,{run=command,log=console.log}={}){
  const apps=readCatalog(root);
  if(!apps.length)throw Error('No apps configured for Pages');
  const html=renderHub(apps);
  const out=join(root,'_site');
  if(existsSync(out)&&!isDir(out))throw Error('_site exists but is not a regular directory');
  const stage=mkdtempSync(join(root,'.pages-stage-'));
  try{
    mkdirSync(join(stage,'apps'));
    for(const app of apps)buildApp(root,app,join(stage,'apps',app.id),run,log);
    writeFileSync(join(stage,'index.html'),html);
    writeFileSync(join(stage,'.nojekyll'),'');
    if(existsSync(out))rmSync(out,{recursive:true});
    renameSync(stage,out);
  }finally{rmSync(stage,{force:true,recursive:true});}
  log('Published to _site: '+apps.map(a=>a.id).join(', '));
  return apps;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{buildPages(repositoryRoot);}
  catch(err){console.error(err.message);process.exitCode=1;}
}
