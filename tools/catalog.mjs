import {existsSync,lstatSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const plain=(value,max)=>typeof value==='string' && value.trim().length>0 && value.length<=max;
const json=(p)=>JSON.parse(readFileSync(p,'utf8'));

export function readCatalog(root=repositoryRoot){
  const apps=[]; const ids=new Set();
  const insert=(data,id,source)=>{
    if(typeof id!=='string'||!slug.test(id)||!data||!plain(data.name,90)||!plain(data.description,240)||
      !['static','vite'].includes(data.type))throw Error('Invalid app metadata: '+id);
    if(ids.has(id))throw Error('An app is registered twice: '+id);
    if(source!=='apps/'+id&&!(id==='tokiwa-hotel'&&source==='hotel-game'))throw Error('Unsupported app source: '+source);
    ids.add(id);
    apps.push({id,source,name:data.name.trim(),description:data.description.trim(),type:data.type});
  };
  const legacy=join(root,'apps.json');
  if(existsSync(legacy)){
    const {apps:entries}=json(legacy);
    if(!Array.isArray(entries))throw Error('apps.json requires an apps array');
    for(const entry of entries)insert(entry,entry?.id,entry?.source);
  }
  const dir=join(root,'apps');
  for(const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
    if(!entry.isDirectory())continue;
    const manifest=join(dir,entry.name,'app.json');
    if(!existsSync(manifest))continue;
    if(!lstatSync(manifest).isFile())throw Error('Not a regular manifest: '+manifest);
    insert(json(manifest),entry.name,'apps/'+entry.name);
  }
  return apps;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(['/',...readCatalog().map(app=>'/apps/'+app.id+'/')].join('\n'));}
  catch(err){console.error(err.message);process.exitCode=1;}
}
