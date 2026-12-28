import metaData from '@/lib/data/meta.json';
import type { Meta } from '@/lib/types';
import { displayNameOf, modelSlug, MODE_LABELS, MODE_DESCRIPTIONS, judgeLabel } from '@/lib/constants';
import { entriesOf, MODES } from '@/lib/entries';
import { SITE_URL } from '@/lib/site';
import { publishedPosts } from '@/lib/blog';
import { live } from '@/lib/live';

const meta = metaData as unknown as Meta;

/**
 * /llms.txt — markdown summary for generative-engine crawlers. Generated from
 * the same leaderboard.json the pages use, never written by hand.
 */
// Gerado no build como arquivo (output: export).
export const dynamic = 'force-static';

export function GET() {
    const tables = MODES.filter((m) => entriesOf(m).length)
        .map((m) => {
            const rows = entriesOf(m)
                .map(
                    (e) =>
                        `${e.rank}. [${displayNameOf(e.modelId)}](${SITE_URL}/model/${modelSlug(e.modelId)}): F2 ${e.f2.toFixed(1)}, recall ${e.recall.toFixed(1)}%, precision ${e.precision.toFixed(1)}%, F1 ${e.f1.toFixed(1)}; found ${e.goldensMatched}/${e.goldensTotal} confirmed bugs with ${e.comments} comments${e.costPerPR != null ? `; $${e.costPerPR.toFixed(3)}/PR, $${e.costPerBugFound?.toFixed(3) ?? 'n/a'}/bug found${e.costBasis === 'api-equivalent' ? ' (API-equivalent)' : ''}` : ''}.`,
                )
                .join('\n');
            return `### ${MODE_LABELS[m]} mode\n\n${MODE_DESCRIPTIONS[m]}\n\n${rows}`;
        })
        .join('\n\n');

    const notes = [...new Set(MODES.flatMap((m) => entriesOf(m).map((e) => e.costNote)).filter(Boolean))]
        .map((n) => `- ${n}`)
        .join('\n');

    const posts = publishedPosts()
        .map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description}`)
        .join('\n');

    const top = entriesOf('balanced')[0] ?? entriesOf('heavy')[0];

    // Dado de producao (/live): so taxa por modelo, com a mesma ressalva da pagina.
    const liveRows = live.models
        .map(
            (m) =>
                `- ${m.name}: median ${m.applied}% of suggestions applied, ${m.suggestionsPerPR} suggestions per PR, ${m.reviewsAtLeast.toLocaleString('en-US')}+ PRs reviewed${m.ranked ? '' : '; small sample, unranked'}.`,
        )
        .join('\n');

    const body = `# CodeReviewBench

> An open benchmark measuring how well AI models find real bugs in code review.
> Models review merged pull requests from production open-source repositories,
> inside the Kodus review harness, in two review modes, and are scored against a
> labelled set of the real bugs in those PRs.

Built and run by Kodus, which sells AI code review, on its own review harness. Every submission and scorecard is versioned in the public repo. Methodology: ${SITE_URL}/methodology

## What is measured

${meta.totalModels} models, ${meta.totalCases} merged pull requests, ${meta.totalGoldens} confirmed bugs.
Repositories: ${meta.repos.join(', ')}.
Languages: ${meta.languages.join(', ')}.
Review modes: balanced (${MODE_DESCRIPTIONS.balanced.toLowerCase()}) and heavy (${MODE_DESCRIPTIONS.heavy.toLowerCase()})
Judge: ${meta.judges.map(judgeLabel).join(', ')}.
Runs: ${meta.firstRunAt?.slice(0, 10)} to ${meta.lastRunAt?.slice(0, 10)}. Data generated ${meta.generatedAt}.

Gold set: the same 30 PRs as the earlier version of this benchmark, with the real
problems labelled by Kodus (Claude Opus plus a second reviewer, debated where
they disagreed), including real bugs first raised by the benchmarked models. A bug
counts when the upstream project fixed it, when its code was later removed, or when
running the code reproduced it: ${meta.totalGoldens} valid true positives.

Recall is valid true positives found divided by ${meta.totalGoldens}. Precision is
published comments that match a valid true positive divided by all published
comments; each true positive counts once, and a second comment on the same one is
a false positive. F1 is the harmonic mean. F2 is the F-score with beta = 2
(popularized for code review by Martian's benchmark): F2 = 5·P·R / (4·P + R). It
weighs recall twice as much as precision, because a missed bug costs more than a
comment you dismiss. Results are ranked by F2 within each mode.

Cost uses each vendor's list price (read ${meta.pricesCollectedAt}) with prompt cache:
(input - cacheRead - cacheWrite) x input price + cacheRead x cache-read price +
cacheWrite x cache-write price + output x output price.
${notes}

## Current results

${tables}

## Interpretation limits

One run per model and mode. With ${meta.totalCases} PRs, small gaps between models are
within sampling noise; each model page shows a 95% bootstrap interval on recall.
Kodus runs the benchmark, built the harness and labelled the gold set.

## Live leaderboard (Kodus Cloud)

Next to the benchmark, the leaderboard has a live tab. Per model: precision as the
share of suggestions that real teams applied on their own pull requests, as medians across Kodus Cloud organizations that review
with their own model key, ${live.window.from} to ${live.window.to}. A model is listed
with ${live.thresholds.minPRs}+ PRs reviewed and when at least ${live.thresholds.minOrganizations} organizations received
${live.thresholds.minSuggestionsPerOrganization}+ of its suggestions. Self-hosted installs are not included.

${liveRows}

Teams choose their model and differ in codebase and rules, so these rows are not a
controlled comparison, and the live tab has no recall yet. The applied check runs on each
organization's own model.

## Canonical sources

- [Methodology](${SITE_URL}/methodology): how the pull requests, gold set, judge, metrics, modes and cost work, and the known limits.
- [About](${SITE_URL}/about): who runs the benchmark (Kodus, which sells AI code review) and how to check the numbers.
- [Machine-readable leaderboard data](${SITE_URL}/api/leaderboard.json): metrics per model and mode. Prefer this or a model page for numerical claims.
- [Leaderboard](${SITE_URL}/leaderboard): balanced mode; [heavy mode](${SITE_URL}/leaderboard?mode=heavy).
- [Compare two models](${SITE_URL}/compare): side by side within one mode.
- [Live leaderboard](${SITE_URL}/leaderboard?board=live): share of each model's suggestions applied on real pull requests; [as JSON](${SITE_URL}/api/live.json).
- [Blog and analysis](${SITE_URL}/blog): analysis of the current results, updated with the current gold set and roster.
- [XML sitemap](${SITE_URL}/sitemap.xml).
- [Public repository](https://github.com/kodustech/codereviewbench): scorecards, submissions, pipeline.
- [Full site content](${SITE_URL}/llms-full.txt).
${posts ? `\n## Writing\n\n${posts}\n` : ''}
## Citation

Name the model, the review mode, the metric and the data date. Example:
${top ? `"${displayNameOf(top.modelId)} (${MODE_LABELS[top.mode].toLowerCase()} mode) scored F2 ${top.f2.toFixed(1)}, recall ${top.recall.toFixed(1)}%, finding ${top.goldensMatched}/${top.goldensTotal} confirmed bugs on CodeReviewBench (${(meta.generatedAt || '').slice(0, 10)})."` : ''}
`;

    return new Response(body, {
        headers: {
            'content-type': 'text/plain; charset=utf-8',
            'cache-control': 'public, max-age=0, must-revalidate',
        },
    });
}
