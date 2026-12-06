// liuyao.mjs — 六爻排盘（复刻规则层：卦象/纳甲/六亲/六兽/世应/伏神/变卦）
import { getHexagramByName, getHexagramByTrigrams, hexagramFromBits, beastsForDayStem, fuShen, flipLines, TRIGRAMS } from './bagua.mjs';

import {requireCastNumbers,validMovingLines} from './hex-input.mjs';

const NUM_TO_TRIGRAM = { 1: '乾', 2: '兑', 3: '离', 4: '震', 5: '巽', 6: '坎', 7: '艮', 8: '坤' };
const BRANCH_NUM = { 子: 1, 丑: 2, 寅: 3, 卯: 4, 辰: 5, 巳: 6, 午: 7, 未: 8, 申: 9, 酉: 10, 戌: 11, 亥: 12 };

function trigramBits(name) { return TRIGRAMS[name].bits; }

export function timeGua({ yearBranch, lunarMonth, lunarDay, hourBranch }) {
  const y = BRANCH_NUM[yearBranch];
  const h = BRANCH_NUM[hourBranch];
  const upNum = (y + lunarMonth + lunarDay) % 8 || 8;
  const downNum = (y + lunarMonth + lunarDay + h) % 8 || 8;
  const moving = (y + lunarMonth + lunarDay + h) % 6 || 6;
  return { upper: NUM_TO_TRIGRAM[upNum], lower: NUM_TO_TRIGRAM[downNum], moving: [moving], detail: { y, lunarMonth, lunarDay, h } };
}

export function numberGua(n1, n2) {
  requireCastNumbers(n1,n2);
  const upper = NUM_TO_TRIGRAM[n1 % 8 || 8];
  const lower = NUM_TO_TRIGRAM[n2 % 8 || 8];
  const moving = [(n1 % 6 + n2 % 6) % 6 || 6];
  return { upper, lower, moving };
}

export function buildLiuyaoChart({ fourPillars, shensha, hexName, bits, moving = [], methodLabel = '', tossRecord = null }) {
  if (!validMovingLines(moving)) throw Error('动爻须为 1–6 内的不重复爻位');
  const ben = bits ? hexagramFromBits(bits)
    : (getHexagramByName(hexName) ?? getHexagramByTrigrams(hexName?.split('/')[0], hexName?.split('/')[1]));
  if (!ben) throw new Error(`未知卦名: ${hexName}`);
  const bianBits = flipLines(ben.bits, moving);
  const bian = hexagramFromBits(bianBits);
  const beasts = beastsForDayStem(fourPillars.day.stem);
  const fu = fuShen(ben);
  const lines = ben.naJia.map((line, idx) => ({
    pos: line.pos,
    beast: beasts[idx],
    gz: line.gz,
    stem: line.stem,
    branch: line.branch,
    element: line.element,
    relation: line.relation,
    shi: line.pos === ben.shi,
    ying: line.pos === ben.ying,
    moving: moving.includes(line.pos),
    bianGz: bian.naJia[idx].gz,
    bianBranch: bian.naJia[idx].branch,
    bianElement: bian.naJia[idx].element,
    // 变卦六亲：以「主卦之宫」五行论（六爻通行做法；与玄机截图一致）
    bianRelation: relationByPalace(ben.palaceElement, bian.naJia[idx].element),
    fu: fu.filter((f) => f.pos === line.pos),
  }));
  return {
    methodLabel,
    ben,
    bian,
    moving,
    lines,
    xunKong: fourPillars.dayVoid,
    shensha,
    pillars: fourPillars,
    tossRecord,
  };
}

function relationByPalace(palaceElement, element) {
  const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  if (element === palaceElement) return '兄弟';
  if (SHENG[element] === palaceElement) return '父母';
  if (SHENG[palaceElement] === element) return '子孙';
  if (KE[element] === palaceElement) return '官鬼';
  return '妻财';
}

export { NUM_TO_TRIGRAM, BRANCH_NUM };
