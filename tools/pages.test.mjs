import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {readCatalog} from './catalog.mjs';
import {buildPages} from './build-pages.mjs';
const opt={log(){}};
const manifest=(name,type='static')=>JSON.stringify({name,type,description:'A < B & C'});
function fixture(t){
  const root=mkdtempSync(join(tmpdir(),'pixel-pages-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,'apps'));
  return root;
}
function put(root,path,content){
  const full=join(root,path);mkdirSync(dirname(full),{recursive:true});writeFileSync(full,content);
}

test('a new static app is built and linked automatically while an unmarked draft is omitted',t=>{
  const root=fixture(t);
  put(root,'apps/just-a-demo/app.json',manifest('Room & <Bath>'));
  put(root,'apps/just-a-demo/public/index.html','only my public output');
  put(root,'apps/just-a-demo/dev-private.txt','not intended to publish');
  put(root,'apps/draft/public/index.html','draft not for deployment');
  buildPages(root,opt);
  const hub=readFileSync(join(root,'_site/index.html'),'utf8');
  assert.match(hub,/href="apps\/just-a-demo\/"/);
  assert.match(hub,/Room &amp; &lt;Bath&gt;/);
  assert.match(hub,/A &lt; B &amp; C/);
  assert.doesNotMatch(hub,/apps\/draft/);
  assert.equal(readFileSync(join(root,'_site/apps/just-a-demo/index.html'),'utf8'),'only my public output');
  assert.equal(existsSync(join(root,'_site/apps/just-a-demo/dev-private.txt')),false);
});
test('legacy hotel registration still works, and Vite runs CI, its tests, then builds a fresh dist',t=>{
  const root=fixture(t);
  put(root,'apps.json',JSON.stringify({apps:[{id:'tokiwa-hotel',source:'hotel-game',...JSON.parse(manifest('Hotel','vite'))}]}));
  put(root,'hotel-game/package.json',JSON.stringify({scripts:{build:'a local build',test:'local tests'}}));
  put(root,'hotel-game/package-lock.json','{}');
  put(root,'hotel-game/dist/stale.txt','do not publish stale');
  const calls=[];
  buildPages(root,{...opt,run(file,args,{cwd}){
    assert.equal(file,'npm');assert.equal(cwd,join(root,'hotel-game'));
    calls.push(args.join(' '));
    if(args.join(' ')==='run build')put(cwd,'dist/index.html','fresh built output');
  }});
  assert.deepEqual(calls,['ci','test','run build']);
  assert.equal(readFileSync(join(root,'_site/apps/tokiwa-hotel/index.html'),'utf8'),'fresh built output');
  assert.equal(existsSync(join(root,'_site/apps/tokiwa-hotel/stale.txt')),false);
});
test('Vite app can omit test script without extra registration in apps.json',t=>{
  const root=fixture(t);const path='apps/new-vite';
  put(root,path+'/app.json',manifest('New','vite'));
  put(root,path+'/package.json',JSON.stringify({scripts:{build:'only build'}}));
  put(root,path+'/package-lock.json','{}');
  const calls=[];
  buildPages(root,{...opt,run(_file,args,{cwd}){
    calls.push(args.join(' '));
    if(args[0]==='run')put(cwd,'dist/index.html','built');
  }});
  assert.deepEqual(calls,['ci','run build']);
  assert.match(readFileSync(join(root,'_site/index.html'),'utf8'),/apps\/new-vite/);
});
test('bad registry or missing entry page fails without removing the previous output',t=>{
  const root=fixture(t);
  put(root,'_site/index.html','previous deploy');
  put(root,'apps/no-index/app.json',manifest('Invalid'));
  assert.throws(()=>buildPages(root,opt),/missing public\/index.html/);
  assert.equal(readFileSync(join(root,'_site/index.html'),'utf8'),'previous deploy');
  put(root,'apps.json',JSON.stringify({apps:[{id:'no-index',source:'apps/no-index',...JSON.parse(manifest('Duplicate'))}]}));
  assert.throws(()=>readCatalog(root),/registered twice/);
  put(root,'apps.json',JSON.stringify({apps:[{id:'safe-id',source:'../not-an-app',...JSON.parse(manifest('Unsupported'))}]}));
  assert.throws(()=>readCatalog(root),/Unsupported app source/);
});
