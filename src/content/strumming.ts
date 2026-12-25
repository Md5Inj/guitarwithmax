const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function strumming([header, ...rows]: string[][]) {
  if (!header || !/^(сч[её]т|count)$/i.test(header[0]) || !rows.length) return '';
  const beats = header.slice(1);
  if (![3, 4, 6, 8].includes(beats.length) || beats.some(b => !b)) return '';
  const width = 432;
  const step = 400 / beats.length;
  const bars = [];
  for (const [label, ...cells] of rows) {
    if (!label || cells.length !== beats.length) return '';
    const marks = cells.map(cell => cell.match(/^(?:(\S+)\s+)?([↓↑—-])$/u));
    if (marks.some(m => !m) || !marks.some(m => /[↓↑]/.test(m![2]))) return '';
    const hasChords = marks.some(m => m![1]);
    const y = hasChords ? 75 : 52;
    const columns = marks.map((match, i) => {
      const [, chord, stroke] = match!;
      const offbeat = (beats.length === 6 || beats.length === 8) && i % 2;
      const arrow = /[↓↑]/.test(stroke)
        ? `<path d="M0 -15V15 M-10 5L0 15L10 5" transform="rotate(${stroke === '↑' ? 180 : 0})" stroke="#262626" stroke-width="4"/>`
        : '<path d="M-7 0H7" stroke="#777" stroke-width="3"/>';
      return `<g transform="translate(${16+step*(i+.5)} ${y})">
        ${chord ? `<text fill="#222" y="-26" font-size="17" font-weight="700">${escape(chord)}</text>` : ''}
        ${arrow}
        <text y="41" font-size="15" font-weight="${offbeat ? 400 : 700}" fill="${offbeat ? '#555' : '#222'}">${escape(beats[i])}</text>
      </g>`;
    });
    bars.push(`<svg xmlns="http://www.w3.org/2000/svg" role="img" width="${width}" height="${y+56}" viewBox="0 0 ${width} ${y+56}">
      <title>${escape(label)}. ${escape(beats.map((b,i) => b+' '+cells[i]).join(', '))}</title>
      <g font-family="Arial,sans-serif" fill="#222" text-anchor="middle" stroke-linecap="round" stroke-linejoin="round">
        <text x="216" y="23" font-size="17" font-weight="700">${escape(label)}</text>
        <g fill="none">${columns.join('')}</g>
      </g></svg>`);
  }
  return '<div class="strumming">'+bars.join('')+'</div>';
}
