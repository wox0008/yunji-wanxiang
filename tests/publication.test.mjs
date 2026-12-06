import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { checkPublication, exportSource } from '../scripts/publication.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const row = (name, content, review = 'CLEARED') => ({path: name,
  sha256: hash(content), license: 'AGPL-3.0-only', review, evidence: 'WOX authored fixture'});
const manifest = files => ({schemaVersion: 1, files});

test('公开检查允许核定文件，拒绝待核材料、敏感路径、文件漂移与密钥内容', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'yunji-publication-test-'));
  try {
    const code = 'export const example = true;';
    writeFileSync(path.join(root, 'app.mjs'), code);
    assert.deepEqual(checkPublication(root, manifest([row('app.mjs', code)])), []);
    assert.ok(checkPublication(root, manifest([row('app.mjs', code, 'PENDING')])).some(x => x.code === 'REVIEW_PENDING'));
    writeFileSync(path.join(root, 'app.mjs'), code + '\n');
    assert.ok(checkPublication(root, manifest([row('app.mjs', code)])).some(x => x.code === 'HASH_MISMATCH'));
    mkdirSync(path.join(root, 'build/private'), {recursive: true});
    writeFileSync(path.join(root, 'build/private/secret.pem'), 'fixture');
    assert.ok(checkPublication(root, manifest([row('build/private/secret.pem', 'fixture')])).some(x => x.code === 'PRIVATE_PATH'));
    assert.ok(checkPublication(root, manifest([row('../outside.mjs', '')])).some(x => x.code === 'INVALID_PATH'));
    const secret = ['-----BEGIN ', 'PRIVATE KEY-----', '\nfixture\n', '-----END ', 'PRIVATE KEY-----'].join('');
    writeFileSync(path.join(root, 'leak.mjs'), secret);
    assert.ok(checkPublication(root, manifest([row('leak.mjs', secret)])).some(x => x.code === 'SECRET_CONTENT'));
  } finally {
    rmSync(root, {recursive: true});
  }
});

test('公开检查拒绝遗漏的本地依赖、重复路径与符号链接', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'yunji-dependencies-test-'));
  try {
    const code = "import './core/dependency.mjs?v=1';";
    writeFileSync(path.join(root, 'app.mjs'), code);
    mkdirSync(path.join(root, 'core'));
    writeFileSync(path.join(root, 'core/dependency.mjs'), 'export {};');
    assert.ok(checkPublication(root, manifest([row('app.mjs', code)])).some(x => x.code === 'MISSING_DEPENDENCY'));
    assert.ok(checkPublication(root, manifest([row('app.mjs', code), row('app.mjs', code)])).some(x => x.code === 'DUPLICATE_PATH'));
    symlinkSync(path.join(root, 'app.mjs'), path.join(root, 'core/link.mjs'));
    assert.ok(checkPublication(root, manifest([row('core/link.mjs', code)])).some(x => x.code === 'SYMLINK'));
  } finally {
    rmSync(root, {recursive: true});
  }
});

test('测试样例内的 import 文字不会被误报为运行依赖', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'yunji-import-text-test-'));
  try {
    const example = 'const example = "import \'./fixture.mjs\';";';
    writeFileSync(path.join(root, 'example.mjs'), example);
    assert.deepEqual(checkPublication(root, manifest([row('example.mjs', example)])), []);
  } finally {
    rmSync(root, {recursive: true});
  }
});

test('源码导出只复制核定文件，待核时不创建目录，并保护已有输出', () => {
  const workspace = mkdtempSync(path.join(tmpdir(), 'yunji-export-test-'));
  const root = path.join(workspace, 'source');
  const destination = path.join(workspace, 'release');
  mkdirSync(path.join(root, 'build/private'), {recursive: true});
  const code = 'export const example = true;';
  writeFileSync(path.join(root, 'app.mjs'), code);
  writeFileSync(path.join(root, 'build/private/private.pem'), 'private fixture');
  try {
    assert.throws(() => exportSource(root, manifest([row('app.mjs', code, 'PENDING')]), destination), /NOT_READY/);
    assert.equal(existsSync(destination), false);
    exportSource(root, manifest([row('app.mjs', code)]), destination);
    assert.equal(readFileSync(path.join(destination, 'app.mjs'), 'utf8'), code);
    assert.equal(existsSync(path.join(destination, 'build')), false);
    assert.throws(() => exportSource(root, manifest([row('app.mjs', code)]), destination), /OUTPUT_EXISTS/);
    assert.equal(readFileSync(path.join(destination, 'app.mjs'), 'utf8'), code);
  } finally {
    rmSync(workspace, {recursive: true});
  }
});


test('公开检查阻止个人主目录和常见服务凭据泄露', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'yunji-private-release-test-'));
  try {
    const personal = ['/Us', 'ers/private-person/Documents/private-work'].join('');
    writeFileSync(path.join(root, 'metadata.json'), JSON.stringify({source:personal}));
    assert.ok(checkPublication(root, manifest([row('metadata.json',JSON.stringify({source:personal}))])).some(x=>x.code==='PRIVATE_HOST_PATH'));
    const credential=['gh','p_','a'.repeat(36)].join('');
    writeFileSync(path.join(root,'credential.txt'),credential);
    assert.ok(checkPublication(root,manifest([row('credential.txt',credential)])).some(x=>x.code==='SECRET_CONTENT'));
  } finally {rmSync(root,{recursive:true});}
});


test('即使人为勾选也不允许把整本私人备份作为公开案例发行',()=>{
  const root=mkdtempSync(path.join(tmpdir(),'yunji-record-export-test-'));
  try{
    const text=JSON.stringify({schema:'xiaowo-practice-r9',exportKind:'FULL_BOOK',records:[]});
    writeFileSync(path.join(root,'innocent-name.json'),text);
    assert.ok(checkPublication(root,manifest([row('innocent-name.json',text)])).some(x=>x.code==='PRIVATE_RECORD_EXPORT'));
    const encrypted=JSON.stringify({schema:'YunjiEncryptedBackup_v1',ciphertext:'private-data'});
    writeFileSync(path.join(root,'renamed.json'),encrypted);
    assert.ok(checkPublication(root,manifest([row('renamed.json',encrypted)])).some(x=>x.code==='PRIVATE_RECORD_EXPORT'));
  }finally{rmSync(root,{recursive:true});}
});


test('公开清单元数据也检查隐私，并拒绝占用输出清单保留名',()=>{
  const root=mkdtempSync(path.join(tmpdir(),'yunji-manifest-private-test-'));
  try{
    const text='public fixture';writeFileSync(path.join(root,'README.md'),text);
    const m=manifest([row('README.md',text)]);
    const personal=['/Us','ers/private-person/Documents/private'].join('');
    assert.ok(checkPublication(root,{...m,notes:personal}).some(x=>x.code==='PRIVATE_HOST_PATH'));
    const windows=['C:', 'Us'+'ers', 'private-person', 'Documents', 'private'].join('\\');
    assert.ok(checkPublication(root,{...m,notes:windows}).some(x=>x.code==='PRIVATE_HOST_PATH'));
    const encoded=JSON.stringify({source:windows});
    writeFileSync(path.join(root,'metadata.json'),encoded);
    assert.ok(checkPublication(root,manifest([row('metadata.json',encoded)])).some(x=>x.code==='PRIVATE_HOST_PATH'));
    writeFileSync(path.join(root,'publication-manifest.json'),'{}');
    assert.ok(checkPublication(root,manifest([row('publication-manifest.json','{}')])).some(x=>x.code==='RESERVED_OUTPUT_PATH'));
  }finally{rmSync(root,{recursive:true});}
});
