import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkbooks } from '../workbooks.mjs';
import { runAction } from '../core/ui-actions.mjs';

test('卦例本里的古例答卷通过严格脚本策略可打开并回到卦例本', () => {
  const batchId = 'WB-00000000-0000-4000-8000-000000000000';
  const batch = { batchId, packId: 'YUNJI-REFERENCE', packVersion: 'ZSBY-STOCK-R1',
    practiceKind: 'REFERENCE_WORKBOOK_V1', caseId: 'ZY-STOCK-A', scope: 'ZY-STOCK-A',
    status: 'OPEN', attemptType: 'FIRST', createdAtUtc: '2026-11-11T01:00:00Z', responses: {} };
  const state = { bankCaseBatches: { [batchId]: batch } };
  const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  const book = createWorkbooks({ getState: () => state, esc });
  const html = book.bookSection();
  assert.match(html, /古例 · 收货囤存/);
  const attribute = html.match(/\sdata-ui-click="([^"]+)"/)?.[1];
  assert.ok(attribute, '答卷条目没有可被本应用点击委托读取的动作');
  const action = attribute.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
  let destination;
  runAction(action, {}, {}, { go: value => { destination = value; } });
  assert.equal(destination?.batchId, batchId);
  assert.equal(destination?.name, 'workbook');
  assert.equal(destination?.returnTo?.name, 'cases');
});
