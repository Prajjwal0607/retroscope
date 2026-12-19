interface SafeMarkdownProps {
  markdown: string;
}

/** Render basic markdown headings, lists, and paragraphs safely without raw HTML. */
export function SafeMarkdown({ markdown }: SafeMarkdownProps) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${keyPrefix}`} className="list-disc space-y-1 pl-5 text-sm text-slate-800">
        {listItems.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList(index);
      return;
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(trimmed.slice(2).trim());
      return;
    }
    flushList(index);
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4 key={index} className="text-sm font-semibold text-slate-900">
          {trimmed.slice(4)}
        </h4>,
      );
    } else if (trimmed.startsWith('## ')) {
      blocks.push(
        <h3 key={index} className="text-base font-semibold text-slate-900">
          {trimmed.slice(3)}
        </h3>,
      );
    } else if (trimmed.startsWith('# ')) {
      blocks.push(
        <h3 key={index} className="text-lg font-bold text-slate-900">
          {trimmed.slice(2)}
        </h3>,
      );
    } else {
      blocks.push(
        <p key={index} className="text-sm leading-relaxed text-slate-800">
          {trimmed}
        </p>,
      );
    }
  });
  flushList(lines.length);

  return <div className="space-y-3">{blocks}</div>;
}
