// Count each eligible substance or condition on the first day it qualifies.
// Use the first day of the essay's publication month as the chart boundary.
const start = '2024-10-01';
const dayMs = 86400000;
const day = date => (Date.parse(date) - Date.parse(start)) / dayMs;
const percent = fraction => Number((fraction * 100).toFixed(4));

export function timeline(records, metric, end) {
  const first = new Map();
  const cure = metric === 'cures';
  for (const record of records) {
    if (cure && !record.counts_as_cure) continue;
    const key = cure ? record.condition_id : record.active_substance.trim().toLowerCase();
    let date = record.approval.date;
    if (cure) {
      const verified = record.cure_verified_at ?? record.reviewed_at;
      if (verified > date) date = verified;
    }
    if (!first.has(key) || date < first.get(key)) first.set(key, date);
  }

  const duration = day(end);
  if (duration <= 0) throw new Error('Review date must follow the start of the tracker.');
  const points = [[0, 0]];
  for (const date of [...first.values()].sort()) {
    if (date > end) throw new Error('A counted milestone is later than the dataset review date.');
    const offset = Math.max(0, day(date));
    const previous = points.at(-1);
    if (previous[0] === offset) previous[1]++;
    else points.push([offset, previous[1] + 1]);
  }
  return { duration, points };
}

export function renderTimeline(records, metric, end) {
  const { duration, points } = timeline(records, metric, end);
  const total = points.at(-1)[1];
  const ceiling = Math.max(2, 2 * Math.ceil(total / 2));
  const x = offset => percent(offset / duration);
  const y = value => percent(1 - value / ceiling);
  const path = 'M0 ' + y(points[0][1]) + points.slice(1).map(([offset, value]) =>
    `H${x(offset)}V${y(value)}`).join('') + 'H100';
  const firstYear = Number(start.slice(0, 4));
  const ticks = [[0, firstYear]];
  // Leave room for the last label if review falls close to an anniversary.
  const finalYear = Number(end.slice(0, 4));
  const step = Math.max(1, Math.ceil((finalYear - firstYear) / 4));
  for (let year = firstYear + step; year < finalYear; year += step) {
    const date = year + start.slice(4);
    const offset = day(date);
    if (x(offset) < 78) ticks.push([offset, year]);
  }
  ticks.push([duration, finalYear]);
  const markers = ticks.map(([offset, year]) => {
    const value = points.findLast(([at]) => at <= offset)[1];
    return `<span class="tick" style="left:${x(offset)}%;--level:${y(value)}%"><span>${year}</span></span>`;
  }).join('');
  const name = metric === 'cures' ? 'Diseases cured with AI' : 'Approved AI-designed drugs';
  const summary = points.map(([at, value]) =>
    `${new Date(Date.parse(start) + at * dayMs).toISOString().slice(0, 10)}: ${value}`).join(', ');
  const earlyRise = points.some(([at, count]) => count > 0 && x(at) < 40);
  return `<div class="history${earlyRise ? ' early-rise' : ''}" data-start="${start}" data-points='${JSON.stringify(points)}' data-ceiling="${ceiling}">
        <div class="plot" role="img" aria-label="${name}, cumulative through ${end}. ${summary}">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="wash-${metric}" x1="0" x2="0" y1="0" y2="1">
                <stop stop-color="currentColor" stop-opacity=".18"/>
                <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
              </linearGradient>
            </defs>
            <path d="${path}V160H0Z" fill="url(#wash-${metric})"/>
            <path d="${path}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          </svg>
          <div class="ticks">${markers}</div>
        </div>
        <div class="cursor" hidden><span class="reading"></span></div>
        <input hidden type="range" min="0" max="${duration}" value="${duration}" aria-label="${name} by date">
      </div>`;
}
