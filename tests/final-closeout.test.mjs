import test from 'node:test';
import assert from 'node:assert/strict';
import * as sharing from '../core/share-privacy.mjs';
import {normalizeMethodSource,methodSnapshot,publicMethodSnapshot} from '../core/method-provenance.mjs';
import {methodSourceHTML} from '../core/method-provenance-ui.mjs';
import {questionProvenance} from '../core/question-provenance.mjs';
import {sealFreeOriginal,verifyFreeSeal} from '../core/record-integrity.mjs';
const stamp='2026-11-12T01:00:00Z';
const details={name:'取用法',sourceText:'公开书目',contentKind:'PARAPHRASE',lineage:'PRIVATE_LINEAGE',contributors:{author:'BOOK_AUTHOR',interpreter:'PRIVATE_INTERPRETER',editor:'PRIVATE_EDITOR',host:'PRIVATE_HOST'}};
const preset={id:'CP-00000000-0000-4000-8000-000000000001',name:'测试盘式',revision:1,methodSource:details};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
test('资料出处保留文章身份、固定版本和章节，应用入口仍清理访问参数',()=>{
 assert.equal(typeof sharing.publicSourceLink,'function');
 for(const u of ['https://example.test/article?id=123#section-4','https://mp.weixin.qq.com/s?__biz=PUBLIC&mid=123&idx=1&sn=PUBLIC#wechat_redirect','https://zh.wikisource.org/w/index.php?title=Test&oldid=2572918'])assert.equal(sharing.publicSourceLink(u),u);
 assert.equal(sharing.publicEntryLink('https://app.test/?utm_source=private#draft',{study:'2026-11-09'}),'https://app.test/?study=2026-11-09');
});
test('带凭据的出处明确拒绝，不截成失去身份的伪链接',()=>{
 assert.equal(typeof sharing.publicSourceLink,'function');
 for(const u of ['https://u:p@example.test/a','https://example.test/a?id=1&access_token=PRIVATE','https://example.test/a#token=PRIVATE','https://example.test/a?X-Amz-Signature=PRIVATE','http://localhost:18891/a','javascript:alert(1)'])assert.equal(sharing.publicSourceLink(u),null);
 assert.equal(sharing.publicSourceLink('https://example.test/a?code=ARTICLE-123'),'https://example.test/a?code=ARTICLE-123');
});
test('引用性质及贡献角色随快照保存，贡献姓名只按致谢选项分享',()=>{
 const normalized=normalizeMethodSource(details);assert.equal(normalized.contentKind,'PARAPHRASE');assert.equal(normalized.contributors.interpreter,'PRIVATE_INTERPRETER');
 const snapshot=methodSnapshot(preset,{},stamp);const reading=publicMethodSnapshot(snapshot,{method:true});assert.equal(reading.details.contentKind,'PARAPHRASE');assert.ok(!JSON.stringify(reading).includes('PRIVATE_'));
 const credit=publicMethodSnapshot(snapshot,{credit:true});assert.equal(credit.details.contributors.host,'PRIVATE_HOST');assert.equal(credit.details.sourceText,undefined);
 const source={...details,contentKind:'BAD',contributors:{host:'x'.repeat(500),unknown:'discard'}};const clean=normalizeMethodSource(source);assert.equal(clean.contentKind,undefined);assert.ok(clean.contributors.host.length<=120);assert.equal(clean.contributors.unknown,undefined);
});
test('方法来源显示引用性质和实际贡献，所有输入转义',()=>{
 const snapshot=methodSnapshot({...preset,methodSource:{...details,contributors:{author:'<svg onload=alert(1)>'}}},{},stamp);
 const html=methodSourceHTML(snapshot,esc);assert.ok(html.includes('转述'));assert.ok(html.includes('原作者'));assert.ok(!html.includes('<svg'));
});
test('题目出题、讲解、整理、主持按已声明角色分别保留',()=>{
 const card={questionSource:{kind:'CONTEST_ORIGINAL',author:'出题者',title:'原卷',url:'https://example.test/p?id=1',contributors:{interpreter:'讲解者',editor:'整理者',host:'主持者'}},construction:{}};
 const p=questionProvenance(card,{},{});assert.equal(p.contributors.author,'出题者');assert.equal(p.contributors.interpreter,'讲解者');assert.equal(p.contributors.editor,'整理者');assert.equal(p.contributors.host,'主持者');
 const empty=questionProvenance({}, {}, {});assert.equal(empty.contributors?.interpreter,undefined);
});
test('新字段纳入原断，读取与分享不回写已封存内容',async()=>{
 const r={id:'TEST',kind:'real',caseId:'SELF-TEST',questionText:'合成问',school:'梅花',method:'time',reading:{answer:'ABSTAIN',text:''},sealedAtUtc:stamp,chart:{test:true},methodSource:methodSnapshot(preset,{},stamp)};
 const sealed={...r,...await sealFreeOriginal(r)},before=JSON.stringify(sealed);publicMethodSnapshot(sealed.methodSource,{credit:true});assert.equal(await verifyFreeSeal(sealed),'VERIFIED');assert.equal(JSON.stringify(sealed),before);
 const changed=structuredClone(sealed);changed.methodSource.details.contentKind='QUOTE';assert.equal(await verifyFreeSeal(changed),'MISMATCH');
});

test('分享未附的来源属性不显示为未记录或空参数',()=>{
 const s=methodSnapshot(preset,{school:'梅花',chartDate:''},stamp);
 const lineage=methodSourceHTML(publicMethodSnapshot(s,{lineage:true}),esc);
 assert.ok(!lineage.includes('文字性质'));assert.ok(!lineage.includes('当次口径'));
 const full=methodSourceHTML(s,esc);assert.ok(!full.includes('查盘日期：'));assert.ok(!full.includes('当次参数'));
});
