// bagua.mjs — 八卦/六十四卦 结构、纳甲、宫位、世应、六亲、六兽、伏神（复刻规则层）
// 全部由 八宫卦变 规则生成，并用「卦名↔上下卦」自校验，防止表错误。

export const TRIGRAMS = {
  乾: { bits: [1, 1, 1], element: '金', symbol: '☰', nature: '天', inner: ['甲子', '甲寅', '甲辰'], outer: ['壬午', '壬申', '壬戌'] },
  兑: { bits: [1, 1, 0], element: '金', symbol: '☱', nature: '泽', inner: ['丁巳', '丁卯', '丁丑'], outer: ['丁亥', '丁酉', '丁未'] },
  离: { bits: [1, 0, 1], element: '火', symbol: '☲', nature: '火', inner: ['己卯', '己丑', '己亥'], outer: ['己酉', '己未', '己巳'] },
  震: { bits: [1, 0, 0], element: '木', symbol: '☳', nature: '雷', inner: ['庚子', '庚寅', '庚辰'], outer: ['庚午', '庚申', '庚戌'] },
  巽: { bits: [0, 1, 1], element: '木', symbol: '☴', nature: '风', inner: ['辛丑', '辛亥', '辛酉'], outer: ['辛未', '辛巳', '辛卯'] },
  坎: { bits: [0, 1, 0], element: '水', symbol: '☵', nature: '水', inner: ['戊寅', '戊辰', '戊午'], outer: ['戊申', '戊戌', '戊子'] },
  艮: { bits: [0, 0, 1], element: '土', symbol: '☶', nature: '山', inner: ['丙辰', '丙午', '丙申'], outer: ['丙戌', '丙子', '丙寅'] },
  坤: { bits: [0, 0, 0], element: '土', symbol: '☷', nature: '地', inner: ['乙未', '乙巳', '乙卯'], outer: ['癸丑', '癸亥', '癸酉'] },
};

const STEM_ELEMENT = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const BRANCH_ELEMENT = { 子: '水', 亥: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 辰: '土', 戌: '土', 丑: '土', 未: '土' };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

const PALACE_ORDER = ['乾', '坎', '艮', '震', '巽', '离', '坤', '兑'];
const PALACE_NAMES = {
  乾: ['乾为天', '天风姤', '天山遁', '天地否', '风地观', '山地剥', '火地晋', '火天大有'],
  坎: ['坎为水', '水泽节', '水雷屯', '水火既济', '泽火革', '雷火丰', '地火明夷', '地水师'],
  艮: ['艮为山', '山火贲', '山天大畜', '山泽损', '火泽睽', '天泽履', '风泽中孚', '风山渐'],
  震: ['震为雷', '雷地豫', '雷水解', '雷风恒', '地风升', '水风井', '泽风大过', '泽雷随'],
  巽: ['巽为风', '风天小畜', '风火家人', '风雷益', '天雷无妄', '火雷噬嗑', '山雷颐', '山风蛊'],
  离: ['离为火', '火山旅', '火风鼎', '火水未济', '山水蒙', '风水涣', '天水讼', '天火同人'],
  坤: ['坤为地', '地雷复', '地泽临', '地天泰', '雷天大壮', '泽天夬', '水天需', '水地比'],
  兑: ['兑为泽', '泽水困', '泽地萃', '泽山咸', '水山蹇', '地山谦', '雷山小过', '雷泽归妹'],
};
const PATTERN_FLIPS = [
  [], [0], [0, 1], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 4], [4],
];
const PATTERN_LABEL = ['本宫', '一世', '二世', '三世', '四世', '五世', '游魂', '归魂'];
const SHI_YING = [[6, 3], [1, 4], [2, 5], [3, 6], [4, 1], [5, 2], [4, 1], [3, 6]];
const NATURE_TO_TRIGRAM = Object.fromEntries(Object.entries(TRIGRAMS).map(([k, v]) => [v.nature, k]));

export const BEASTS = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];

function relationFor(palaceElement, lineElement) {
  if (lineElement === palaceElement) return '兄弟';
  if (SHENG[lineElement] === palaceElement) return '父母';
  if (SHENG[palaceElement] === lineElement) return '子孙';
  if (KE[lineElement] === palaceElement) return '官鬼';
  return '妻财';
}

function bitsToTrigram(bits) {
  const key = bits.join('');
  for (const [name, t] of Object.entries(TRIGRAMS)) if (t.bits.join('') === key) return name;
  throw new Error(`unknown trigram bits ${key}`);
}

