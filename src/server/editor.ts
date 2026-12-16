import { db, covers, type Content, type Row, type Translation } from '../content/blog';
import { shapes } from '../content/chords';

export async function digest(key: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
}

export function asText(post?: Translation) {
  return post?.sections.map(s => '## ' + s.heading + '\n\n' + s.paragraphs.join('\n\n')).join('\n\n') ?? '';
}

function parse(raw: string) {
  const parts = raw.replaceAll('\r', '').split(/^##[ \t]+/m);
  if (parts.shift()?.trim()) return [];
  return parts.map(part => {
    const [heading, ...lines] = part.split('\n');
    return { heading: heading.trim(), paragraphs: lines.join('\n').trim().split(/\n[ \t]*\n+/).filter(Boolean) };
  });
}

export async function save(form: FormData, row?: Row | null) {
  const field = (key: string) => String(form.get(key) ?? '').trim();
  const published = field('action') === 'publish' ? 1 : 0;
  const cover = field('cover');
  if (!covers.has(cover)) return 'Выберите обложку.';
  const names = field('chords').split(/[\s,]+/).filter(Boolean);
  if (names.some(name => !Object.hasOwn(shapes, name))) return 'Проверьте названия аккордов.';
  const content: Content = { en: translation('en'), ru: translation('ru') };
  if (names.length) content.chords = [...new Set(names)] as Content['chords'];
  function translation(lang: 'ru' | 'en') {
    const get = (name: string) => field(lang + '_' + name);
    return {
      title: get('title'), description: get('description'), category: get('category'),
      reading: get('minutes') + (lang === 'ru' ? ' мин' : ' min'),
      sections: parse(get('body')),
    };
  }
  for (const lang of ['ru', 'en'] as const) {
    const slug = field(lang + '_slug');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return 'Для адреса используйте латинские буквы в нижнем регистре, цифры и дефисы.';
    const post = content[lang];
    if (!post.title || !/^[1-9]\d?$/.test(field(lang + '_minutes'))) return 'Укажите заголовок и время чтения от 1 до 99 минут.';
    if (published && (!post.description || !post.category || !post.sections.length)) return 'Для публикации заполните описание, категорию и текст на обоих языках.';
    if ((field(lang + '_body') && !post.sections.length) || post.sections.some(s => !s.heading || !s.paragraphs.length))
      return lang.toUpperCase() + ' — каждый раздел должен начинаться с ## и заголовка. Под ним добавьте текст.';
  }
  const en = field('en_slug'), ru = field('ru_slug');
  if (row && (en !== row.en_slug || ru !== row.ru_slug)) return 'Изменение сохранённых адресов отключено.';
  const values = [cover, JSON.stringify(content), published, new Date().toISOString()];
  try {
    const result = row
      ? await db.prepare('UPDATE posts SET cover=?,content=?,published=?,modified=?,revision=revision+1 WHERE id=? AND revision=?')
        .bind(...values, row.id, Number(field('revision'))).run()
      : await db.prepare('INSERT INTO posts(cover,content,published,modified,en_slug,ru_slug) VALUES(?,?,?,?,?,?)')
        .bind(...values, en, ru).run();
    if (!result.meta.changes) return 'Статью уже изменили. Скопируйте свой текст и откройте актуальную версию в новой вкладке.';
    return row?.id ?? result.meta.last_row_id;
  } catch (e) {
    if (String(e).includes('UNIQUE constraint')) return 'Такой адрес уже занят.';
    throw e;
  }
}
