import { diagramPreview } from './diagramPreview';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TableKit } from '@tiptap/extension-table';
import { Image } from '@tiptap/extension-image';
import { renderMarkdown } from '../content/markdown';

const form = document.querySelector<HTMLFormElement>('#editor')!;
const state = document.getElementById('state')!;
const tabs = form.querySelectorAll<HTMLButtonElement>('[data-lang]');
const versions = form.querySelectorAll<HTMLElement>('[data-version]');
const dialog = form.querySelector('dialog')!;
const cover = form.querySelector<HTMLImageElement>('#cover')!;
let dirty = false;
function changed() {
  dirty = true;
  state.textContent = 'Есть несохранённые изменения';
}
form.addEventListener('input', changed);
window.addEventListener('beforeunload', e => {
  if (dirty) { e.preventDefault(); e.returnValue = true; }
});
function select(lang: string) {
  versions.forEach(panel => panel.hidden = panel.dataset.version !== lang);
  tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.lang === lang)));
}
tabs.forEach(tab => tab.onclick = () => select(tab.dataset.lang!));
if (document.querySelector('.error')?.textContent?.startsWith('EN')) select('en');
form.addEventListener('invalid', event => {
  const panel = (event.target as Element).closest<HTMLElement>('[data-version]');
  if (panel) select(panel.dataset.version!);
}, true);
form.addEventListener('submit', event => {
  if ((event.submitter as HTMLButtonElement)?.value === 'unpublish' &&
      !confirm('Обе версии исчезнут с сайта. Текущие правки сохранятся как черновик. Продолжить?')) {
    event.preventDefault();
    return;
  }
  dirty = false;
});
form.querySelectorAll<HTMLInputElement>('[name=cover]').forEach(radio => {
  radio.onchange = () => cover.src = radio.parentElement!.querySelector('img')!.src;
});
const latin = 'a b v g d e yo zh z i y k l m n o p r s t u f kh ts ch sh shch _ y _ e yu ya'.split(' ');
const alphabet = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
function slugify(text: string) {
  return text.toLowerCase().replace(/[а-яё]/g, c => latin[alphabet.indexOf(c)].replace('_',''))
    .replace(/[^a-z0-9]+/g,'-').slice(0,120).replace(/^-|-$/g,'');
}
const slugs = form.querySelectorAll<HTMLInputElement>('[name$=_slug]');
slugs.forEach(input => input.oninput = () => input.dataset.custom = 'yes');
function updateSlugs() {
  const titles = Array.from(form.querySelectorAll<HTMLTextAreaElement>('.headline'), el => el.value);
  slugs.forEach((slug,i) => {
    if (!slug.readOnly && !slug.dataset.custom && !slug.defaultValue)
      slug.value = slugify(titles[i] || titles[1-i]);
  });
}
form.querySelectorAll('.headline').forEach(el => el.addEventListener('input',updateSlugs));
document.getElementById('delete-post')?.addEventListener('click', () => {
  const data = new FormData(form);
  const title = data.get('ru_title') || data.get('en_title') || data.get('en_slug');
  if (!confirm('Удалить «' + title + '» навсегда? Обе языковые версии и черновик будут удалены без восстановления.')) return;
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.hidden = true;
  submit.formNoValidate = true;
  submit.name = 'action';
  submit.value = 'delete';
  form.append(submit);
  form.requestSubmit(submit);
});
versions.forEach(panel => {
  const input = panel.querySelector<HTMLTextAreaElement>('.md-input')!;
  const ru = panel.dataset.version === 'ru';
  const counter = panel.querySelector<HTMLElement>('[data-count]')!;
  function count() {
    counter.textContent = 'Слов · ' + (input.value.match(/[\p{L}\p{N}]+/gu)?.length ?? 0);
  }
  count();
  input.addEventListener('input', count);
  const host = panel.querySelector<HTMLElement>('.md-live')!;
  const modes = panel.querySelectorAll<HTMLButtonElement>('[data-mode]');
  // Markdown-it terminates every fenced block with a newline. Tiptap adds it back on export.
  const editorContent = () => renderMarkdown(input.value, 'editable').replace(/\n<\/code><\/pre>/g, '</code></pre>');
  const editor = new Editor({
    element: host,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false }, underline: false }),
      Markdown, diagramPreview, TableKit, Image.configure({ inline: true }),
    ],
    content: editorContent(),
    editorProps: { attributes: { class: 'md-body', role: 'textbox', 'aria-label': 'Текст статьи', 'aria-multiline': 'true', lang: panel.dataset.version! } },
    onUpdate: ({ editor }) => {
      input.value = editor.getMarkdown();
      count();
      changed();
    },
  });
  const rowTools = panel.querySelector<HTMLElement>('.md-rows')!;
  editor.on('transaction', () => rowTools.hidden = !editor.isActive('table'));
  const source = panel.querySelector<HTMLElement>('.md-source')!;
  const preview = source.querySelector<HTMLElement>('.md-diagrams')!;
  function updateDiagrams() {
    const html = renderMarkdown(input.value, 'diagrams');
    preview.hidden = !html;
    preview.innerHTML = html;
  }
  let sourceChanged = false;
  input.addEventListener('input', () => {
    sourceChanged = true;
    updateDiagrams();
  });
  modes.forEach(button => button.onclick = () => {
    const live = button.dataset.mode === 'live';
    if (live && sourceChanged) {
      editor.commands.setContent(editorContent(), { emitUpdate: false });
      sourceChanged = false;
    }
    rowTools.hidden = !live || !editor.isActive('table');
    host.hidden = !live;
    source.hidden = live;
    if (!live) updateDiagrams();
    modes.forEach(mode => mode.setAttribute('aria-pressed', String(mode === button)));
  });
  const chordTable = '| ' + (ru ? 'Аккорд' : 'Chord') + ' | 6 | 5 | 4 | 3 | 2 | 1 |\n| --- | --- | --- | --- | --- | --- | --- |\n| A | x | 0 | 2 | 2 | 2 | 0 |';
  const strumTable = (ru ? '| Счёт | Раз | и | Два | и | Три | и | Четыре | и |' : '| Count | 1 | & | 2 | & | 3 | & | 4 | & |')
    + '\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n'
    + (ru ? '| Бой' : '| Strum') + ' | ↓ | — | ↓ | ↑ | ↓ | — | ↓ | ↑ |';
  function format(cmd: string) {
    if (source.hidden) {
      const chain = editor.chain().focus();
      switch (cmd) {
        case 'h2': return chain.toggleHeading({level: 2}).run();
        case 'h3': return chain.toggleHeading({level: 3}).run();
        case 'bold': return chain.toggleBold().run();
        case 'italic': return chain.toggleItalic().run();
        case 'list': return chain.toggleBulletList().run();
        case 'tab': return chain.toggleCodeBlock().run();
        case 'addRow': return chain.addRowAfter().run();
        case 'removeRow': return chain.deleteRow().run();
        case 'strum': return chain.insertContent(renderMarkdown(strumTable, 'editable')).run();
        case 'chord': return chain.insertContent(renderMarkdown(chordTable, 'editable')).run();
        case 'table': return chain.insertTable({rows: 3, cols: 3, withHeaderRow: true}).run();
        case 'link': {
          const href = prompt('Адрес ссылки', editor.getAttributes('link').href || 'https://')?.trim();
          if (href === undefined) return;
          chain.extendMarkRange('link');
          if (!href) return chain.unsetLink().run();
          if (editor.state.selection.empty && !editor.isActive('link'))
            return chain.insertContent({type:'text', text:href, marks:[{type:'link', attrs:{href}}]}).run();
          return chain.setLink({href}).run();
        }
      }
      return;
    }
    const start = input.selectionStart, end = input.selectionEnd;
    const selection = input.value.slice(start, end);
    const text = selection || (ru ? 'Текст' : 'Text');
    const wrap: Record<string, string> = { bold: '**', italic: '*', link: '[' };
    const pieces: Record<string,string> = {
      h2: '## ' + text, h3: '### ' + text,
      list: text.split('\n').map(line => '- ' + line).join('\n'),
      chord: chordTable, strum: strumTable,
      table: '| 1 | 2 | 3 |\n| --- | --- | --- |\n|   |   |   |',
      tab: '~~~\n' + (selection || 'e|-------|\nB|-------|\nG|-------|\nD|-------|\nA|-------|\nE|-------|') + '\n~~~',
    };
    const marker = wrap[cmd];
    const prefix = start && !input.value.slice(0,start).endsWith('\n') ? '\n\n' : '';
    const insert = marker ? marker + text + (cmd === 'link' ? '](https://)' : marker)
      : prefix + pieces[cmd] + '\n\n';
    input.focus();
    input.setRangeText(insert, start, end, 'end');
    if (cmd === 'link') input.setSelectionRange(start+text.length+3, start+text.length+11);
    else if (marker) input.setSelectionRange(start+marker.length, start+marker.length+text.length);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  panel.querySelectorAll<HTMLButtonElement>('[data-cmd]').forEach(btn => btn.onclick = () => format(btn.dataset.cmd!));
  input.onkeydown = e => {
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['b','i','k'].includes(key)) {
      e.preventDefault();
      format(key === 'b' ? 'bold' : key === 'i' ? 'italic' : 'link');
    }
  };
});
dialog.querySelector('button')!.onclick = () => dialog.close();
document.getElementById('preview')!.onclick = () => {
  const lang = form.querySelector<HTMLElement>('[data-version]:not([hidden])')!.dataset.version!;
  const data = new FormData(form);
  const article = dialog.querySelector('article')!;
  article.replaceChildren();
  function add(tag:string, text:string) {
    const element = document.createElement(tag);
    element.textContent = text;
    article.append(element);
  }
  add('small',data.get(lang+'_category')+' · '+data.get(lang+'_minutes')+(lang==='ru'?' мин':' min'));
  add('h1',String(data.get(lang+'_title')));
  add('p',String(data.get(lang+'_description')));
  const body = document.createElement('div');
  body.className = 'md-body';
  body.innerHTML = renderMarkdown(String(data.get(lang+'_markdown')));
  article.append(body);
  dialog.showModal();
  dialog.scrollTop = 0;
};