function parseNameToTrigrams(name) {
  const pure = name.match(/^(.)为(.)$/);
  if (pure) {
    if (!TRIGRAMS[pure[1]]) throw new Error(`未知卦名: ${name}`);
    return [pure[1], NATURE_TO_TRIGRAM[pure[2]]];
  }
  return [NATURE_TO_TRIGRAM[name[0]], NATURE_TO_TRIGRAM[name[1]]];
}

function buildHexagram(palace, patternIdx, name) {
  const pure = [...TRIGRAMS[palace].bits, ...TRIGRAMS[palace].bits]; // 八纯卦：上下同卦
  const bits = pure.slice();
  for (const flip of PATTERN_FLIPS[patternIdx]) bits[flip] = bits[flip] ? 0 : 1;
  const lower = bitsToTrigram(bits.slice(0, 3));
  const upper = bitsToTrigram(bits.slice(3, 6));
  const [expectUpper, expectLower] = parseNameToTrigrams(name);
  if (expectUpper !== upper || expectLower !== lower) {
    throw new Error(`卦名/卦象不一致: ${name} 期望 ${expectUpper}/${expectLower} 实际 ${upper}/${lower}`);
  }
  const palaceElement = TRIGRAMS[palace].element;
  const naJia = [];
  for (let pos = 1; pos <= 6; pos += 1) {
    const gz = pos <= 3 ? TRIGRAMS[lower].inner[pos - 1] : TRIGRAMS[upper].outer[pos - 4];
    const branch = gz[1];
    const el = BRANCH_ELEMENT[branch];
    naJia.push({ pos, gz, stem: gz[0], stemElement: STEM_ELEMENT[gz[0]], branch, element: el, relation: relationFor(palaceElement, el) });
  }
  const [shi, ying] = SHI_YING[patternIdx];
  return {
    name, upper, lower, bits, palace, palaceElement, pattern: PATTERN_LABEL[patternIdx], patternIdx, shi, ying, naJia,
  };
}

const HEXAGRAMS = [];
{
  for (const palace of PALACE_ORDER) {
    PALACE_NAMES[palace].forEach((name, idx) => {
      HEXAGRAMS.push(buildHexagram(palace, idx, name));
    });
  }
}
const BY_NAME = new Map(HEXAGRAMS.map((h) => [h.name, h]));
const BY_TRIGRAMS = new Map(HEXAGRAMS.map((h) => [`${h.upper}${h.lower}`, h]));
const PURE_BY_PALACE = new Map(PALACE_ORDER.map((p) => [p, BY_NAME.get(PALACE_NAMES[p][0])]));

export function listHexagrams() { return HEXAGRAMS; }
export function getHexagramByName(name) { return BY_NAME.get(name) ?? null; }
export function getHexagramByTrigrams(upper, lower) { return BY_TRIGRAMS.get(`${upper}${lower}`) ?? null; }
export function hexagramFromBits(bits) {
  const lower = bitsToTrigram(bits.slice(0, 3));
  const upper = bitsToTrigram(bits.slice(3, 6));
  return getHexagramByTrigrams(upper, lower);
}

export function beastsForDayStem(stem) {
  const start = { 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5 }[stem];
  return Array.from({ length: 6 }, (_, i) => BEASTS[(start + i) % 6]); // 初爻起
}

// 伏神：本宫首卦同爻位之爻（用于主卦中缺失的六亲）
export function fuShen(hex) {
  const pure = PURE_BY_PALACE.get(hex.palace);
  const present = new Set(hex.naJia.map((l) => l.relation));
  const out = [];
  for (const rel of ['父母', '子孙', '官鬼', '妻财', '兄弟']) {
    if (present.has(rel)) continue;
    for (const line of pure.naJia) {
      if (line.relation === rel) {
        out.push({ pos: line.pos, gz: line.gz, branch: line.branch, element: line.element, relation: rel });
      }
    }
  }
  return out;
}

export function flipLines(bits, movingPositions1Based) {
  const next = bits.slice();
  for (const p of movingPositions1Based) next[p - 1] = next[p - 1] ? 0 : 1;
  return next;
}

export function relationForExport(palaceElement, element) { return relationFor(palaceElement, element); }
export { STEM_ELEMENT, BRANCH_ELEMENT, PALACE_ORDER, PURE_BY_PALACE, PATTERN_LABEL };
