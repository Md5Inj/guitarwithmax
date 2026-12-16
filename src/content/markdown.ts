import MarkdownIt from 'markdown-it';
import { diagrams } from './fingerings';

const md = new MarkdownIt({ html: false });
export function renderMarkdown(text: string, editable = false) {
  if (editable) return md.render(text);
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
    const html = diagrams(rows);
    if (!html) continue;
    const block = tokens[i];
    block.type = 'html_block';
    block.content = html;
    tokens.splice(i+1,end-i);
  }
  return md.renderer.render(tokens,md.options,{});
}
