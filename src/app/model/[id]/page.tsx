import samplesData from '@/lib/data/samples.json';
import { displayNameOf, modelSlug, providerOf } from '@/lib/constants';
import { lb, entryFor, entriesOf, publishedModelIds, MODES } from '@/lib/entries';
import type { CaseSample, ReviewMode } from '@/lib/types';
import { notFound } from 'next/navigation';
import { modelCopy } from '@/lib/summaries';
import { SITE_URL } from '@/lib/site';
import { breadcrumbs, DATASET_ID, jsonLd, OG_IMAGE, PUBLISHER_REF, resolvedTitle, WEBSITE_ID } from '@/lib/seo';
import ModelDetailClient, { type ModelCaseRow } from './ModelDetailClient';

const allCases = samplesData as unknown as CaseSample[];

export function generateStaticParams() {
  return publishedModelIds().map((id) => ({ id: modelSlug(id) }));
}

function resolve(slug: string): string | undefined {
  return publishedModelIds().find((id) => modelSlug(id) === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const modelId = resolve(id);
  if (!modelId) return { title: displayNameOf(id) };
  const copy = modelCopy(modelId);
  const url = `/model/${modelSlug(modelId)}`;
  const title = resolvedTitle(copy.title);
  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical: url },
    openGraph: { title, description: copy.description, url: `${SITE_URL}${url}`, type: 'website', images: [OG_IMAGE] },
    twitter: { title, description: copy.description },
  };
}

export default async function ModelDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const modelId = resolve(id);
  if (!modelId) notFound();

  const entries = Object.fromEntries(
    MODES.map((m) => [m, entryFor(modelId, m) ?? null]),
  ) as Record<ReviewMode, ReturnType<typeof entryFor> | null>;

  // One row per PR with both modes zipped by gold issueId. Comment text stays
  // on the trace pages; this page only carries counts and gold text.
  const byCase = new Map<string, ModelCaseRow>();
  for (const c of allCases) {
    if (c.modelId !== modelId) continue;
    const row =
      byCase.get(c.caseId) ??
      ({ caseId: c.caseId, repo: c.repo, language: c.language, sizeBucket: c.sizeBucket, runs: {}, goldens: [] } as ModelCaseRow);
    row.runs[c.mode] = {
      matched: c.matched,
      goldens: c.goldens,
      comments: c.comments,
      tp: c.tpFindings,
      fp: c.fpFindings,
      costUsd: c.costUsd,
    };
    for (const g of c.goldensDetail) {
      let gr = row.goldens.find((x) => x.issueId === g.issueId);
      if (!gr) {
        gr = { issueId: g.issueId, text: g.text, severity: g.severity, found: {} };
        row.goldens.push(gr);
      }
      gr.found[c.mode] = g.matched;
    }
    byCase.set(c.caseId, row);
  }
  const cases = [...byCase.values()].sort((a, b) => a.caseId.localeCompare(b.caseId));
  for (const r of cases) r.goldens.sort((a, b) => a.issueId.localeCompare(b.issueId));

  const modeTotals = Object.fromEntries(MODES.map((m) => [m, entriesOf(m).length])) as Record<ReviewMode, number>;
  const others = Object.fromEntries(
    MODES.map((m) => [m, entriesOf(m).filter((e) => e.modelId !== modelId).map((e) => e.modelId)]),
  ) as Record<ReviewMode, string[]>;

  const copy = modelCopy(modelId);
  const path = `/model/${modelSlug(modelId)}`;
  const runAts = MODES.map((m) => entries[m]?.runAt).filter(Boolean) as string[];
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
        about: {
          '@type': 'Thing',
          name: displayNameOf(modelId),
          description: `AI model from ${providerOf(modelId)}, measured as a code reviewer.`,
        },
        ...(runAts.length ? { dateModified: runAts.sort().at(-1) } : {}),
      },
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Leaderboard', path: '/leaderboard' },
        { name: displayNameOf(modelId), path },
      ]),
    ],
  };

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
    <ModelDetailClient
      heading={copy.h1}
      summary={copy.summary}
      modelId={modelId}
      entries={entries}
      averages={lb.averages}
      modeTotals={modeTotals}
      others={others}
      cases={cases}
    />
    </>
  );
}
