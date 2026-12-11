const STREET_ORDER = ['preflop', 'flop', 'turn', 'river', 'showdown'];

function streetFromLine(line) {
  const m = line.match(/^\[(\w+)\]/i);
  return m ? m[1].toLowerCase() : '';
}

/** Agrupa linhas por street para UI do histórico da mão. */
export function renderHandHistoryHtml(lines) {
  if (!lines?.length) return '';
  const buckets = new Map();
  const other = [];
  for (const line of lines) {
    const st = streetFromLine(line);
    if (st && STREET_ORDER.includes(st)) {
      if (!buckets.has(st)) buckets.set(st, []);
      buckets.get(st).push(line);
    } else {
      other.push(line);
    }
  }
  let html = '';
  for (const line of other) {
    html += `<li class="hand-history-line">${line}</li>`;
  }
  for (const st of STREET_ORDER) {
    const group = buckets.get(st);
    if (!group?.length) continue;
    const label = st.charAt(0).toUpperCase() + st.slice(1);
    html += `<li class="hand-history-street"><span class="hand-history-street-label">${label}</span><ul class="hand-history-street-list">`;
    for (const line of group) {
      const body = line.replace(/^\[\w+\]\s*/i, '');
      html += `<li class="hand-history-line">${body}</li>`;
    }
    html += '</ul></li>';
  }
  return html;
}

export function paintHandHistoryList(ul, lines) {
  if (!ul) return;
  ul.innerHTML = renderHandHistoryHtml(lines);
}