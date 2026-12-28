import type { LeaderboardEntry, ReviewMode } from './types';
import { displayNameOf, MODE_LABELS, providerOf } from './constants';
import { entriesOf, entryFor, MODES } from './entries';
import { fitDescription, fitTitle } from './seo';
import type { Metadata } from 'next';

/**
 * Plain-sentence summaries of a pair or a model, written from the same
 * leaderboard.json the tables use. They are rendered as visible text on the
 * page and reused for the meta description, so the numbers can never differ.
 *
 * Rule for gaps: the site publishes a 95% bootstrap interval for recall. When
 * the two intervals overlap, the text says the difference may be noise and does
 * not name a winner.
 */

const pct = (v: number) => `${v.toFixed(1)}%`;
const money = (v: number) => `$${v.toFixed(3)}`;

function ordinal(n: number): string {
    const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
    return `${n}${s}`;
}

function hasCI(e: LeaderboardEntry): boolean {
    return e.ciLow != null && e.ciHigh != null;
}

function ciText(e: LeaderboardEntry): string {
    return `${e.ciLow!.toFixed(1)} to ${e.ciHigh!.toFixed(1)}%`;
}

export type RecallVerdict = 'tie' | 'overlap' | 'separate' | 'no-ci';

/** How to read the recall gap between two runs. */
export function recallVerdict(a: LeaderboardEntry, b: LeaderboardEntry): RecallVerdict {
    if (a.goldensMatched === b.goldensMatched && a.goldensTotal === b.goldensTotal) return 'tie';
    if (!hasCI(a) || !hasCI(b)) return 'no-ci';
    return a.ciLow! <= b.ciHigh! && b.ciLow! <= a.ciHigh! ? 'overlap' : 'separate';
}

function modePhrase(mode: ReviewMode): string {
    return `${MODE_LABELS[mode].toLowerCase()} mode`;
}

export interface PairCopy {
    h1: string;
    summary: string[];
    title: NonNullable<Metadata['title']>;
    description: string;
}

export function pairCopy(mode: ReviewMode, a: LeaderboardEntry, b: LeaderboardEntry): PairCopy {
    const na = displayNameOf(a.modelId);
    const nb = displayNameOf(b.modelId);
    const heavy = mode === 'heavy';
    const h1 = `${na} vs ${nb} for code review${heavy ? ', heavy mode' : ''}`;
    const cases = Math.min(a.cases, b.cases);
    const sameTotal = a.goldensTotal === b.goldensTotal;

    // 1. Bugs found.
    const found = sameTotal
        ? `${na} found ${a.goldensMatched} of ${a.goldensTotal} confirmed bugs and ${nb} found ${b.goldensMatched}.`
        : `${na} found ${a.goldensMatched} of ${a.goldensTotal} confirmed bugs and ${nb} found ${b.goldensMatched} of ${b.goldensTotal}.`;
    const s1 = `In ${modePhrase(mode)}, on the same ${cases} pull requests, ${found}`;

    // 2. Is the gap real?
    const verdict = recallVerdict(a, b);
    const [lead, trail] = a.goldensMatched >= b.goldensMatched ? [a, b] : [b, a];
    const leadName = displayNameOf(lead.modelId);
    const gap = lead.goldensMatched - trail.goldensMatched;
    const more = `${leadName} found ${gap} more`;
    let s2: string;
    if (verdict === 'tie') {
        s2 = `That is the same recall for both, ${pct(a.recall)}.`;
    } else if (verdict === 'overlap') {
        s2 = `${more}, but their 95% confidence intervals for recall overlap (${ciText(a)} for ${na}, ${ciText(b)} for ${nb}), so the difference may be noise.`;
    } else if (verdict === 'separate') {
        s2 = `${more}, and their 95% confidence intervals for recall do not overlap (${ciText(a)} for ${na}, ${ciText(b)} for ${nb}).`;
    } else {
        s2 = `${more}. One of them has no published confidence interval, so it is not known whether a gap this size is noise.`;
    }

    // 3. Precision and cost.
    const precision =
        a.precision.toFixed(1) === b.precision.toFixed(1)
            ? `Both had ${pct(a.precision)} precision`
            : `Precision was ${pct(a.precision)} for ${na} and ${pct(b.precision)} for ${nb}`;
    let cost: string;
    if (a.costPerPR == null && b.costPerPR == null) cost = 'neither has a published price, so cost is not shown';
    else if (a.costPerPR == null) cost = `a review cost ${money(b.costPerPR!)} per pull request with ${nb}; ${na} has no published price`;
    else if (b.costPerPR == null) cost = `a review cost ${money(a.costPerPR)} per pull request with ${na}; ${nb} has no published price`;
    else if (money(a.costPerPR) === money(b.costPerPR)) cost = `both cost ${money(a.costPerPR)} per pull request`;
    else cost = `a review cost ${money(a.costPerPR)} per pull request with ${na} and ${money(b.costPerPR)} with ${nb}`;
    const s3 = `${precision}, and ${cost}.`;

    const heavyTag = heavy ? ' (heavy)' : '';
    const title = fitTitle(
        `${na} vs ${nb} for code review${heavyTag}`,
        `${na} vs ${nb} code review${heavyTag}`,
        `${na} vs ${nb}${heavyTag}`,
    );

    const short: Record<RecallVerdict, string> = {
        tie: 'Same recall.',
        overlap: 'Recall intervals overlap, so the gap may be noise.',
        separate: 'Recall intervals do not overlap.',
        'no-ci': '',
    };
    const costShort =
        a.costPerPR != null && b.costPerPR != null ? `Cost per PR ${money(a.costPerPR)} vs ${money(b.costPerPR)}.` : '';
    const description = fitDescription([
        `${MODE_LABELS[mode]} mode, same ${cases} PRs: ${na} found ${a.goldensMatched} of ${a.goldensTotal} bugs, ${nb} ${b.goldensMatched}.`,
        short[verdict],
        `Precision ${pct(a.precision)} vs ${pct(b.precision)}.`,
        costShort,
    ]);

    return { h1, summary: [s1, s2, s3], title, description };
}

