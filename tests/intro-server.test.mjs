import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {createDevServer} from '../scripts/dev.mjs';

test('本机即时体验能读静态介绍，仍不公开操作文件和路径逃逸',async()=>{
 const root=fs.mkdtempSync(path.join(tmpdir(),'yunji-intro-'));
 fs.mkdirSync(path.join(root,'intro/assets'),{recursive:true});
 fs.mkdirSync(path.join(root,'docs'),{recursive:true});
 fs.writeFileSync(path.join(root,'intro/index.html'),'<h1>云笈万象</h1>');
 fs.writeFileSync(path.join(root,'intro/assets/style.css'),'body{color:#302e27}');
 fs.writeFileSync(path.join(root,'CONTRIBUTING.md'),'# 共建');
 fs.writeFileSync(path.join(root,'robots.txt'),'User-agent: *');
 fs.writeFileSync(path.join(root,'sitemap.xml'),'<urlset/>');
 fs.writeFileSync(path.join(root,'docs/private.md'),'not public');
 fs.writeFileSync(path.join(root,'intro/private.pem'),'not public');
 fs.writeFileSync(path.join(root,'intro/private.html'),'not public');
 const server=createDevServer(root);
 try {
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  for(const p of ['/intro/index.html','/intro/assets/style.css','/robots.txt','/sitemap.xml'])assert.equal((await fetch(base+p)).status,200,p);
  for(const p of ['/docs/private.md','/intro/private.pem','/intro/private.html','/intro/%2e%2e%2fdocs/private.md'])assert.equal((await fetch(base+p)).status,404,p);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(root,{recursive:true});}
});
