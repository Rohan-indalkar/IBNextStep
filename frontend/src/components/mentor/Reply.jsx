import { useState } from 'react';
import Markdown from 'react-markdown';
import math from 'remark-math';
import katex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import gfm from 'remark-gfm';
import hljs from 'highlight.js/lib/core';
import java from 'highlight.js/lib/languages/java';
import python from 'highlight.js/lib/languages/python';
import js from 'highlight.js/lib/languages/javascript';
import sql from 'highlight.js/lib/languages/sql';
import { Copy, Check } from 'lucide-react';
import 'highlight.js/styles/github-dark.css';

for (const [name, fn] of Object.entries({ java, python, javascript: js, sql }))
  hljs.registerLanguage(name, fn);

export function CopyButton({ text, label }) {
  const [status, set] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set('Copied');
    } catch {
      set('Select text to copy');
    }
    setTimeout(() => set(''), 1800);
  }
  return (
    <button onClick={copy}>
      {status === 'Copied' ? <Check /> : <Copy />}
      {status || label}
    </button>
  );
}

function Code({ children }) {
  const code = String(children.props.children).replace(/\n$/, '');
  const lang = children.props.className?.replace('language-', '') || '';
  // Only highlight.js output from escaped source goes into this HTML sink.
  const html = hljs.getLanguage(lang) && hljs.highlight(code, { language: lang }).value;
  return (
    <div className="mentor-code">
      <div>
        {lang || 'Code'}
        <CopyButton text={code} label="Copy code" />
      </div>
      <pre>{html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}</pre>
    </div>
  );
}
const components = {
  pre: Code,
  img: () => null,
  a: ({ href, children }) =>
    /^https?:\/\//i.test(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      children
    ),
};
export default function Reply({ text }) {
  return (
    <div className="mentor-reply">
      <Markdown
        skipHtml
        remarkPlugins={[gfm, math]}
        rehypePlugins={[[katex, { trust: false, strict: false, maxExpand: 400, maxSize: 12 }]]}
        components={components}
      >
        {text}
      </Markdown>
    </div>
  );
}
