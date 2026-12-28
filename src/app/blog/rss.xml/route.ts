import { publishedPosts } from '@/lib/blog';
import { SITE_URL, SITE_NAME } from '@/lib/site';

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

// Gerado no build como arquivo (output: export).
export const dynamic = 'force-static';

export function GET() {
    const posts = publishedPosts();
    // Latest publish or rewrite date, so readers see when the feed last changed.
    const lastChange = posts.map((p) => p.dateModified).sort().at(-1);
    const items = posts
        .map(
            (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE_URL}/blog/${p.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/blog/${p.slug}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <description>${esc(p.description)}</description>
    </item>`,
        )
        .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(SITE_NAME)}</title>
    <link>${SITE_URL}/blog</link>
    <description>Research from CodeReviewBench, the AI code review benchmark run by Kodus.</description>
    <language>en</language>
    <copyright>Kodus</copyright>
${lastChange ? `    <lastBuildDate>${new Date(lastChange).toUTCString()}</lastBuildDate>` : ''}
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

    return new Response(xml, {
        headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
    });
}
