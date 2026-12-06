import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';

test('首发数据可选独立清单导出，保留默认整库审核和已有输出', () => {
  const base=fs.mkdtempSync(path.join(os.tmpdir(),'yunji-launch-cli-'));
  try {
    const root=path.join(base,'source');fs.mkdirSync(path.join(root,'scripts'),{recursive:true});
    fs.copyFileSync(new URL('../scripts/publication.mjs',import.meta.url),path.join(root,'scripts/publication.mjs'));
    fs.writeFileSync(path.join(root,'case.json'),'{"original":true}\n');
    const row={path:'case.json',sha256:createHash('sha256').update(fs.readFileSync(path.join(root,'case.json'))).digest('hex'),license:'CC-BY-SA-4.0',review:'CLEARED',evidence:'WOX original test fixture'};
    fs.writeFileSync(path.join(root,'publication-launch.json'),JSON.stringify({schemaVersion:1,files:[row]}));
    fs.writeFileSync(path.join(root,'publication-manifest.json'),JSON.stringify({schemaVersion:1,files:[{...row,review:'PENDING'}]}));
    const run=(...args)=>spawnSync(process.execPath,['scripts/publication.mjs',...args],{cwd:root,encoding:'utf8'});
    assert.equal(run().status,1,'默认清单继续阻止尚未核定的完整发行');
    const check=run('--manifest','publication-launch.json');
    assert.equal(check.status,0,check.stderr);assert.equal(JSON.parse(check.stdout).status,'READY');
    const out=path.join(base,'release');
    const exported=run('--manifest','publication-launch.json','--out',out);
    assert.equal(exported.status,0,exported.stderr);
    assert.equal(fs.readFileSync(path.join(out,'case.json'),'utf8'),'{"original":true}\n');
    assert.equal(fs.existsSync(path.join(out,'scripts')),false);
    assert.equal(run('--manifest','publication-launch.json','--out',out).status,1);
    assert.equal(run('--manifest','../outside.json').status,1);
    assert.equal(run('--unknown').status,1);
  } finally {fs.rmSync(base,{recursive:true});}
});
