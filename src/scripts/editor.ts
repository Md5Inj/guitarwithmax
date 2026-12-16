import { shapes } from '../content/chords';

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
versions.forEach(panel => {
  const list = panel.querySelector<HTMLElement>('.sections')!;
  function renumber() {
    list.querySelectorAll('fieldset').forEach((section,i) => {
      section.querySelector('strong')!.textContent = 'Раздел ' + (i+1);
      const [up,down,remove] = section.querySelectorAll('button');
      up.disabled = !i;
      down.disabled = i === list.childElementCount-1;
      remove.disabled = list.childElementCount === 1;
    });
  }
  renumber();
  panel.querySelector<HTMLButtonElement>('.add')!.onclick = () => {
    const next = list.firstElementChild!.cloneNode(true) as HTMLElement;
    next.querySelector('input')!.value = '';
    next.querySelector('textarea')!.value = '';
    list.append(next);
    next.querySelector('input')!.focus();
    renumber();
    changed();
  };
  list.onclick = e => {
    const button = (e.target as Element).closest('button');
    if (!button) return;
    const section = button.closest('fieldset')!;
    switch (button.dataset.move) {
      case 'up': section.previousElementSibling?.before(section); break;
      case 'down': section.nextElementSibling?.after(section); break;
      case 'remove':
        if (!confirm('Удалить этот раздел?')) return;
        section.remove();
    }
    renumber();
    changed();
  };
});
dialog.querySelector('button')!.onclick = () => dialog.close();
document.getElementById('preview')!.onclick = () => {
  const panel = form.querySelector<HTMLElement>('[data-version]:not([hidden])')!;
  const lang = panel.dataset.version!;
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
  const chords = data.getAll('chords') as (keyof typeof shapes)[];
  if (chords.length) add('pre',chords.map(c=>c.padEnd(6)+shapes[c].split('').join(' ')).join('\n'));
  panel.querySelectorAll('fieldset').forEach(section => {
    add('h2',section.querySelector('input')!.value);
    section.querySelector('textarea')!.value.split(/\n[ \t]*\n+/).forEach(p => add(p.includes('\n')?'pre':'p',p));
  });
  dialog.showModal();
  dialog.scrollTop = 0;
};
