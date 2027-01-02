// 어디서 막혔는지 마디 단위로 모아, 다시 연습할 구간을 고른다.

/** 그 시각이 몇 번째 마디인지 (0부터). 반올림 오차로 앞 마디에 붙지 않게 조금 봐준다. */
export const barAt = (time, barSeconds) => Math.max(0, Math.floor(time / barSeconds + 1e-3));

/**
 * 가장 많이 틀린 마디를 중심으로, 이어서 틀린 이웃 마디까지 묶는다.
 * @param {Map<number, number>} misses 마디 번호(0부터) → 틀린 횟수
 * @param {number} maxBars 한 번에 연습할 최대 마디 수. 길면 반복하는 뜻이 없다.
 * @returns {{first:number, last:number, count:number}|null}
 */
export function worstPassage(misses, maxBars = 4) {
  let worst = null;
  for (const [bar, count] of misses) {
    if (count > 0 && (!worst || count > worst.count || (count === worst.count && bar < worst.bar))) worst = { bar, count };
  }
  if (!worst) return null;
  let first = worst.bar;
  let last = worst.bar;
  let count = worst.count;
  while (last - first + 1 < maxBars) {
    const before = misses.get(first - 1) ?? 0;
    const after = misses.get(last + 1) ?? 0;
    if (!before && !after) break;
    if (before > after) { first--; count += before; } else { last++; count += after; }
  }
  return { first, last, count };
}
