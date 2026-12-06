import test from 'node:test';
import assert from 'node:assert/strict';
import { publicEntryRoute } from '../core/entry-route.mjs';

test('静态介绍只打开明确允许的应用入口', () => {
  for (const [entry,name] of [['practice','bank'],['weekly','weekly'],['guide','usageguide']]) {
    assert.deepEqual(publicEntryRoute(new URL('https://example.test/app/index.html?entry='+entry)),{name,...(entry==='weekly'?{returnTo:{name:'home'}}:{})});
  }
  for (const query of ['', '?entry=delete', '?entry=https://evil.invalid', '?entry=%3Cscript%3E']) {
    assert.equal(publicEntryRoute(new URL('https://example.test/app/index.html'+query)),null);
  }
});
