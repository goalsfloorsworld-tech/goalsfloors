import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ExternalLink } from 'lucide-react';

const LINK = 'inline-flex items-center gap-0.5 text-amber-400 hover:text-amber-300 font-semibold underline underline-offset-4 decoration-amber-500/50 hover:decoration-amber-400 transition-colors';

// A link to this website opens here. Any other website opens in a new tab and has its own icon.
function ChatLink({ url, children }: { url: string; children: ReactNode }) {
  const path = url.trim().replace(/^https?:\/\/(www\.)?goalsfloors\.com(?=\/|$)/, '') || '/';
  if (path.startsWith('/')) {
    return (
      <Link href={path} className={LINK}>
        {children}
        <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden />
      </Link>
    );
  }
  if (/^(tel|mailto):/.test(path)) return <a href={path} className={LINK}>{children}</a>;
  if (!/^https?:/.test(path)) return <>{children}</>;
  return (
    <a href={path} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden />
      <span className="sr-only">(opens another website in a new tab)</span>
    </a>
  );
}

const inline = (line: string) =>
  line.split(/(\*\*.*?\*\*|\[[^\]]*\]\s*\([^)]*\))/g).map((chunk, i) => {
    if (chunk.startsWith('**') && chunk.endsWith('**') && chunk.length > 4) {
      return <strong key={i} className="text-white font-bold">{chunk.slice(2, -2)}</strong>;
    }
    const link = chunk.match(/^\[([^\]]*)\]\s*\(([^)]*)\)$/);
    return link ? <ChatLink key={i} url={link[2]}>{link[1]}</ChatLink> : <span key={i}>{chunk}</span>;
  });

/** The small markdown the chat uses: bold, links and list lines. */
export default function MessageText({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => {
        const item = line.match(/^\s*(?:[*•-]|(\d+)[.)])\s+(.*)$/);
        if (!item) return <div key={i} className={line.trim() ? 'mb-1 last:mb-0' : 'h-2'}>{inline(line)}</div>;
        return (
          <div key={i} className="mb-1 last:mb-0 flex gap-2">
            <span className="text-amber-500 shrink-0 tabular-nums">{item[1] ? `${item[1]}.` : '•'}</span>
            <div className="min-w-0">{inline(item[2])}</div>
          </div>
        );
      })}
    </>
  );
}
