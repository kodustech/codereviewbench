'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

// The navbar ships on every page, so it avoids `cn` (tailwind-merge, ~20 KB)
// and lucide: plain class joins and two inline SVG paths are enough here.
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const NAV_LINKS = [
  { href: '/', label: 'Home', prefetch: true },
  { href: '/leaderboard', label: 'Leaderboard', prefetch: true },
  // O active state usa startsWith, entao /compare/<a>-vs-<b> e /blog/<slug>
  // ja acendem o item pai sem precisar de entrada propria.
  // /compare carries per-PR gold text (about 140 KB of RSC payload), too much
  // to prefetch from every page.
  { href: '/compare', label: 'Compare', prefetch: false },
  { href: '/methodology', label: 'Methodology', prefetch: true },
  { href: '/blog', label: 'Blog', prefetch: true },
];

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true">
      {open ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
    </svg>
  );
}

const REPO_URL = 'https://github.com/kodustech/codereviewbench';
const CONTRIBUTE_URL = 'https://github.com/kodustech/kodus-ai/blob/main/evals/scorer/README.md';

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== '/' && pathname.startsWith(href));
}

/** Barra fixa de 64px sobre o canvas escuro: links pequenos em ardosia, uma
 *  pill clara como unica acao (padrao Linear). */
export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav
      aria-label="Primary"
      className="sticky top-0 z-30 w-full border-b border-[var(--border)] bg-[var(--background)]/85 backdrop-blur-md"
    >
      <div className="max-w-[var(--page-max-width)] mx-auto h-16 px-6 sm:px-12 flex items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark" style={{ ['--brand-h' as string]: '20px' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/kodus-logo.webp" alt="Kodus" />
            </span>
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--foreground)]">CodeReviewBench</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                prefetch={link.prefetch ? undefined : false}
                aria-current={isActive(pathname, link.href) ? 'page' : undefined}
                className={cx(
                  'px-3 py-1.5 text-[13px] rounded-md transition-colors',
                  isActive(pathname, link.href)
                    ? 'text-[color:var(--foreground)]'
                    : 'text-[color:var(--muted)] hover:text-[color:var(--foreground)]',
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="hidden md:flex items-center gap-4">
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-[13px] text-[color:var(--muted)] hover:text-[color:var(--foreground)] transition-colors">
            GitHub
          </a>
          <a href={CONTRIBUTE_URL} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm">
            Contribute
          </a>
        </div>

        <button
          className="md:hidden text-[color:var(--muted)] p-2 -mr-2"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          <MenuIcon open={mobileOpen} />
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border)] px-6 pb-6 pt-3 flex flex-col gap-1 bg-[var(--background)]">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              prefetch={link.prefetch ? undefined : false}
              onClick={() => setMobileOpen(false)}
              className={cx(
                'text-base py-2 px-3 rounded-md transition-colors',
                isActive(pathname, link.href)
                  ? 'text-[color:var(--foreground)] font-medium bg-[var(--surface-2)]'
                  : 'text-[color:var(--muted)] hover:text-[color:var(--foreground)]',
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="flex gap-2 pt-3">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm">GitHub</a>
            <a href={CONTRIBUTE_URL} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm">
                Contribute
            </a>
          </div>
        </div>
      )}
    </nav>
  );
}
