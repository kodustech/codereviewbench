import Link from 'next/link';
import metaData from '@/lib/data/meta.json';
import type { Meta } from '@/lib/types';
import { SITE_URL } from '@/lib/site';
import { breadcrumbs, fitTitle, jsonLd, OG_IMAGE, ORGANIZATION, ORG_SAME_AS, WEBSITE_ID } from '@/lib/seo';
import { A, H2, P, UL } from '@/components/shared/Prose';

const meta = metaData as unknown as Meta;

const DESCRIPTION =
    'CodeReviewBench is built and run by Kodus, a company that sells AI code review. What that means for the results, and where to check them.';

export const metadata = {
    title: fitTitle('About CodeReviewBench'),
    description: DESCRIPTION,
    alternates: { canonical: '/about' },
    openGraph: { title: 'About CodeReviewBench', description: DESCRIPTION, url: `${SITE_URL}/about`, type: 'website', images: [OG_IMAGE] },
};

const link = 'text-[color:var(--accent)] hover:underline underline-offset-4';

export default function AboutPage() {
    const ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'AboutPage',
                '@id': `${SITE_URL}/about`,
                url: `${SITE_URL}/about`,
                name: 'About CodeReviewBench',
                description: DESCRIPTION,
                inLanguage: 'en',
                isPartOf: { '@id': WEBSITE_ID },
                publisher: ORGANIZATION,
                mainEntity: ORGANIZATION,
            },
            breadcrumbs([
                { name: 'Home', path: '/' },
                { name: 'About', path: '/about' },
            ]),
        ],
    };

    return (
        <div className="max-w-[var(--page-max-width)] mx-auto w-full px-6 sm:px-12 py-12">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
            <header className="mb-10 max-w-[var(--reading-width)]">
                <h1 className="text-3xl sm:text-4xl font-display text-[color:var(--foreground)] mb-4 leading-[1.1]">
                    About CodeReviewBench
                </h1>
                <p className="text-[17px] text-[color:var(--muted)] leading-relaxed">
                    CodeReviewBench is a public benchmark of AI models as code reviewers. It counts how many of{' '}
                    {meta.totalGoldens} confirmed bugs in {meta.totalCases} merged pull requests each model finds, and how
                    many of its comments are right.
                </p>
            </header>

            <article className="max-w-[var(--reading-width)] border-t border-[var(--border)] pt-4">
                <H2>Who runs it</H2>
                <P>
                    <A href="https://kodus.io">Kodus</A> builds and runs the benchmark. Kodus sells an AI code review
                    product. Kodus wrote the review harness that every model runs in and labelled the gold set of
                    confirmed bugs.
                </P>

                <H2>Why that matters</H2>
                <P>
                    A company that sells AI code review has a reason to want some results over others. The benchmark is
                    built so that you do not have to take its word for them:
                </P>
                <UL>
                    <li>every submission and scorecard is in the public repository,</li>
                    <li>every pull request has a trace page with each comment the model published, next to the bugs it found and missed,</li>
                    <li>the method, including its limits, is written down on the <Link href="/methodology" className={link}>methodology page</Link>, and</li>
                    <li>the ranking only compares models inside one harness. It is not a ranking of code review products.</li>
                </UL>

                <H2>Where to check the numbers</H2>
                <UL>
                    <li><Link href="/leaderboard" className={link}>Leaderboard</Link>, with a 95% interval on each recall figure</li>
                    <li><A href="/api/leaderboard.json">leaderboard.json</A>, the data behind every page</li>
                    <li><A href="https://github.com/kodustech/codereviewbench">The benchmark repository</A></li>
                </UL>

                <H2>Contact</H2>
                <P>
                    Questions, corrections and new submissions go through the repository or the Kodus channels below.
                </P>
                <UL>
                    <li><A href="https://kodus.io">kodus.io</A></li>
                    {ORG_SAME_AS.map((u) => (
                        <li key={u}><A href={u}>{u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</A></li>
                    ))}
                </UL>
            </article>
        </div>
    );
}
