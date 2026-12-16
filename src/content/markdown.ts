import { strumming } from './strumming';
import MarkdownIt from 'markdown-it';
import { diagrams } from './fingerings';

const md = new MarkdownIt({ html: false });
export function renderMarkdown(text: string, mode: 'article' | 'editable' | 'diagrams' = 'article') {
  const previews: string[] = [];
  const tokens = md.parse(text, {});
  for (let i=0; i<tokens.length; i++) {
    if (tokens[i].type !== 'table_open') continue;
    const rows:string[][] = [];
    let end = i+1;
    for (; end<tokens.length && tokens[end].type !== 'table_close'; end++) {
      const t = tokens[end];
      if (t.type === 'tr_open') rows.push([]);
      if (t.type === 'inline') rows.at(-1)!.push(t.content.trim());
    }
    const html = diagrams(rows) || strumming(rows);
    if (!html) continue;
    if (mode === 'diagrams') {
      previews.push(html);
      i = end;
      continue;
    }
    const block = tokens[i];
    block.type = 'html_block';
    if (mode === 'editable') {
      const lines = rows.map(row => '| ' + row.join(' | ') + ' |');
      lines.splice(1, 0, '|'+ ' --- |'.repeat(rows[0].length));
      const source = md.utils.escapeHtml(lines.join('\n'));
      block.content = `<div data-diagram-source="${source}"></div>`;
    } else {
      block.content = html;
    }
    tokens.splice(i+1,end-i);
  }
  if (mode === 'diagrams') return previews.join('');
  return md.renderer.render(tokens,md.options,{});
}
