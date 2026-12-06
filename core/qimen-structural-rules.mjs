import { QIMEN_EXCERPTS } from './qimen-classical-excerpts.mjs';
// Unchanged pure structural detector extracted from the existing local classical reader.
// Original source SHA256: cfcc357e29a05efc363d15897d2d08ff8ffdae6d1a7e6237aaaf471906a68f24
const COMMIT = 'bc39883e39311208586697e3e60138b1590429a6';
const BUNDLE = '6bed2f1763b80ff88931b71db0b09cfc680b92a69931538abbc211df81257dac';
const PALACES = ['1', '2', '3', '4', '6', '7', '8', '9'];
const ALL_PALACES = [...PALACES, '5'].sort();
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const CONTROLS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const GAN_ELEMENT = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const PALACE_ELEMENT = { 1: '水', 2: '土', 3: '木', 4: '木', 6: '金', 7: '金', 8: '土', 9: '火' };
const STAR_HOME = { 天蓬: '1', 天芮: '2', 天冲: '3', 天辅: '4', 天心: '6', 天柱: '7', 天任: '8', 天英: '9' };
const STAR_ELEMENT = { 天蓬: '水', 天芮: '土', 禽芮: '土', 天冲: '木', 天辅: '木', 天心: '金', 天柱: '金', 天任: '土', 天英: '火' };
const GATE_HOME = { 休门: '1', 死门: '2', 伤门: '3', 杜门: '4', 开门: '6', 惊门: '7', 生门: '8', 景门: '9' };
const GATE_ELEMENT = { 休门: '水', 死门: '土', 伤门: '木', 杜门: '木', 开门: '金', 惊门: '金', 生门: '土', 景门: '火' };
const OPPOSITE = { 1: '9', 9: '1', 2: '8', 8: '2', 3: '7', 7: '3', 4: '6', 6: '4' };
const PUNISHMENT = { 戊: '3', 己: '2', 庚: '8', 辛: '9', 壬: '4', 癸: '4' };
const SOURCES = {
  DUNJIA_YANYI_WANGZHANG: { title: '遁甲演義', revision: '2082234', url: 'https://zh.wikisource.org/w/index.php?title=遁甲演義&oldid=2082234', burial: { 乙: '2', 丙: '6', 丁: '8' }, punishmentScope: 'CURRENT_INSTRUMENT' },
  BAOJIAN_PATTERN_TEXT: { title: '奇門寶鑑御定', revision: '2353651', url: 'https://zh.wikisource.org/w/index.php?title=奇门宝鉴御定&oldid=2353651', burial: { 乙: '2', 丙: '6', 丁: '6' }, punishmentScope: 'MOVING_INSTRUMENTS' },
};

function profileSource(profile) {
  const source = SOURCES[profile];
  if (!source) throw new RangeError('QIMEN_CLASSICAL_PROFILE_UNSUPPORTED');
  return source;
}

function relation(subject, object) {
  if (subject === object) return '比和';
  if (GENERATES[subject] === object) return '生出';
  if (GENERATES[object] === subject) return '生入';
  if (CONTROLS[subject] === object) return '克出';
  if (CONTROLS[object] === subject) return '克入';
  throw new RangeError('QIMEN_CLASSICAL_ELEMENT_UNBOUND');
}

export function detectQimenStructuralRules({ palaces, dayGan, timeGan, currentInstrument, profile } = {}) {
  const source = profileSource(profile);
  if (!Array.isArray(palaces) || palaces.length !== 8
      || palaces.map((p) => p.number).sort().join() !== PALACES.join()) throw new TypeError('QIMEN_CLASSICAL_STRUCTURAL_INPUT_INVALID');
  if (!/^[甲乙丙丁戊己庚辛壬癸]$/.test(dayGan) || !/^[甲乙丙丁戊己庚辛壬癸]$/.test(timeGan) || !Object.hasOwn(PUNISHMENT, currentInstrument)) throw new TypeError('QIMEN_CLASSICAL_STRUCTURAL_CLOCK_INVALID');
  const output = [];
  const add = (name, palace, section, condition, rawText) => output.push({ name, ...(palace ? { palace } : {}),
    matchedCondition: condition, rawText, profile, source: { title: source.title, revision: source.revision, url: source.url, section },
    interpretation: 'STRUCTURAL_MATCH_WITH_SOURCE_CONDITIONS_RETAINED' });
  for (const p of palaces) {
    for (const { stem } of p.heavenStems) {
      if (PUNISHMENT[stem] === p.number && (source.punishmentScope === 'MOVING_INSTRUMENTS' || stem === currentInstrument)) {
        add('六儀擊刑', p.number, '六儀擊刑', { plate: 'HEAVEN', stem, currentInstrument, scope: source.punishmentScope },
          QIMEN_EXCERPTS[0]);
      }
      if (source.burial[stem] === p.number) add('三奇入墓', p.number, '三奇入墓', { plate: 'HEAVEN', stem, burialProfile: profile },
        profile === 'DUNJIA_YANYI_WANGZHANG' ? QIMEN_EXCERPTS[1] : QIMEN_EXCERPTS[2]);
    }
    if (CONTROLS[GATE_ELEMENT[p.gate]] === PALACE_ELEMENT[p.number]) add('門迫', p.number, '門迫', { gate: p.gate, gateElement: GATE_ELEMENT[p.gate], palaceElement: PALACE_ELEMENT[p.number] },
      QIMEN_EXCERPTS[3]);
  }
  if (CONTROLS[GAN_ELEMENT[timeGan]] === GAN_ELEMENT[dayGan] && GAN.indexOf(timeGan) % 2 === GAN.indexOf(dayGan) % 2) {
    add('五不遇時', null, '五不遇時', { dayGan, timeGan, samePolarity: true }, QIMEN_EXCERPTS[4]);
  }
  for (const [kind, key, homes] of [['九星', 'star', STAR_HOME], ['八門', 'gate', GATE_HOME]]) {
    const home = (p) => homes[p[key] === '禽芮' ? '天芮' : p[key]];
    const original = palaces.every((p) => home(p) === p.number);
    const opposite = palaces.every((p) => home(p) === OPPOSITE[p.number]);
    if (original && profile === 'BAOJIAN_PATTERN_TEXT' && timeGan === '甲') {
      add(`${kind}本位_天輔時`, null, '釋反吟伏吟與釋天輔時', { kind, jiaHour: true }, QIMEN_EXCERPTS[5]);
    } else if (original) add(`${kind}伏吟`, null, '伏吟', { kind, allEightAtOriginalPalaces: true }, QIMEN_EXCERPTS[6]);
    if (opposite) add(`${kind}反吟`, null, '反吟', { kind, allEightAtOppositePalaces: true }, QIMEN_EXCERPTS[7]);
  }
  return output;
}
