// yaogua.mjs — 在线摇卦复刻：三枚铜钱摇六次（传统通行法，规则层完全公开）
// 记法：一背二字=单(少阳)；二背一字=拆(少阴)；三背=重(老阳·动)；三字=交(老阴·动)
// 随机源：mulberry32(seed)，种子与每次结果全部记录，保证可复现与可核对。

export const CONVENTIONS = [
  { id: 'backYang', label: '背为阳（通行）' },
  { id: 'faceYang', label: '字为阳（少数）' },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RESULTS = {
  shaoYang: { name: '单', full: '少阳', bit: 1, moving: false, mark: '' },
  shaoYin: { name: '拆', full: '少阴', bit: 0, moving: false, mark: '' },
  laoYang: { name: '重', full: '老阳', bit: 1, moving: true, mark: '○' },
  laoYin: { name: '交', full: '老阴', bit: 0, moving: true, mark: '×' },
};

export function tossFromBacks(backs, conventionId = 'backYang') {
  const yangCount = conventionId === 'faceYang' ? 3 - backs : backs;
  let result;
  if (yangCount === 3) result = RESULTS.laoYang;
  else if (yangCount === 2) result = RESULTS.shaoYin;
  else if (yangCount === 1) result = RESULTS.shaoYang;
  else result = RESULTS.laoYin;
  return { backs, yangCount, ...result, coins: Array.from({ length: 3 }, (_, i) => (i < backs ? '背' : '字')) };
}

export function tossOnce(rand, conventionId = 'backYang') {
  const coins = [0, 0, 0].map(() => (rand() < 0.5 ? '背' : '字'));
  const backs = coins.filter((c) => c === '背').length;
  const t = tossFromBacks(backs, conventionId);
  return { ...t, coins };
}

export function shakeSix(seed, conventionId = 'backYang') {
  const rand = mulberry32(seed);
  const tosses = Array.from({ length: 6 }, () => tossOnce(rand, conventionId));
  return { seed, conventionId, tosses, ...bitsFromTosses(tosses) };
}

export function bitsFromTosses(tosses) {
  const bits = tosses.map((t) => t.bit);
  const moving = tosses.map((t, i) => (t.moving ? i + 1 : null)).filter(Boolean);
  return { bits, moving };
}

// 手工录入：单/拆/重/交（初爻在前）
export function tossesFromMarks(marks) {
  const map = { 单: RESULTS.shaoYang, 拆: RESULTS.shaoYin, 重: RESULTS.laoYang, 交: RESULTS.laoYin };
  return marks.map((m) => {
    const r = map[m];
    if (!r) throw new Error(`未知爻记法: ${m}（应为 单/拆/重/交）`);
    const yangCount = r.bit === 1 ? (r.moving ? 3 : 1) : 0;
    const backs = yangCount; // 展示用（背为阳口径）
    return { backs, yangCount, coins: Array.from({ length: 3 }, (_, i) => (i < backs ? '背' : '字')), ...r };
  });
}

export function tossLineText(toss, index) {
  return `第${index + 1}爻（初→上）：${toss.coins.join('')} → ${toss.name}（${toss.full}${toss.moving ? '·动' : ''}）`;
}

export function distribution(tosses) {
  const acc = { 单: 0, 拆: 0, 重: 0, 交: 0 };
  for (const t of tosses) acc[t.name] += 1;
  const total = tosses.length || 1;
  return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, { count: v, ratio: v / total }]));
}

export { RESULTS };
