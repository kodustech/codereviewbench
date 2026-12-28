import type { Metadata } from 'next';
import { SITE_NAME, SITE_URL } from './site';

/** The layout's title template appends this to every page title. */
const TITLE_SUFFIX = ` | ${SITE_NAME}`;

/** Google shows roughly 60 characters of a title and 155 to 160 of a description. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

/**
 * Candidates go from most to least descriptive. The first one that fits in
 * TITLE_MAX wins: with the site suffix if there is room, otherwise as an
 * absolute title without it. The page's own words beat the brand suffix.
 */
export function fitTitle(...candidates: string[]): NonNullable<Metadata['title']> {
    for (const c of candidates) {
        if ((c + TITLE_SUFFIX).length <= TITLE_MAX) return c;
        if (c.length <= TITLE_MAX) return { absolute: c };
    }
    return { absolute: candidates[candidates.length - 1] };
}

/** The title as it ends up in <title>, for JSON-LD and Open Graph. */
export function resolvedTitle(t: NonNullable<Metadata['title']>): string {
    if (typeof t === 'string') return t + TITLE_SUFFIX;
    if (t && typeof t === 'object' && 'absolute' in t && typeof t.absolute === 'string') return t.absolute;
    return SITE_NAME;
}

/** Joins sentences and drops the last ones until the result fits in `max`. */
export function fitDescription(parts: string[], max = DESCRIPTION_MAX): string {
    const kept = parts.filter(Boolean);
    while (kept.length > 1 && kept.join(' ').length > max) kept.pop();
    const out = kept.join(' ');
    return out.length <= max ? out : `${out.slice(0, max - 1).replace(/\s+\S*$/, '')}.`;
}

// ── Structured data ──

export const ORG_ID = `${SITE_URL}/#org`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const DATASET_ID = `${SITE_URL}/#dataset`;

/** Profiles the site already links to in its footer. Discord is an invite,
 *  not a profile, so it stays out of sameAs. */
export const ORG_SAME_AS = [
    'https://github.com/kodustech',
    'https://www.linkedin.com/company/kodustech/',
    'https://twitter.com/kodustech',
];

/** Kodus, the one publisher of every page. */
export const ORGANIZATION = {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: 'Kodus',
    url: 'https://kodus.io',
    logo: `${SITE_URL}/kodus-logo.webp`,
    sameAs: ORG_SAME_AS,
};

/** Reference to the publisher from any page-level graph. */
export const PUBLISHER_REF = { '@id': ORG_ID };

export const OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630 };

export function breadcrumbs(items: { name: string; path: string }[]) {
    return {
        '@type': 'BreadcrumbList',
        itemListElement: items.map((it, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: it.name,
            item: `${SITE_URL}${it.path}`,
        })),
    };
}

/** Serialises JSON-LD for a <script> tag. `<` is escaped so a string in the
 *  data can never close the tag. */
export function jsonLd(data: unknown): string {
    return JSON.stringify(data).replace(/</g, '\\u003c');
}
