import { notFound, permanentRedirect } from 'next/navigation';
import type { ReviewMode } from '@/lib/types';
import { allPairs, parsePairSlug, buildPerCase, pairHref } from '@/lib/compare';
import { displayNameOf } from '@/lib/constants';
import { entriesOf, entryFor } from '@/lib/entries';
import { pairCopy } from '@/lib/summaries';
import { SITE_URL } from '@/lib/site';
import { breadcrumbs, DATASET_ID, jsonLd, OG_IMAGE, PUBLISHER_REF, resolvedTitle, WEBSITE_ID } from '@/lib/seo';
import CompareClient from './CompareClient';

/**
 * Shared body of /compare/<pair> (balanced) and /compare/heavy/<pair>.
 * Both render the same CompareClient; the route adds a stable URL, a heading
 * and summary written from the pair's data, and metadata per pair and mode.
 */
export function pairStaticParams(mode: ReviewMode) {
    return allPairs(mode).map((p) => ({ pair: p.slug }));
}

export function pairMetadata(mode: ReviewMode, pair: string) {
    const r = parsePairSlug(mode, pair);
    if (!r) return { title: 'Comparison not found' };
    const copy = pairCopy(mode, r.a, r.b);
    const url = pairHref(mode, r.canonicalSlug);
    const title = resolvedTitle(copy.title);
    return {
        title: copy.title,
        description: copy.description,
        alternates: { canonical: url },
        openGraph: { title, description: copy.description, url: `${SITE_URL}${url}`, type: 'website', images: [OG_IMAGE] },
        twitter: { title, description: copy.description },
    };
}

export function PairPage({ mode, pair }: { mode: ReviewMode; pair: string }) {
    const r = parsePairSlug(mode, pair);
    if (!r) notFound();
    if (!r.canonical) permanentRedirect(pairHref(mode, r.canonicalSlug));
    const other: ReviewMode = mode === 'heavy' ? 'balanced' : 'heavy';
    const otherModeHref =
        entryFor(r.a.modelId, other) && entryFor(r.b.modelId, other)
            ? pairHref(other, r.canonicalSlug)
            : `/compare?mode=${other}`;
    const copy = pairCopy(mode, r.a, r.b);
    const path = pairHref(mode, r.canonicalSlug);
    const runAts = [r.a.runAt, r.b.runAt].filter(Boolean) as string[];
    const ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebPage',
                '@id': `${SITE_URL}${path}`,
                url: `${SITE_URL}${path}`,
                name: copy.h1,
                description: copy.summary.join(' '),
                inLanguage: 'en',
                isPartOf: { '@id': WEBSITE_ID },
                publisher: PUBLISHER_REF,
                isBasedOn: { '@id': DATASET_ID },
                about: [
                    { '@type': 'Thing', name: displayNameOf(r.a.modelId) },
                    { '@type': 'Thing', name: displayNameOf(r.b.modelId) },
                ],
                ...(runAts.length ? { dateModified: runAts.sort().at(-1) } : {}),
            },
            breadcrumbs([
                { name: 'Home', path: '/' },
                { name: 'Compare', path: '/compare' },
                { name: `${displayNameOf(r.a.modelId)} vs ${displayNameOf(r.b.modelId)}`, path },
            ]),
        ],
    };
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
            <CompareClient
                mode={mode}
                otherModeHref={otherModeHref}
                entries={entriesOf(mode)}
                entryA={r.a}
                entryB={r.b}
                perCase={buildPerCase(r.a, r.b)}
                heading={copy.h1}
                summary={copy.summary}
            />
        </>
    );
}
