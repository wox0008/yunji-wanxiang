import test from 'node:test';
import assert from 'node:assert/strict';
import {parseImportedJson,encryptBackup,decryptBackup,clearAppStorage,APP_STORAGE_KEYS} from '../core/privacy.mjs';

test('清除同时移除旧云端关联标识，不触及其他应用',()=>{
  const map=new Map([['xiaowo-practice-app-r9','book'],['xiaowo-cloud-session','legacy-session'],['other-app','keep']]);
  clearAppStorage({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},'book');
  assert.equal(map.has('xiaowo-cloud-session'),false);
  assert.equal(map.get('other-app'),'keep');
});

test('导入拒绝原型字段、过量字节与深层结构，不污染对象',()=>{
  assert.throws(()=>parseImportedJson('{"bankDrafts":{"ok":{"__proto__":{"polluted":true}}}}'),/危险字段/);
  assert.throws(()=>parseImportedJson('{"constructor":{"prototype":{}}}'),/危险字段/);
  assert.equal({}.polluted,undefined);
  assert.throws(()=>parseImportedJson('"'+'a'.repeat(100)+'"',{maxBytes:50}),/过大/);
  assert.throws(()=>parseImportedJson('['.repeat(90)+'0'+']'.repeat(90)),/层级/);
  assert.deepEqual(parseImportedJson('{"records":[],"askDraft":{"text":"求财"}}'),{records:[],askDraft:{text:'求财'}});
});

test('密码加密随机化且可恢复中文记录，错误密码与篡改均拒绝',async()=>{
  const original={schema:'xiaowo-practice-r9',records:[],askDraft:{text:'敏感测试问题'}};
  const password='long-test-passphrase-2026';
  const a=await encryptBackup(original,password),b=await encryptBackup(original,password);
  assert.equal(a.schema,'YunjiEncryptedBackup_v1');
  assert.notEqual(a.salt,b.salt);assert.notEqual(a.iv,b.iv);assert.notEqual(a.ciphertext,b.ciphertext);
  assert.ok(!JSON.stringify(a).includes('敏感测试问题'));
  assert.deepEqual(await decryptBackup(a,password),original);
  await assert.rejects(decryptBackup(a,'wrong-password'),/密码错误或文件已损坏/);
  await assert.rejects(decryptBackup({...a,ciphertext:(a.ciphertext[0]==='A'?'B':'A')+a.ciphertext.slice(1)},password),/密码错误或文件已损坏/);
  await assert.rejects(decryptBackup({...a,iterations:1e10},password),/加密格式/);
  await assert.rejects(encryptBackup(original,'short'),/至少 12/);
});

test('清除仅影响应用确切键，失败时恢复原值并拒绝跨页漂移',()=>{
  const map=new Map(APP_STORAGE_KEYS.map(k=>[k,'old-'+k]));map.set('other-app','keep');
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  assert.throws(()=>clearAppStorage(storage,'stale'),/已变动/);
  assert.equal(map.get(APP_STORAGE_KEYS[0]),'old-'+APP_STORAGE_KEYS[0]);
  let once=true;
  const broken={...storage,removeItem:k=>{if(k===APP_STORAGE_KEYS[1]&&once){once=false;throw Error('denied');}map.delete(k);}};
  assert.throws(()=>clearAppStorage(broken,map.get(APP_STORAGE_KEYS[0])),/denied/);
  assert.ok(APP_STORAGE_KEYS.every(k=>map.has(k)));
  clearAppStorage(storage,map.get(APP_STORAGE_KEYS[0]));
  assert.ok(APP_STORAGE_KEYS.every(k=>!map.has(k)));assert.equal(map.get('other-app'),'keep');
});
