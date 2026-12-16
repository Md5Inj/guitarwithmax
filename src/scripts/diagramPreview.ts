import { Node } from '@tiptap/core';
import { renderMarkdown } from '../content/markdown';

// Keep a diagram selectable and deletable as one block, with no hidden cells.
export const diagramPreview = Node.create({
  name: 'diagramPreview',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      source: {
        default: '',
        parseHTML: element => element.getAttribute('data-diagram-source'),
      },
    };
  },
  parseHTML: () => [{ tag: 'div[data-diagram-source]' }],
  renderHTML({ node }) {
    return ['div', { 'data-diagram-source': node.attrs.source }];
  },
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement('div');
      dom.innerHTML = renderMarkdown(node.attrs.source, 'diagrams');
      dom.onmousedown = event => {
        const pos = getPos();
        if (event.button !== 0 || pos === undefined) return;
        event.preventDefault();
        editor.chain().focus().setNodeSelection(pos).run();
      };
      return { dom };
    };
  },
  renderMarkdown: node => node.attrs?.source ?? '',
});
