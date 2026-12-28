import type { MetadataRoute } from 'next';
import metaData from '@/lib/data/meta.json';
import type { Meta } from '@/lib/types';
import { modelSlug } from '@/lib/constants';
import { allPairsEveryMode, pairHref } from '@/lib/compare';
import { lb, publishedModelIds } from '@/lib/entries';
import { publishedPosts } from '@/lib/blog';
import { SITE_URL } from '@/lib/site';
import { live } from '@/lib/live';

const meta = metaData as unknown as Meta;

// Quando o leaderboard foi regerado pela ultima vez (process-data.js grava
// isto a cada rodada). Serve de lastModified pras paginas que agregam TODOS
// os modelos — nao muda a cada deploy, so quando o dado de fato muda.
const leaderboardLastModified = new Date(meta.generatedAt);

// `runAt` e nullable em entradas antigas do schema — cai pro generatedAt
// global em vez de virar epoch (1970) no sitemap.
function runAtOf(entry: { runAt: string | null }): Date {
  return entry.runAt ? new Date(entry.runAt) : leaderboardLastModified;
}

// Gerado no build como arquivo (output: export).
export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  // /traces nao entra: e um redirect 307 pro /leaderboard, listar seria
  // mandar o crawler pra um destino que ja esta no sitemap.
  const staticRoutes = [
    { url: `${SITE_URL}/`, priority: 1, changeFrequency: 'weekly' as const },
    { url: `${SITE_URL}/leaderboard`, priority: 0.9, changeFrequency: 'weekly' as const },
    { url: `${SITE_URL}/compare`, priority: 0.6, changeFrequency: 'weekly' as const },
    // O dado bruto numa URL propria: e o que um motor generativo consegue citar
    // com precisao, e o Dataset schema agora aponta pra ele.
    { url: `${SITE_URL}/api/leaderboard.json`, priority: 0.5, changeFrequency: 'weekly' as const },
  ].map((r) => ({ ...r, lastModified: leaderboardLastModified }));

  // O dado da aba Live tem relogio proprio: o fetch-live.js so regrava o JSON
  // quando um numero muda, entao generatedAt e a data real da ultima mudanca.
  // A aba em si e /leaderboard?board=live, que nao entra (query nao e URL
  // canonica); o JSON entra.
  const liveRoutes = [{ url: `${SITE_URL}/api/live.json`, priority: 0.5 }].map((r) => ({
    ...r,
    changeFrequency: 'daily' as const,
    lastModified: new Date(live.generatedAt),
  }));

  // Uma URL por modelo (a pagina mostra os dois modos); lastModified e o runAt
  // mais recente entre os modos daquele modelo.
  const modelRoutes = publishedModelIds().map((id) => ({
    url: `${SITE_URL}/model/${modelSlug(id)}`,
    priority: 0.7,
    changeFrequency: 'monthly' as const,
    lastModified: new Date(Math.max(...lb.entries.filter((e) => e.modelId === id).map((e) => runAtOf(e).getTime()))),
  }));

  // Pares por modo (balanced em /compare/<par>, heavy em /compare/heavy/<par>).
  // Mesma fonte do generateStaticParams das rotas. Paginas de trace ficam
  // fora: sao noindex.
  const pairRoutes = allPairsEveryMode().map((p) => ({
    url: `${SITE_URL}${pairHref(p.mode, p.slug)}`,
    priority: 0.5,
    changeFrequency: 'monthly' as const,
    lastModified: new Date(Math.max(runAtOf(p.a).getTime(), runAtOf(p.b).getTime())),
  }));

  // Rascunho (`draft: true`) fica de fora — publishedPosts ja filtra. Estes
  // usam o dateModified do post (carimbado pelo pre-commit quando o texto
  // muda; cai pro `date`), nunca a data do build: mentir que um post mudou
  // hoje queima confianca do crawler no sitemap inteiro.
  const postRoutes = publishedPosts().map((p) => ({
    url: `${SITE_URL}/blog/${p.slug}`,
    priority: 0.6,
    changeFrequency: 'yearly' as const,
    lastModified: new Date(p.dateModified),
  }));

  // /blog em si e so uma listagem: "mudou" quando o post mais recente saiu ou
  // foi reescrito.
  const blogIndexRoute = {
    url: `${SITE_URL}/blog`,
    priority: 0.7,
    changeFrequency: 'weekly' as const,
    lastModified: postRoutes.length
      ? new Date(Math.max(...postRoutes.map((r) => r.lastModified.getTime())))
      : leaderboardLastModified,
  };

  return [...staticRoutes, ...liveRoutes, blogIndexRoute, ...modelRoutes, ...pairRoutes, ...postRoutes];
}
