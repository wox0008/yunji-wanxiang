import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { createDevServer } from '../scripts/dev.mjs';

test('通用入口提供页面与 ES 模块，禁止公开私钥、路径逃逸和符号链接', async () => {
  const workspace = mkdtempSync(path.join(tmpdir(), 'yunji-dev-test-'));
  const root = path.join(workspace, 'app');
  mkdirSync(path.join(root, 'core'), {recursive: true});
  mkdirSync(path.join(root, 'bank/sample'), {recursive: true});
  mkdirSync(path.join(root, 'build/private'), {recursive: true});
  writeFileSync(path.join(root, 'index.html'), '<h1>云笈万象</h1>');
  writeFileSync(path.join(root, 'core/example.mjs'), 'export const answer = 42;');
  writeFileSync(path.join(root, 'bank/sample/VERSION'), 'v1\n');
  writeFileSync(path.join(root, 'bank/sample/FILES.sha256'), 'hash  VERSION\n');
  writeFileSync(path.join(root, 'bank/sample/README.md'), '# 题包说明\n');
  writeFileSync(path.join(root, 'build/private/test.pem'), 'private fixture');
  writeFileSync(path.join(workspace, 'outside.mjs'), 'outside fixture');
  symlinkSync(path.join(workspace, 'outside.mjs'), path.join(root, 'core/escape.mjs'));
  const server = createDevServer(root);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const page = await fetch(base + '/?v=example');
    assert.equal(page.status, 200);
    assert.match(await page.text(), /云笈万象/);
    const module = await fetch(base + '/core/example.mjs?v=1');
    assert.equal(module.status, 200);
    assert.match(module.headers.get('content-type'), /javascript/);
    assert.equal(module.headers.get('cache-control'), 'no-store');
    for (const resource of ['VERSION', 'FILES.sha256', 'README.md']) {
      const response = await fetch(base + '/bank/sample/' + resource);
      assert.equal(response.status, 200, resource);
      assert.match(response.headers.get('content-type'), /text\/plain/);
    }
    for (const route of ['/build/private/test.pem', '/.env', '/core/escape.mjs',
      '/core/%2e%2e%2fbuild/private/test.pem', '/core/%zz', '/core/']) {
      const response = await fetch(base + route);
      assert.ok([400, 403, 404].includes(response.status), route);
      assert.doesNotMatch(await response.text(), /private fixture|outside fixture/);
    }
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    rmSync(workspace, {recursive: true});
  }
});


test('本机服务拒绝非本机 Host，响应不泄漏来源页',async()=>{
  const root=mkdtempSync(path.join(tmpdir(),'yunji-dev-host-test-'));
  writeFileSync(path.join(root,'index.html'),'local fixture');
  const server=createDevServer(root);
  try{
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const port=server.address().port;
    const status=await new Promise((resolve,reject)=>{const req=http.get({hostname:'127.0.0.1',port,path:'/',headers:{Host:'foreign.invalid:'+port}},r=>{r.resume();resolve(r.statusCode);});req.on('error',reject);});
    assert.equal(status,403);
    const normal=await fetch('http://127.0.0.1:'+port);assert.equal(normal.status,200);
    assert.equal(normal.headers.get('referrer-policy'),'no-referrer');
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));rmSync(root,{recursive:true});}
});
