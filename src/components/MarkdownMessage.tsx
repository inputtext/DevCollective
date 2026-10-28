import React, { useEffect, useId, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import mermaid from 'mermaid';

type MermaidDiagramProps = { source: string };

const MermaidDiagram: React.FC<MermaidDiagramProps> = ({ source }) => {
  const generatedId = useId().replace(/:/g, '');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'dark', fontFamily: 'Inter, ui-sans-serif, system-ui', flowchart: { htmlLabels: false } });
        const result = await mermaid.render(`dc-mermaid-${generatedId}`, source.trim());
        if (!cancelled) { setSvg(result.svg); setError(false); }
      } catch {
        if (!cancelled) { setSvg(''); setError(true); }
      }
    };
    if (source.trim()) void render();
    return () => { cancelled = true; };
  }, [generatedId, source]);

  if (error) return <pre className="dc-ai-markdown-code"><code>{source}</code><span className="dc-ai-diagram-fallback">Diagram could not be rendered. The source is shown instead.</span></pre>;
  if (!svg) return <div className="dc-ai-diagram-loading" role="status">Rendering diagram…</div>;
  return <div className="dc-ai-mermaid" role="img" aria-label="Generated diagram" dangerouslySetInnerHTML={{ __html: svg }} />;
};

const markdownComponents: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h3>{children}</h3>,
  h3: ({ children }) => <h4>{children}</h4>,
  p: ({ children }) => <p>{children}</p>,
  a: ({ href, children }) => {
    const safeHref = href && /^(https?:|mailto:)/i.test(href) ? href : undefined;
    return <a href={safeHref} target={safeHref?.startsWith('http') ? '_blank' : undefined} rel={safeHref?.startsWith('http') ? 'noopener noreferrer' : undefined}>{children}</a>;
  },
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    const match = /language-([\w-]+)/.exec(className || '');
    const source = String(children).replace(/\n$/, '');
    if (match?.[1] === 'mermaid') return <MermaidDiagram source={source} />;
    if (match) return <pre className="dc-ai-markdown-code"><code className={className}>{source}</code></pre>;
    return <code className="dc-ai-markdown-inline-code">{children}</code>;
  },
  table: ({ children }) => <div className="dc-ai-markdown-table-wrap"><table>{children}</table></div>,
};

export const MarkdownMessage: React.FC<{ content: string }> = ({ content }) => (
  <div className="dc-ai-markdown">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{content}</ReactMarkdown>
  </div>
);
