import Link from 'next/link';
import { notFound } from 'next/navigation';
import { allPostSlugs, postMeta } from '@/lib/blog';
import { SITE_URL, SITE_NAME } from '@/lib/site';
import { fitTitle, jsonLd, OG_IMAGE, ORGANIZATION, WEBSITE_ID } from '@/lib/seo';

export function generateStaticParams() {
    // Inclui rascunho: a URL direta precisa funcionar pra revisao. O que o
    // `draft` esconde e o indice, o sitemap e o RSS.
    return allPostSlugs().map((slug) => ({ slug }));
}

export const dynamicParams = false;

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];
function longDate(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const m = postMeta(slug);
    if (!m) return { title: 'Post not found' };
    return {
        // The post's own title stays as written; only the site suffix is
        // dropped when it would push the <title> past ~60 characters.
        title: fitTitle(m.title),
        description: m.description,
        alternates: { canonical: `/blog/${slug}` },
        openGraph: {
            title: m.title,
            description: m.description,
            type: 'article',
            publishedTime: m.date,
            url: `${SITE_URL}/blog/${slug}`,
            // Next SUBSTITUI o openGraph herdado do layout em vez de mesclar:
            // sem `images` aqui o post ia pro ar com twitter:card
            // summary_large_image e zero og:image, ou seja, card social vazio.
            images: [OG_IMAGE],
        },
        ...(m.draft ? { robots: { index: false, follow: false } } : {}),
    };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const m = postMeta(slug);
    if (!m) notFound();

    const { default: Body } = await import(`@/content/blog/${slug}.mdx`);

    // O layout injeta Dataset + Organization + WebSite em TODA rota. Num post,
    // `Dataset` e semanticamente errado e nao havia nada descrevendo o artigo.
    // BlogPosting da ao Google autor, data e headline explicitos.
    const articleLd = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: m.title,
        description: m.description,
        datePublished: m.date,
        dateModified: m.dateModified,
        image: { '@type': 'ImageObject', url: `${SITE_URL}${OG_IMAGE.url}`, width: OG_IMAGE.width, height: OG_IMAGE.height },
        // Author left as it was: there is no named author to state yet.
        author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
        publisher: ORGANIZATION,
        isPartOf: { '@id': WEBSITE_ID },
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/blog/${slug}` },
        isAccessibleForFree: true,
    };

    // `m.faq` e a UNICA fonte pra secao visivel abaixo e pro schema: Google
    // rejeita (ou ignora) FAQPage cujo texto nao bate com o que a pagina
    // mostra, entao nunca escrever a pergunta/resposta em dois lugares.
    const faqLd = m.faq?.length
        ? {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: m.faq.map((f) => ({
                  '@type': 'Question',
                  name: f.q,
                  acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
          }
        : null;

    return (
        // Mesmo shell das outras paginas de conteudo: container de 1200px, uma
        // borda esquerda so. Sem `hero-dusk` — o gradiente e da home.
        <div className="max-w-[var(--page-max-width)] mx-auto w-full px-6 sm:px-12 py-12">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd(articleLd) }}
            />
            {faqLd ? (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: jsonLd(faqLd) }}
                />
            ) : null}
            <header className="mb-12 max-w-[var(--reading-width)]">
                {m.draft ? (
                    <span className="eyebrow block mb-4 text-[color:var(--accent)]">Draft, not published</span>
                ) : null}
                <time
                    dateTime={m.date}
                    className="font-mono text-[length:var(--text-caption)] tabular-nums text-[color:var(--muted)] block mb-4"
                >
                    {longDate(m.date)}
                </time>
                <h1 className="text-3xl sm:text-4xl font-display text-[color:var(--foreground)] mb-4 leading-[1.1]">
                    {m.title}
                </h1>
                <p className="text-[17px] text-[color:var(--muted)] leading-relaxed">{m.description}</p>
            </header>

            {/* Coluna de leitura alinhada A ESQUERDA, nao centralizada: `.editorial`
                usa margin-inline auto e jogava o corpo pro meio, criando uma
                segunda borda esquerda contra o cabecalho. */}
            <article className="max-w-[var(--reading-width)] border-t border-[var(--border)] pt-12">
                <Body />
            </article>

            {/* Texto IDENTICO ao `faqLd` acima — nunca editar um sem o outro. */}
            {m.faq?.length ? (
                <section className="max-w-[var(--reading-width)] border-t border-[var(--border)] mt-12 pt-12">
                    <h2 className="text-2xl font-display mb-6 text-[color:var(--foreground)]">FAQ</h2>
                    {m.faq.map((f) => (
                        <div key={f.q} className="mb-8">
                            <h3 className="text-lg font-semibold mb-2 text-[color:var(--foreground)]">{f.q}</h3>
                            <p className="text-[16px] leading-relaxed text-[color:var(--muted)]">{f.a}</p>
                        </div>
                    ))}
                </section>
            ) : null}

            <div className="max-w-[var(--reading-width)] border-t border-[var(--border)] mt-16 pt-8">
                <Link
                    href="/blog"
                    className="inline-flex items-center gap-2 text-[15px] font-semibold text-[color:var(--accent)] hover:underline underline-offset-4"
                >
                    ← All posts
                </Link>
            </div>
        </div>
    );
}
