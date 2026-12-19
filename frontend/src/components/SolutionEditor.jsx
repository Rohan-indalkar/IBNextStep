import { useEffect, useRef, useState } from 'react';
import { useAppearance } from '../hooks/useAppearance';

export default function SolutionEditor({ draft, patch }) {
  const [prefs] = useAppearance();
  const [ready, setReady] = useState(false);
  const [failed, fail] = useState(false);
  const host = useRef(null),
    latest = useRef(null),
    instance = useRef(null);
  latest.current = { draft, patch };
  useEffect(() => {
    let disposed = false;
    import('./monaco')
      .then(({ default: monaco }) => {
        if (disposed) return;
        const initial = latest.current.draft;
        const editor = monaco.editor.create(host.current, {
          value: initial.code,
          language: initial.language.toLowerCase(),
          ariaLabel: 'Solution',
          theme: document.documentElement.dataset.theme === 'dark' ? 'vs-dark' : 'vs',
          fontSize: 15,
          automaticLayout: true,
          minimap: { enabled: false },
          contextmenu: false,
          dragAndDrop: false,
          dropIntoEditor: { enabled: false },
          scrollBeyondLastLine: false,
          tabSize: 4,
          wordWrap: 'on',
          padding: { top: 12 },
          fixedOverflowWidgets: true,
          lineNumbersMinChars: 3,
          scrollbar: { alwaysConsumeMouseWheel: false },
        });
        instance.current = { monaco, editor };
        editor.onDidChangeModelContent(() => latest.current.patch({ code: editor.getValue() }));
        setReady(true);
      })
      .catch(() => {
        if (!disposed) fail(true);
      });
    return () => {
      disposed = true;
      const editor = instance.current?.editor;
      const model = editor?.getModel();
      editor?.dispose();
      model?.dispose();
      instance.current = null;
    };
  }, []);
  useEffect(() => {
    const item = instance.current;
    if (item)
      item.monaco.editor.setTheme(
        document.documentElement.dataset.theme === 'dark' ? 'vs-dark' : 'vs',
      );
  }, [prefs, ready]);
  useEffect(() => {
    const item = instance.current;
    if (item)
      item.monaco.editor.setModelLanguage(item.editor.getModel(), draft.language.toLowerCase());
  }, [draft.language, ready]);
  return (
    <div>
      {!ready && (
        <>
          <small>{failed ? 'Using the plain text editor' : 'Loading editor...'}</small>
          <textarea
            className="code"
            aria-label="Solution"
            rows={10}
            spellCheck={false}
            value={draft.code}
            onChange={(e) => patch({ code: e.target.value })}
          />
        </>
      )}
      <div className="editorSurface" style={{ height: ready ? 390 : 0 }} ref={host} />
    </div>
  );
}
