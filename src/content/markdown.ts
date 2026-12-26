import { strumming } from './strumming';
import MarkdownIt from 'markdown-it';
import type { Token } from 'markdown-it';
import { diagrams } from './fingerings';
import { articleHeadingId, type ArticleHeading } from './articleHeadings';

const md = new MarkdownIt({ html: false });
md.renderer.rules.heading_open = (tokens, index, options, _env, renderer) => {
  const opening = renderer.renderToken(tokens, index, options);
  const id = tokens[index].attrGet('id');
  return id ? opening + `<a class="heading-anchor" href="#${encodeURIComponent(id)}">` : opening;
};
md.renderer.rules.heading_close = (tokens, index, options, _env, renderer) => {
  const closing = renderer.renderToken(tokens, index, options);
  return tokens[index - 2]?.attrGet('id') ? '</a>' + closing : closing;
};
export function renderArticleMarkdown(text: string) {
  const headings: ArticleHeading[] = [];
  const html = renderMarkdown(text, 'article', headings);
  return { html, headings };
}

// The article page already renders the post title as <h1>. Drop a leading body
// title and demote any later "#" so the page cannot emit a second <h1>.
function normalizeArticleHeadings(tokens: Token[]) {
  if (tokens[0]?.type === 'heading_open' && tokens[0].tag === 'h1'
    && tokens[1]?.type === 'inline' && tokens[2]?.type === 'heading_close') {
    tokens.splice(0, 3);
  }
  for (const token of tokens) {
    if ((token.type === 'heading_open' || token.type === 'heading_close') && token.tag === 'h1') {
      token.tag = 'h2';
    }
  }
}

export function renderMarkdown(text: string, mode: 'article' | 'editable' | 'diagrams' = 'article', headings?: ArticleHeading[]) {
  const previews: string[] = [];
  const tokens = md.parse(text, {});
  if (mode === 'article') normalizeArticleHeadings(tokens);
  if (headings) {
    const used = new Set<string>();
    for (const [index, token] of tokens.entries()) {
      if (token.type !== 'heading_open' || (token.tag !== 'h2' && token.tag !== 'h3')) continue;
      const title = tokens[index + 1]?.children?.map(child => child.content).join('').trim();
      if (!title) continue;
      const id = articleHeadingId(title, used);
      token.attrSet('id', id);
      const inline = tokens[index + 1];
      inline.children = inline.children?.filter(child => child.type !== 'link_open' && child.type !== 'link_close') ?? null;
      headings.push({ id, title, level: token.tag === 'h2' ? 2 : 3 });
    }
  }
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
