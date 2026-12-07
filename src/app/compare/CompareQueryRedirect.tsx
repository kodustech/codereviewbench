'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { pairSlug } from '@/lib/pair-slug';

export interface CompareTargets {
  /** Per mode: model ids in ranking order, mapped to their slug. */
  balanced: { id: string; slug: string }[];
  heavy: { id: string; slug: string }[];
}

/**
 * /compare is exported as a static page, so the server no longer reads
 * ?a=&b=&mode=. Old links with those params land here and get sent to the
 * canonical pair page, which is prerendered. Same fallback rules the server
 * page used: unknown ids fall back to the top of the ranking.
 */
export default function CompareQueryRedirect({ targets }: { targets: CompareTargets }) {
  const router = useRouter();
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const a = q.get('a');
    const b = q.get('b');
    const mode = q.get('mode') === 'heavy' ? 'heavy' : 'balanced';
    if (!a && !b && mode === 'balanced') return;
    const ranked = targets[mode];
    if (ranked.length < 2) return;
    const entryA = ranked.find((e) => e.id === a) || ranked[0];
    const entryB =
      ranked.find((e) => e.id === b && e.id !== entryA.id) || ranked.find((e) => e.id !== entryA.id)!;
    const slug = pairSlug(entryA.slug, entryB.slug);
    router.replace(mode === 'heavy' ? `/compare/heavy/${slug}` : `/compare/${slug}`);
  }, [router, targets]);
  return null;
}
