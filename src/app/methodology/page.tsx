import Link from 'next/link';
import metaData from '@/lib/data/meta.json';
import type { Meta } from '@/lib/types';
import { displayNameOf, judgeLabel, LANGUAGE_LABELS, MODE_DESCRIPTIONS, REPO_LABELS } from '@/lib/constants';
import { entriesOf, lb } from '@/lib/entries';
import { SITE_URL } from '@/lib/site';
import { breadcrumbs, DATASET_ID, fitDescription, fitTitle, jsonLd, OG_IMAGE, PUBLISHER_REF, WEBSITE_ID } from '@/lib/seo';
import { A, Code, H2, P, Pre, Strong, UL } from '@/components/shared/Prose';

const meta = metaData as unknown as Meta;

const REPO_URL = 'https://github.com/kodustech/codereviewbench';
const SCORER_URL = 'https://github.com/kodustech/kodus-ai/blob/main/evals/scorer/README.md';

const DESCRIPTION = fitDescription([
    `How CodeReviewBench works: ${meta.totalCases} merged PRs, ${meta.totalGoldens} confirmed bugs, one judge, recall, precision, F1 and F2, two review modes, cost and known limits.`,
]);

export const metadata = {
    title: fitTitle('Methodology: how the benchmark is run'),
    description: DESCRIPTION,
    alternates: { canonical: '/methodology' },
    openGraph: {
        title: 'Methodology: how CodeReviewBench is run',
        description: DESCRIPTION,
        url: `${SITE_URL}/methodology`,
        type: 'article',
        images: [OG_IMAGE],
    },
};

/**
 * Written from docs/methodology-v3.md, process-scorecards.js, pricing.json and
 * the scorecards in data-v3/. Counts come from meta.json so they follow the
 * data. Anything the repo does not document is left out, not guessed.
 */
