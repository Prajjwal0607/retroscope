import type { ReactNode } from 'react';

interface SafeMarkdownProps {
  markdown: string;
  /** Editorial styling (larger serif body, lead paragraph) for the story reader. */
  variant?: 'default' | 'editorial';
}

const INLINE_RE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[(?:E\d+(?:\s*,\s*E\d+)*)\])/g;

/** Turn a heading into a stable anchor id. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Render inline bold, italic, code and [E12] citations as React elements (never raw HTML). */
function renderInline(text: string): ReactNode[] {
  const parts = text.split(INLINE_RE).filter((p) => p !== '');
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^\[E\d+/.test(part)) {
      return (
        <span
          key={i}
          className="mx-0.5 inline-flex items-center rounded-md border border-brand-200 bg-brand-50 px-1.5 align-middle font-sans text-[11px] font-medium text-brand-800"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.85em] text-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

/** Extract ## and ### headings for a table of contents. */
export function extractHeadings(markdown: string): Array<{ level: 2 | 3; text: string; id: string }> {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^#{2,3}\s/.test(line))
    .map((line) => {
      const level = line.startsWith('### ') ? 3 : 2;
      const text = line.replace(/^#{2,3}\s+/, '').replace(/\*\*/g, '');
      return { level, text, id: slugify(text) };
    });
}

/** Render markdown headings, lists, quotes, rules and paragraphs safely without raw HTML. */
export function SafeMarkdown({ markdown, variant = 'default' }: SafeMarkdownProps) {
  const editorial = variant === 'editorial';
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let firstParagraph = true;

  const body = editorial ? 'font-serif text-[1.05rem] leading-8 text-slate-800' : 'text-sm leading-relaxed text-slate-800';

  const flushList = (key: number) => {
    if (!list) return;
    const items = list.items.map((item, idx) => <li key={idx} className="pl-1">{renderInline(item)}</li>);
    blocks.push(
      list.ordered ? (
        <ol key={`list-${key}`} className={`list-decimal space-y-1.5 pl-6 marker:text-slate-400 ${body}`}>
          {items}
        </ol>
      ) : (
        <ul key={`list-${key}`} className={`list-disc space-y-1.5 pl-6 marker:text-brand-500 ${body}`}>
          {items}
        </ul>
      ),
    );
    list = null;
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList(index);
      return;
    }
    const bullet = /^[-*]\s+(.*)$/.exec(trimmed);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flushList(index);
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
      return;
    }
    flushList(index);

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={index} className="my-2 border-slate-200" />);
    } else if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={index}
          className={`border-l-4 border-brand-300 pl-4 italic text-slate-700 ${editorial ? 'font-serif text-lg leading-8' : 'text-sm'}`}
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      );
    } else if (trimmed.startsWith('### ')) {
      const text = trimmed.slice(4);
      blocks.push(
        <h4 key={index} id={slugify(text.replace(/\*\*/g, ''))} className="scroll-mt-24 pt-1 text-sm font-semibold uppercase tracking-wide text-slate-900">
          {renderInline(text)}
        </h4>,
      );
    } else if (trimmed.startsWith('## ')) {
      const text = trimmed.slice(3);
      blocks.push(
        <h3
          key={index}
          id={slugify(text.replace(/\*\*/g, ''))}
          className={`scroll-mt-24 font-semibold tracking-tight text-slate-900 ${editorial ? 'pt-3 text-xl' : 'text-base'}`}
        >
          {renderInline(text)}
        </h3>,
      );
    } else if (trimmed.startsWith('# ')) {
      blocks.push(
        <h3 key={index} className="text-lg font-bold text-slate-900">
          {renderInline(trimmed.slice(2))}
        </h3>,
      );
    } else {
      const lead = editorial && firstParagraph;
      firstParagraph = false;
      blocks.push(
        <p key={index} className={lead ? 'font-serif text-xl leading-9 text-slate-900' : body}>
          {renderInline(trimmed)}
        </p>,
      );
    }
  });
  flushList(lines.length);

  return <div className={editorial ? 'space-y-5' : 'space-y-3'}>{blocks}</div>;
}
