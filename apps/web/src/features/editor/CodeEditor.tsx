import { markdown } from '@codemirror/lang-markdown';
import { EditorState } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  MatchDecorator,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';

/** Highlights Handlebars tags (`{{name}}`, `{{#if x}}`, `{{field "id"}}`) on top of Markdown. */
const handlebarsTags = new MatchDecorator({
  regexp: /\{\{[^{}]*\}\}/g,
  decoration: Decoration.mark({ class: 'cm-handlebars' }),
});

const handlebarsHighlight = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = handlebarsTags.createDeco(view);
    }
    update(update: ViewUpdate) {
      this.decorations = handlebarsTags.updateDeco(update, this.decorations);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

const theme = EditorView.theme({
  '&': { fontSize: '14px', minHeight: '16rem', backgroundColor: 'transparent' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
  '.cm-content': { minHeight: '16rem' },
  '.cm-handlebars': {
    color: 'var(--color-primary, #1f2937)',
    backgroundColor: 'color-mix(in oklab, var(--color-primary, #1f2937) 10%, transparent)',
    borderRadius: '3px',
  },
});

/**
 * Template body editor (Markdown + Handlebars). Uncontrolled after mount: the
 * initial `value` seeds the document, edits are reported through `onChange`.
 */
export function CodeEditor({
  value,
  onChange,
  labelledBy,
}: {
  value: string;
  onChange(value: string): void;
  labelledBy: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          markdown(),
          EditorView.lineWrapping,
          handlebarsHighlight,
          theme,
          EditorView.contentAttributes.of({ 'aria-labelledby': labelledBy }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    return () => view.destroy();
    // Seeded once per mount (the editor page is keyed by template id).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={host}
      className="overflow-hidden rounded-md border border-input focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50"
    />
  );
}
