import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({ html: false });
export function renderMarkdown(text: string) {
  return md.render(text);
}
