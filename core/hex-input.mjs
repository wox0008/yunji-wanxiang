export const isPositiveCastNumber=n=>Number.isSafeInteger(n)&&n>0;
export const isMovingLine=n=>Number.isInteger(n)&&n>=1&&n<=6;
export function validMovingLines(lines) {
  return Array.isArray(lines)&&lines.every(isMovingLine)&&new Set(lines).size===lines.length;
}
export function requireCastNumbers(...numbers) {
  if (!numbers.every(isPositiveCastNumber)) throw Error('起卦数须为可准确记录的正整数');
}
export function hanCount(text) { return String(text||'').match(/\p{Script=Han}/gu)?.length||0; }