export interface ModelCopy {
    h1: string;
    summary: string[];
    title: NonNullable<Metadata['title']>;
    description: string;
}

export function modelCopy(modelId: string): ModelCopy {
    const name = displayNameOf(modelId);
    const provider = providerOf(modelId);
    const runs = MODES.map((m) => ({ mode: m, e: entryFor(modelId, m), total: entriesOf(m).length }));
    const present = runs.filter((r) => r.e) as { mode: ReviewMode; e: LeaderboardEntry; total: number }[];
    const missing = runs.filter((r) => !r.e);
    const cases = present[0]?.e.cases ?? 0;

    const ranks = present.map((r) => `${ordinal(r.e.rank)} of ${r.total} in ${modePhrase(r.mode)}`).join(' and ');
    const s1 = `${name}, from ${provider}, ranks ${ranks}, by F2 on ${cases} merged pull requests.`;

    const detail = present.map((r) => {
        const e = r.e;
        const ci = hasCI(e) ? `, 95% CI ${ciText(e)}` : '';
        const cost = e.costPerPR != null ? `, at ${money(e.costPerPR)} per pull request` : ', with no published price';
        return `In ${modePhrase(r.mode)} it found ${e.goldensMatched} of ${e.goldensTotal} confirmed bugs (${pct(e.recall)} recall${ci}) with ${pct(e.precision)} precision${cost}.`;
    });
    const notRun = missing.map((r) => `It has not been run in ${modePhrase(r.mode)} yet.`);

    const title = fitTitle(
        `${name}: code review benchmark results`,
        `${name} code review benchmark`,
        name,
    );
    const description = fitDescription([
        `How well ${name} reviews code, on ${cases} real merged PRs.`,
        ...present.map((r) => `${MODE_LABELS[r.mode]}: found ${r.e.goldensMatched} of ${r.e.goldensTotal} bugs, precision ${pct(r.e.precision)}.`),
        ...missing.map((r) => `Not run in ${modePhrase(r.mode)} yet.`),
    ]);

    return { h1: `${name}: code review benchmark results`, summary: [s1, ...detail, ...notRun], title, description };
}