export default function MethodologyPage() {
    const judge = judgeLabel(meta.judges[0]);
    const gold = meta.gold[0] ?? 'the current gold set';
    const repos = meta.repos.map((r) => REPO_LABELS[r] || r);
    const langs = meta.languages.map((l) => LANGUAGE_LABELS[l] || l);
    const perRepo = meta.repos.length ? Math.round(meta.totalCases / meta.repos.length) : null;
    const balanced = entriesOf('balanced').length;
    const heavy = entriesOf('heavy').length;
    // Models whose scorecard asks for a reasoning effort instead of the default.
    const explicit = [
        ...new Map(
            lb.entries
                .filter((e) => e.reasoningConfig !== 'vendor-default')
                .map((e) => [e.modelId, { id: e.modelId, effort: e.reasoningEffort ?? 'custom' }]),
        ).values(),
    ];

    const ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'TechArticle',
                '@id': `${SITE_URL}/methodology`,
                headline: 'How CodeReviewBench is run',
                description: DESCRIPTION,
                url: `${SITE_URL}/methodology`,
                inLanguage: 'en',
                image: `${SITE_URL}${OG_IMAGE.url}`,
                dateModified: meta.generatedAt,
                isPartOf: { '@id': WEBSITE_ID },
                about: { '@id': DATASET_ID },
                publisher: PUBLISHER_REF,
                author: PUBLISHER_REF,
            },
            breadcrumbs([
                { name: 'Home', path: '/' },
                { name: 'Methodology', path: '/methodology' },
            ]),
        ],
    };

    const toc = [
        ['pull-requests', 'The pull requests'],
        ['gold-set', 'How bugs are confirmed'],
        ['judge', 'How comments are matched'],
        ['metrics', 'Recall, precision, F1 and F2'],
        ['interval', 'Confidence interval'],
        ['modes', 'Balanced and heavy modes'],
        ['runs', 'How each model is run'],
        ['cost', 'Cost'],
        ['limits', 'Limits'],
        ['who', 'Who runs this'],
        ['data', 'Data and reproduction'],
    ];

    return (
        <div className="max-w-[var(--page-max-width)] mx-auto w-full px-6 sm:px-12 py-12">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
            <header className="mb-10 max-w-[var(--reading-width)]">
                <h1 className="text-3xl sm:text-4xl font-display text-[color:var(--foreground)] mb-4 leading-[1.1]">
                    How the benchmark is run
                </h1>
                <p className="text-[17px] text-[color:var(--muted)] leading-relaxed">
                    CodeReviewBench measures how many real bugs an AI model finds when it reviews a pull request, and how
                    many of its comments are right. Every model reviews the same {meta.totalCases} merged pull requests
                    and is scored against the same {meta.totalGoldens} confirmed bugs by the same judge. This page
                    describes each step and what the numbers can and cannot tell you.
                </p>
            </header>

            <nav aria-label="On this page" className="max-w-[var(--reading-width)] mb-4 border-t border-[var(--border)] pt-6">
                <ol className="flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
                    {toc.map(([id, label]) => (
                        <li key={id}>
                            <a href={`#${id}`} className="text-[color:var(--muted)] hover:text-[color:var(--foreground)]">
                                {label}
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>

            <article className="max-w-[var(--reading-width)]">
                <H2 id="pull-requests">The pull requests</H2>
                <P>
                    The benchmark uses {meta.totalCases} merged pull requests from {meta.repos.length} open-source
                    projects: {repos.join(', ')}
                    {perRepo ? `, ${perRepo} from each` : ''}. Together they cover {langs.join(', ')}. The set is the same
                    one used by the first version of this benchmark (August and September 2026), whose ground truth was a
                    set of 95 bugs reported by humans on those pull requests.
                </P>
                <P>The pull requests and the gold set are the same for every model and every mode.</P>

                <H2 id="gold-set">How bugs are confirmed</H2>
                <P>
                    The gold set is the list of real bugs in each pull request. Kodus labelled it: Claude Opus plus a
                    second reviewer went through each pull request and debated the cases where they disagreed. The list
                    includes real bugs that a benchmarked model raised first and no human had reported.
                </P>
                <P>A problem counts as a confirmed bug only when at least one of these is true:</P>
                <UL>
                    <li>the upstream project later fixed it,</li>
                    <li>the code that contains it was later removed, or</li>
                    <li>running the code reproduced it.</li>
                </UL>
                <P>
                    The current version, <Code>{gold}</Code>, has {meta.totalGoldens} confirmed bugs, which the site calls
                    valid true positives. Each one has a severity (critical, high, medium or low). When the gold set
                    changes, every model is scored again on the new version, so all rows on the leaderboard use the same
                    one.
                </P>

                <H2 id="judge">How comments are matched</H2>
                <P>
                    {judge} reads every comment a model published and decides whether it describes the same problem, at
                    the same place, as a bug in the gold set. Each confirmed bug counts once. A second comment on a bug
                    that was already matched is a false positive, and so is every comment that matches no confirmed bug.
                </P>

                <H2 id="metrics">Recall, precision, F1 and F2</H2>
                <P>All four are micro-averaged: counts are summed across the {meta.totalCases} pull requests first, then divided.</P>
                <UL>
                    <li>
                        <Strong>Recall</Strong> is the confirmed bugs the model found, divided by all {meta.totalGoldens}.
                    </li>
                    <li>
                        <Strong>Precision</Strong> is the published comments that match a confirmed bug, divided by all
                        published comments.
                    </li>
                    <li>
                        <Strong>F1</Strong> is the harmonic mean of precision and recall: 2·P·R / (P + R).
                    </li>
                    <li>
                        <Strong>F2</Strong> is the F-score with beta = 2: 5·P·R / (4·P + R). It weighs recall twice as much
                        as precision, because a missed bug costs more than a comment you dismiss. Martian&apos;s code review
                        benchmark made it common for this task. The leaderboard ranks by F2 within each mode.
                    </li>
                </UL>
                <P>
                    The pipeline also computes macro averages (the mean of per pull request recall and precision). They
                    are in the published data but are not used for ranking.
                </P>

                <H2 id="interval">Confidence interval</H2>
                <P>
                    Each recall figure comes with a 95% bootstrap interval. The pipeline draws {meta.totalCases} pull
                    requests with replacement from the {meta.totalCases}, recomputes recall, repeats this 2,000 times with
                    a fixed seed, and reports the 2.5th and 97.5th percentiles. The interval shows how much recall could
                    move on a different sample of pull requests. When two models&apos; intervals overlap, the site does
                    not treat the gap between them as a real difference.
                </P>

                <H2 id="modes">Balanced and heavy modes</H2>
                <UL>
                    <li>
                        <Strong>Balanced</Strong>: {MODE_DESCRIPTIONS.balanced}
                    </li>
                    <li>
                        <Strong>Heavy</Strong>: {MODE_DESCRIPTIONS.heavy}
                    </li>
                </UL>
                <P>
                    Each mode is its own ranking. Right now {balanced} models have a balanced row and {heavy} have a heavy
                    row. A model with only one mode shows the other as not run yet; it is never filled with an estimate.
                </P>

                <H2 id="runs">How each model is run</H2>
                <UL>
                    <li>Every model runs inside the same Kodus review harness.</li>
                    <li>
                        Reasoning is left at the vendor&apos;s default
                        {explicit.length
                            ? `, except ${explicit.map((x) => displayNameOf(x.id)).join(', ')}, whose scorecards record an explicit ${[...new Set(explicit.map((x) => x.effort))].join(' or ')} reasoning effort`
                            : ' for every model'}
                        .
                    </li>
                    <li>Each model runs once per mode. There is one run per leaderboard row.</li>
                    <li>
                        A review whose model calls failed in transport (rate limit, lost connection) is set aside and run
                        again. Calls stopped by the product&apos;s own timeouts are kept, because a customer on a slow model
                        gets the same result.
                    </li>
                </UL>

                <H2 id="cost">Cost</H2>
                <P>
                    Cost is the measured token count times the vendor&apos;s list price, with prompt cache. Cached reads and
                    cache writes are billed at their own rates:
                </P>
                <Pre>{`cost = (input − cacheRead − cacheWrite) × input price
     + cacheRead × cache read price
     + cacheWrite × cache write price (input price if there is none)
     + output × output price`}</Pre>
                <P>
                    Input tokens include cached tokens, and reasoning tokens are already part of output tokens, so neither
                    is counted twice. The site shows cost per pull request (total over {meta.totalCases}) and cost per bug
                    found (total over bugs found). Prices come from each vendor&apos;s official pricing page, first read on{' '}
                    {meta.pricesCollectedAt} and then on the day each new model was added. The source URL for each model
                    is in <Code>pricing.json</Code>. Where a price is promotional or has a caveat, the site shows it next
                    to the cost.
                </P>

                <H2 id="limits">Limits</H2>
                <UL>
                    <li>
                        <Strong>{meta.totalCases} pull requests.</Strong> Resampling them moves a model&apos;s recall by
                        about 20 points across the 95% interval. Small gaps between models are within that noise.
                    </li>
                    <li>
                        <Strong>One run per entry.</Strong> The review agent runs once per model and mode, so run-to-run
                        variance of the agent is not measured. Re-judging the same output moved a model&apos;s score by at
                        most one matched bug, under 1 point of recall.
                    </li>
                    <li>
                        <Strong>One harness.</Strong> Every entry so far runs on the Kodus harness. The ranking compares
                        models inside that harness, not code review products.
                    </li>
                    <li>
                        <Strong>Recall is against this gold set.</Strong> A real bug that is not in the gold set counts as
                        a false positive when a model reports it, until the gold set is updated.
                    </li>
                    <li>
                        <Strong>Vendor defaults.</Strong> A model that reasons little by default is measured that way. For
                        example, GPT-6 Luna used about 25 reasoning tokens per pull request.
                    </li>
                </UL>

                <H2 id="who">Who runs this</H2>
                <P>
                    <A href="https://kodus.io">Kodus</A> builds and runs the benchmark. Kodus sells AI code review, wrote
                    the harness every model runs in, and labelled the gold set. That is a conflict of interest, and it is
                    why every submission, scorecard and per pull request trace is published, so the numbers can be
                    checked or scored again by anyone. More on the <Link href="/about" className="text-[color:var(--accent)] hover:underline underline-offset-4">about page</Link>.
                </P>

                <H2 id="data">Data and reproduction</H2>
                <UL>
                    <li>
                        Scorecards and submissions per model and mode are in the <A href={REPO_URL}>public repository</A>,
                        under <Code>data-v3/scorecards</Code> and <Code>data-v3/submissions</Code> (<Code>light</Code> is
                        balanced mode).
                    </li>
                    <li>
                        <Code>process-scorecards.js</Code> turns them into the data behind every page. The same data is at{' '}
                        <A href="/api/leaderboard.json">/api/leaderboard.json</A>.
                    </li>
                    <li>
                        The scorer and the submission format are documented in the <A href={SCORER_URL}>Kodus scorer README</A>.
                    </li>
                    <li>
                        Every pull request has a trace page with the comments the model published next to the bugs it found
                        and missed. Start from any <Link href="/leaderboard" className="text-[color:var(--accent)] hover:underline underline-offset-4">model on the leaderboard</Link>.
                    </li>
                </UL>
                <P>
                    Data generated {meta.generatedAt.slice(0, 10)}. Runs from {meta.firstRunAt?.slice(0, 10)} to{' '}
                    {meta.lastRunAt?.slice(0, 10)}.
                </P>
            </article>
        </div>
    );
}
