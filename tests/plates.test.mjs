import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createAstro} from '../core/astro.mjs';
import {createGanzhi} from '../core/ganzhi.mjs';
import {createLunar} from '../core/lunar.mjs';
import {createBazi} from '../core/bazi.mjs';
import {numberGua,buildLiuyaoChart} from '../core/liuyao.mjs';
import {meihuaNumberGua,buildMeihuaChart} from '../core/meihua.mjs';

const env={Date};
runInNewContext(readFileSync(new URL('../vendor/astronomy-engine.browser.min.js',import.meta.url),'utf8'),env);
const astro=createAstro(env.Astronomy),ganzhi=createGanzhi(astro),lunar=createLunar(astro);
const bazi=createBazi({astro,ganzhi,lunar});
const date=s=>new Date(s);
const male={instant:date('1963-02-17T12:00:00+08:00'),gender:'男'};

test('数字起卦拒绝负数、零、小数和无法精确表达的整数，动爻在 1–6',()=>{
  for(const cast of [numberGua,meihuaNumberGua]) {
    for(const bad of [-8,0,1.25,Number.MAX_SAFE_INTEGER+1,NaN])assert.throws(()=>cast(bad,1),/正整数/);
    for(const values of [[8,4],[23,1],[Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER]]) {
      const moving=[cast(...values).moving].flat();
      assert.ok(moving.every(n=>Number.isInteger(n)&&n>=1&&n<=6));
    }
  }
  assert.throws(()=>buildMeihuaChart({upper:'乾',lower:'坤',moving:-1}),/动爻/);
  assert.throws(()=>buildLiuyaoChart({hexName:'乾为天',moving:[7],fourPillars:{day:{stem:'甲'}}}),/动爻/);
});

test('立春前实际流年与流月显示在同一节气年内，立春后一起换年',()=>{
  const before=bazi({...male,asOfDate:date('2027-01-10T12:00:00+08:00')}).chart;
  const after=bazi({...male,asOfDate:date('2027-05-20T12:00:00+08:00')}).chart;
  assert.equal(before.liuNian.find(x=>x.current)?.name,'丙午');
  assert.equal(before.flowMonths.year,2026);
  assert.equal(before.flowMonths.current,'辛丑');
  assert.ok(before.flowMonths.items.some(x=>x.name==='辛丑'));
  assert.equal(after.liuNian.find(x=>x.current)?.name,'丁未');
  assert.equal(after.flowMonths.year,2027);
});

test('未到首运不高亮；每步大运按钮用实际交运日，跨 UTC 年出生也不会跳错',()=>{
  const infant=bazi({instant:date('2026-11-01T12:00:00+08:00'),gender:'男',asOfDate:date('2026-11-11T12:00:00+08:00')}).chart;
  assert.equal(infant.currentDaYun,-1);
  assert.match(infant.qiYun.startDate,/^\d{4}-\d{2}-\d{2}$/);
  const birth={instant:date('1990-01-01T00:30:00+08:00'),gender:'男'};
  const chart=bazi({...birth,asOfDate:date('2026-11-11T12:00:00+08:00')}).chart;
  assert.equal(chart.birthYear,1990);
  for(const step of chart.daYun.slice(0,4)){
    const chosen=bazi({...birth,asOfDate:date(step.startDate+'T12:00:00+08:00')}).chart;
    assert.equal(chosen.daYun[chosen.currentDaYun]?.name,step.name);
  }
  const early=bazi({...male,asOfDate:date('2026-11-11T12:00:00+08:00')}).chart;
  const later=bazi({...male,asOfDate:date('2027-07-01T12:00:00+08:00')}).chart;
  assert.equal(early.daYun[early.currentDaYun]?.name,'戊申');
  assert.equal(later.daYun[later.currentDaYun]?.name,'丁未');
});
