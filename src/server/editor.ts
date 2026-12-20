import { db, covers, type Content, type Row } from '../content/blog';

export type EditorRow = Row & { draft: string | null };
export type WorkingCopy = { content: Content; cover: string };

export function readCopy(form: FormData): WorkingCopy {
  const field = (name: string) => String(form.get(name) ?? '').trim();
  function translation(lang: 'ru' | 'en') {
    return {
      title: field(lang + '_title'), category: field(lang + '_category'),
      description: field(lang + '_description'),
      markdown: field(lang + '_markdown').replaceAll('\r', ''),
      reading: field(lang + '_minutes') + (lang === 'ru' ? ' мин' : ' min'),
    };
  }
  return {
    cover: field('cover'),
    content: { ru: translation('ru'), en: translation('en') },
  };
}

export async function save(form: FormData, row: EditorRow | null, copy: WorkingCopy) {
  if (!form.has('ru_markdown') || !form.has('en_markdown')) return 'Редактор обновился. Скопируйте правки и перезагрузите страницу.';
  const { content, cover } = copy;
  const action = form.get('action');
  const revision = Number(form.get('revision'));
  const published = action === 'publish' ? 1 : 0;
  if (!covers.has(cover)) return 'Выберите обложку.';
  const en = String(form.get('en_slug') ?? '').trim();
  const ru = String(form.get('ru_slug') ?? '').trim();
  if (row && (en !== row.en_slug || ru !== row.ru_slug)) return 'Адреса уже сохранены и защищены от изменений.';
  if (!content.ru.title && !content.en.title) return 'Для черновика нужен хотя бы один заголовок.';
  for (const lang of ['ru', 'en'] as const) {
    const slug = lang === 'ru' ? ru : en;
    const label = lang.toUpperCase() + ' · ';
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return label + 'Для адреса используйте латинские буквы в нижнем регистре, цифры и дефисы.';
    const post = content[lang];
    if (!/^[1-9]\d?$/.test(String(form.get(lang + '_minutes')))) return label + 'Укажите время чтения от 1 до 99 минут.';
    if (!published) continue;
    if (!post.title || !post.description || !post.category) return label + 'Заполните заголовок, описание и категорию.';
    if (!post.markdown) return label + 'Введите текст статьи.';
  }
  try {
    const now = new Date().toISOString();
    let statement;
    if (row?.published && action === 'draft') {
      statement = db.prepare('UPDATE posts SET draft=?, last_edited_at=?, revision=revision+1 WHERE id=? AND revision=?')
        .bind(JSON.stringify(copy), now, row.id, revision);
    } else {
      const values = [cover, JSON.stringify(content), published, published ? now : null, now, now];
      statement = row
        ? db.prepare('UPDATE posts SET cover=?,content=?,published=?,published_at=COALESCE(published_at,?),modified=?,last_edited_at=?,draft=NULL,revision=revision+1 WHERE id=? AND revision=?')
          .bind(...values, row.id, revision)
        : db.prepare('INSERT INTO posts(cover,content,published,published_at,modified,last_edited_at,en_slug,ru_slug) VALUES(?,?,?,?,?,?,?,?)')
          .bind(...values, en, ru);
    }
    const result = await statement.run();
    if (!result.meta.changes) return 'Версия устарела. Скопируйте свои правки и откройте статью в новой вкладке.';
    return row?.id ?? result.meta.last_row_id;
  } catch (e) {
    if (String(e).includes('UNIQUE constraint')) return 'Этот адрес уже занят другой статьёй.';
    throw e;
  }
}
