import { shapes } from './chords';

// Positions and finger numbers both run from the sixth string to the first.
const fingers: Record<keyof typeof shapes, string> = {
  Em:'023000', Am:'002310', E:'023100', A:'002340',
  C:'032010', D:'000132', G:'320004', F:'003210',
  'D/A':'000132', Fmaj7:'003210', A7:'002030', D7:'000213',
  E7:'020100', G7:'320001',
};
const escape = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function diagram([name,...cells]: string[]) {
  if (!name || cells.length !== 6 || !cells.every(c => /^(?:[xX0]|[1-9]\d?(?::[1-4])?)$/.test(c))) return '';
  const frets = cells.map(c => c.split(':')[0].toLowerCase());
  const known = (Object.keys(shapes) as (keyof typeof shapes)[]).find(k =>
    frets.every((f,i) => shapes[k][i] === f));
  const pressed = frets.map(Number).filter(n => n > 0);
  const first = Math.max(...pressed,0) > 4 ? Math.min(...pressed) : 1;
  const rows = Math.max(4, Math.max(...pressed,0) - first + 1);
  if (rows > 7) return '';
  const bottom = 78 + rows * 43;
  const title = escape(name);
  const marks = frets.map((f,i) => {
    const x = 32 + i * 23;
    const line = `<path d="M${x} 78V${bottom}"/>`;
    if (f === '0' || f === 'x') return line + `<text x="${x}" y="70" font-size="16">${f === '0' ? 'O' : 'X'}</text>`;
    const y = 99.5 + (Number(f) - first) * 43;
    const finger = cells[i].split(':')[1] || (known ? fingers[known][i] : '');
    return line + `<circle cx="${x}" cy="${y}" r="10" fill="#404040"/><text x="${x}" y="${y+4}" font-size="12" fill="white">${finger}</text>`;
  }).join('');
  const lines = Array.from({length:rows+1},(_,i) =>
    `<path d="M32 ${78+i*43}H147" stroke-width="${!i && first===1 ? 5 : 1}"/>`).join('');
  return `<svg viewBox="0 0 180 ${bottom+22}" width="180" height="${bottom+22}" role="img" xmlns="http://www.w3.org/2000/svg">
    <title>${title} — ${frets.join(' ')}</title>
    <g font-family="Arial,sans-serif" font-weight="700" fill="#222" text-anchor="middle">
    <text x="90" y="44" font-size="${Math.min(31, 205/name.length)}">${title}</text>
    ${first>1 ? `<text x="15" y="105" font-size="14">${first}</text>` : ''}
    ${lines}${marks}</g></svg>`;
}

export function diagrams(rows:string[][]) {
  const [header,...body] = rows;
  if (!header || !/^(аккорд|chord)$/i.test(header[0]) || header.slice(1).join(',') !== '6,5,4,3,2,1' || !body.length) return '';
  const cards = body.map(diagram);
  return cards.every(Boolean) ? '<div class="fingerings">'+cards.join('')+'</div>' : '';
}

export function chordHelp(ru:boolean) {
  return ru
    ? 'Слева направо идут струны от шестой (самой толстой) до первой. X — пропустите струну, O — сыграйте открытую. Точки показывают, где прижать струны. Цифры в кружках обозначают пальцы от указательного (1) до мизинца (4).'
    : 'Strings run from the thickest (6th) on the left to the thinnest (1st) on the right. Skip X and play O open. Dots show where to press. Numbers inside dots indicate fingers from index (1) to little finger (4).';
}
