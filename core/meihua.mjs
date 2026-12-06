// meihua.mjs — 梅花易数排盘（复刻规则层：时间起卦/互错综/体用）
import { hexagramFromBits, TRIGRAMS } from './bagua.mjs';
import { BRANCH_NUM, NUM_TO_TRIGRAM } from './liuyao.mjs';

import {isMovingLine,requireCastNumbers} from './hex-input.mjs';

export function meihuaTimeGua({ yearBranch, lunarMonth, lunarDay, hourBranch }) {
  const y = BRANCH_NUM[yearBranch];
  const h = BRANCH_NUM[hourBranch];
  const total = y + lunarMonth + lunarDay;
  const upNum = total % 8 || 8;
  const downNum = (total + h) % 8 || 8;
  const moving = (total + h) % 6 || 6;
  return {
    upper: NUM_TO_TRIGRAM[upNum],
    lower: NUM_TO_TRIGRAM[downNum],
    moving,
    detail: { y, lunarMonth, lunarDay, h, totalUp: total, totalDown: total + h },
  };
}

export function meihuaNumberGua(n1, n2) {
  requireCastNumbers(n1,n2);
  const upper = NUM_TO_TRIGRAM[n1 % 8 || 8];
  const lower = NUM_TO_TRIGRAM[n2 % 8 || 8];
  return { upper, lower, moving: (n1 % 6 + n2 % 6) % 6 || 6 };
}

export function buildMeihuaChart({ upper, lower, moving, methodLabel = '' }) {
  if (!isMovingLine(moving)) throw Error('动爻须为 1–6');
  if (!Object.hasOwn(TRIGRAMS,upper)||!Object.hasOwn(TRIGRAMS,lower)) throw Error('上卦或下卦无效');
  const benBits = [...TRIGRAMS[lower].bits, ...TRIGRAMS[upper].bits];
  const ben = hexagramFromBits(benBits);
  const bianBits = benBits.slice();
  bianBits[moving - 1] = bianBits[moving - 1] ? 0 : 1;
  const bian = hexagramFromBits(bianBits);
  const huLower = benBits.slice(1, 4);
  const huUpper = benBits.slice(2, 5);
  const hu = hexagramFromBits([...huLower, ...huUpper]);
  const cuo = hexagramFromBits(benBits.map((b) => (b ? 0 : 1)));
  const zong = hexagramFromBits(benBits.slice().reverse());
  const movingInLower = moving <= 3;
  return {
    methodLabel,
    moving,
    ben,
    hu,
    bian,
    cuo,
    zong,
    ti: movingInLower ? '上卦' : '下卦',
    yong: movingInLower ? '下卦' : '上卦',
    tiTrigram: movingInLower ? upper : lower,
    yongTrigram: movingInLower ? lower : upper,
    bits: benBits,
  };
}
