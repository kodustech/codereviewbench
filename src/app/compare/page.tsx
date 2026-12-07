import type { ReviewMode } from '@/lib/types';
import { buildPerCase, pairHref, pairSlug } from '@/lib/compare';
import { entriesOf, entryFor } from '@/lib/entries';
import { modelSlug } from '@/lib/constants';
import CompareClient from './CompareClient';
import CompareQueryRedirect, { type CompareTargets } from './CompareQueryRedirect';

export const metadata = {
  title: 'Compare AI Code Review Models',
  description:
    'Compare two AI code review models side by side on the same real pull requests, in the same review mode: which bugs one found that the other missed, with F2, recall, precision and cost.',
  alternates: { canonical: '/compare' },
};

// Static page (output: export): renders the default balanced pair. Links with
// ?a=&b=&mode= are sent to the canonical pair page by CompareQueryRedirect.
export default function ComparePage() {
  const mode: ReviewMode = 'balanced';
  const ranked = entriesOf(mode);
  const targets: CompareTargets = {
    balanced: entriesOf('balanced').map((e) => ({ id: e.modelId, slug: modelSlug(e.modelId) })),
    heavy: entriesOf('heavy').map((e) => ({ id: e.modelId, slug: modelSlug(e.modelId) })),
  };
  if (ranked.length < 2) {
    return (
      <div className="max-w-[1200px] mx-auto w-full px-6 sm:px-12 py-12">
        <h1 className="text-3xl font-display mb-3">Compare two models</h1>
        <p className="text-[color:var(--muted)]">Fewer than two models have results in this mode yet.</p>
      </div>
    );
  }
  const entryA = ranked[0];
  const entryB = ranked[1];
  const other: ReviewMode = 'heavy';
  const otherModeHref =
    entryFor(entryA.modelId, other) && entryFor(entryB.modelId, other)
      ? pairHref(other, pairSlug(modelSlug(entryA.modelId), modelSlug(entryB.modelId)))
      : `/compare?mode=${other}`;

  return (
    <>
    <CompareQueryRedirect targets={targets} />
    <CompareClient
      mode={mode}
      otherModeHref={otherModeHref}
      entries={ranked}
      entryA={entryA}
      entryB={entryB}
      perCase={buildPerCase(entryA, entryB)}
    />
    </>
  );
}
