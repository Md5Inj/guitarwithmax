export type ArticleHeading = { id: string; title: string; level: 2 | 3 };

export function articleHeadingId(title: string, used: Set<string>) {
  const base = title.toLowerCase().normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'section';
  let id = base;
  for (let suffix = 2; used.has(id); suffix++) id = base + '-' + suffix;
  used.add(id);
  return id;
}
