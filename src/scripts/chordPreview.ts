import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { diagrams } from '../content/fingerings';

// Widgets stay outside the editable document and its Markdown serialization.
export const chordPreview = Extension.create({
  name: 'chordPreview',
  addProseMirrorPlugins() {
    return [new Plugin({
      props: {
        decorations({doc}) {
          const widgets:Decoration[] = [];
          doc.descendants((node,pos) => {
            if (node.type.name !== 'table') return;
            const rows = node.content.content.map(row =>
              row.content.content.map(cell => cell.textContent.trim()));
            const html = diagrams(rows);
            if (html) widgets.push(Decoration.widget(pos+node.nodeSize, () => {
              const preview = document.createElement('div');
              preview.innerHTML = html;
              return preview;
            }, {key:html, side:-1}));
            return false;
          });
          return DecorationSet.create(doc,widgets);
        },
      },
    })];
  },
});
