import { chordHelp } from './fingerings';
import type { Content } from './blog';
import { shapes } from './chords';

// Old rows stay untouched in D1 until the editor saves a new version.
export function editorText(content: Content | undefined, lang: 'ru' | 'en') {
  const post = content?.[lang];
  if (!post) return '';
  if (post.markdown !== undefined) return post.markdown;
  const blocks: string[] = [];
  if (content?.chords?.length) {
    const ru = lang === 'ru';
    blocks.push(ru ? '## Как взять аккорды' : '## How to play the chords',
      chordHelp(ru),
      ['| ' + (ru ? 'Аккорд' : 'Chord') + ' | 6 | 5 | 4 | 3 | 2 | 1 |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        ...content.chords.map(name => '| ' + name + ' | ' + shapes[name].split('').join(' | ') + ' |'),
      ].join('\n'));
  }
  for (const section of post.sections ?? []) {
    blocks.push('## ' + section.heading);
    for (const paragraph of section.paragraphs) {
      blocks.push(paragraph.includes('\n') ? '~~~\n' + paragraph + '\n~~~' : paragraph);
    }
  }
  return blocks.join('\n\n');
}
