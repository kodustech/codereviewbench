import type { ReactNode } from 'react';

/** Same type scale as the blog body (mdx-components.tsx), for hand-written
 *  content pages such as /methodology and /about. */
export function H2({ id, children }: { id?: string; children: ReactNode }) {
    return (
        <h2 id={id} className="text-2xl font-display mt-14 mb-4 text-[color:var(--foreground)] scroll-mt-24">
            {children}
        </h2>
    );
}

export function P({ children }: { children: ReactNode }) {
    return <p className="text-[16px] leading-relaxed text-[color:var(--muted)] mb-5">{children}</p>;
}

export function UL({ children }: { children: ReactNode }) {
    return <ul className="text-[16px] leading-relaxed text-[color:var(--muted)] list-disc pl-5 mb-5 space-y-2">{children}</ul>;
}

export function A({ href, children }: { href: string; children: ReactNode }) {
    const external = href.startsWith('http');
    return (
        <a
            href={href}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="text-[color:var(--accent)] hover:underline underline-offset-4"
        >
            {children}
        </a>
    );
}

export function Strong({ children }: { children: ReactNode }) {
    return <strong className="font-semibold text-[color:var(--foreground)]">{children}</strong>;
}

export function Code({ children }: { children: ReactNode }) {
    return <code className="font-mono text-[14px] text-[color:var(--foreground)]">{children}</code>;
}

export function Pre({ children }: { children: ReactNode }) {
    return (
        <pre className="font-mono text-[13px] leading-relaxed text-[color:var(--foreground-2)] bg-[var(--surface)] border border-[var(--border)] rounded-md p-4 mb-5 overflow-x-auto">
            {children}
        </pre>
    );
}
