import test from 'node:test';
import assert from 'node:assert/strict';
import {INTRO_EXPOSURE_KEY,introExposureIds,introExposureFromURL,readIntroExposures,rememberIntroExposure,mergeIntroExposures,hasIntroExposure} from '../core/demo-exposure.mjs';
import {APP_STORAGE_KEYS,clearAppStorage} from '../core/privacy.mjs';
const memory=()=>{const rows=new Map();return {rows,getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v),removeItem:k=>rows.delete(k)};};
test('示范参阅只接受两种固定标记，URL 不执行动作或接受重复参数',()=>{
 assert.deepEqual(introExposureIds(['__proto__','google-ipo','google-ipo','constructor']),['google-ipo']);
 assert.deepEqual(introExposureIds({}),[]);
 for(const query of ['demo=evil','demo=google-ipo&demo=classic-stock','demo=__proto__'])assert.deepEqual(introExposureFromURL(new URL('https://example.test/?'+query)),[]);
 assert.deepEqual(introExposureFromURL(new URL('https://example.test/?demo=google-ipo&action=delete')),['google-ipo']);
});
test('参阅标记只写独立的固定小记录，不读写案卷、不保存访客或时间',()=>{
 const storage=memory();storage.setItem('xiaowo-practice-app-r9','private original');
 assert.equal(rememberIntroExposure(storage,['google-ipo']),true);assert.equal(rememberIntroExposure(storage,['classic-stock']),true);
 assert.deepEqual(readIntroExposures(storage),['classic-stock','google-ipo']);
 assert.equal(storage.getItem('xiaowo-practice-app-r9'),'private original');
 assert.equal(storage.rows.size,2);assert.equal(storage.getItem(INTRO_EXPOSURE_KEY),'["classic-stock","google-ipo"]');
});
test('异常或禁止存储不覆盖案卷、不把任意输入当参阅',()=>{
 const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
 assert.deepEqual(readIntroExposures(denied),[]);assert.equal(rememberIntroExposure(denied,['google-ipo']),false);
 const s=memory();s.setItem(INTRO_EXPOSURE_KEY,'{bad');assert.deepEqual(readIntroExposures(s),[]);
 s.setItem(INTRO_EXPOSURE_KEY,'x'.repeat(2000));assert.deepEqual(readIntroExposures(s),[]);
});
test('备份元数据合并参阅标记，保留原断和草稿；其他案不受影响',()=>{
 const state={records:[{sealed:true,answer:'YES'}],bankDrafts:{other:{text:'keep'}},bankMeta:{other:'keep',introExposures:['classic-stock']}};
 const original=JSON.stringify([state.records,state.bankDrafts]);
 assert.equal(mergeIntroExposures(state,['google-ipo','__proto__']),true);
 assert.equal(mergeIntroExposures(state,['google-ipo']),false);
 assert.equal(state.bankMeta.other,'keep');assert.equal(JSON.stringify([state.records,state.bankDrafts]),original);
 assert.ok(hasIntroExposure(state,'TE-01'));assert.ok(hasIntroExposure(state,'ZY-STOCK-A'));assert.equal(hasIntroExposure(state,'TE-02'),false);
 const restored=JSON.parse(JSON.stringify(state));assert.ok(hasIntroExposure(restored,'TE-01'));
});
test('清除应用包括示范参阅标记，保留其他应用数据',()=>{
 const s=memory();s.setItem('other-app','keep');s.setItem('xiaowo-practice-app-r9','book');rememberIntroExposure(s,['google-ipo']);
 assert.ok(APP_STORAGE_KEYS.includes(INTRO_EXPOSURE_KEY));clearAppStorage(s,'book');
 assert.equal(s.getItem(INTRO_EXPOSURE_KEY),null);assert.equal(s.getItem('other-app'),'keep');
});
