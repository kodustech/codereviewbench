'use client';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeftRight, Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatScore, formatMoney } from '@/lib/format';
import { displayNameOf, providerOf, modelSlug, REPO_LABELS, LANGUAGE_LABELS, MODE_LABELS, MODE_DESCRIPTIONS } from '@/lib/constants';
import { pairSlug } from '@/lib/pair-slug';
import type { LeaderboardEntry, ReviewMode } from '@/lib/types';
import type { PerCaseRow } from '@/lib/compare';
import ProviderLogo from '@/components/shared/ProviderLogo';
interface Props {
  mode: ReviewMode;
  /** Same pair in the other mode, or that mode's default compare page when one
   *  of the two models has no row there yet. */
  otherModeHref: string;
  entries: LeaderboardEntry[];
  entryA: LeaderboardEntry;
  entryB: LeaderboardEntry;
  // Zip ja feito no servidor (buildPerCase): mandar casesA/casesB inteiros
  // fazia o texto de cada golden atravessar o payload RSC duas vezes.
  perCase: PerCaseRow[];
  /** H1. Pair pages name both models; the /compare index keeps a generic one. */
  heading: string;
  /** Sentences written on the server from the pair's data (lib/summaries). */
  summary?: string[];
}
function ModelPicker({
  entries,
  value,
  otherValue,
  onChange,
  label,
}: {
  entries: LeaderboardEntry[];
  value: string;
  otherValue: string;
  onChange: (modelId: string) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-11 bg-[var(--surface)] shadow-[var(--shadow-control)] hover:shadow-[0_0_0_1px_var(--border-bright)] rounded-md px-4 text-[15px] font-medium text-[color:var(--foreground)] appearance-none cursor-pointer transition-shadow"
    >
      {entries.map((e) => (
        <option key={e.key} value={e.modelId} disabled={e.modelId === otherValue}>
          {displayNameOf(e.modelId)} · F2 {e.f2.toFixed(1)}
        </option>
      ))}
    </select>
  );
}
function StatRow({ label, a, b, fmt, higherIsBetter = true, neutral = false }: { label: string; a: number | null; b: number | null; fmt: (v: number) => string; higherIsBetter?: boolean; neutral?: boolean }) {
  const aWins = !neutral && a != null && b != null && a !== b && (higherIsBetter ? a > b : a < b);
  const bWins = !neutral && a != null && b != null && a !== b && (higherIsBetter ? b > a : b < a);
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3 border-b border-[var(--border)] last:border-b-0">
      <span className={cn('text-lg font-mono font-bold tabular-nums text-right', aWins ? 'text-[color:var(--accent)]' : 'text-[color:var(--foreground)]')}>
        {a == null ? '—' : fmt(a)}
      </span>
      <span className="text-[10px] font-mono text-[color:var(--muted-dim)] uppercase tracking-widest text-center w-28">{label}</span>
      <span className={cn('text-lg font-mono font-bold tabular-nums', bWins ? 'text-[color:var(--accent)]' : 'text-[color:var(--foreground)]')}>
        {b == null ? '—' : fmt(b)}
      </span>
    </div>
  );
}
function pairPath(mode: ReviewMode, a: string, b: string): string {
  const slug = pairSlug(modelSlug(a), modelSlug(b));
  return mode === 'heavy' ? `/compare/heavy/${slug}` : `/compare/${slug}`;
}

export default function CompareClient({ mode, otherModeHref, entries, entryA, entryB, perCase, heading, summary }: Props) {
  const router = useRouter();
  // Navega pra rota canonica do par, nao pra ?a=&b=. As duas renderizavam a
  // mesma comparacao, mas a de query param declara canonical /compare — ou
  // seja, e a versao que o Google ignora e que nao tem title proprio. Quem
  // escolhia dois modelos e copiava a URL compartilhava justamente essa.
  const setModels = (a: string, b: string) => router.push(pairPath(mode, a, b));
  const providerA = providerOf(entryA.modelId);
  const providerB = providerOf(entryB.modelId);
  // Um golden por PR, com o veredito dos dois modelos — zipado por texto (a
  // mesma lista de goldens do dataset, dois runs diferentes por cima dela).
  const tally = useMemo(() => {
    let both = 0, onlyA = 0, onlyB = 0, neither = 0;
    for (const { goldens } of perCase) {
      for (const g of goldens) {
        if (g.foundA && g.foundB) both += 1;
        else if (g.foundA) onlyA += 1;
        else if (g.foundB) onlyB += 1;
        else neither += 1;
      }
    }
    return { both, onlyA, onlyB, neither, total: both + onlyA + onlyB + neither };
  }, [perCase]);
  return (
    <div className="max-w-[1200px] mx-auto w-full px-6 sm:px-12 py-12">
      <div className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-display text-[color:var(--foreground)] mb-3">{heading}</h1>
        <p className="text-[15px] text-[color:var(--foreground-2)] max-w-3xl leading-relaxed mb-6">
          {summary?.length
            ? summary.join(' ')
            : `Both models on the same ${perCase.length} PRs and review mode, with the bugs each one found and missed.`}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex p-1 bg-[var(--surface)] rounded-lg border border-[var(--border)]" role="group" aria-label="Review mode">
            {(['balanced', 'heavy'] as ReviewMode[]).map((m) =>
              m === mode ? (
                <span key={m} aria-current="true" className="px-4 py-2 text-sm font-semibold rounded-md bg-[var(--surface-2)] text-[color:var(--foreground)] shadow-sm">
                  {MODE_LABELS[m]}
                </span>
              ) : (
                <Link key={m} href={otherModeHref} prefetch={false} className="px-4 py-2 text-sm font-semibold rounded-md text-[color:var(--muted)] hover:text-[color:var(--foreground)]">
                  {MODE_LABELS[m]}
                </Link>
              ),
            )}
          </div>
          <p className="text-xs text-[color:var(--muted)] max-w-sm">{MODE_DESCRIPTIONS[mode]}</p>
        </div>
      </div>
      {/* Picker */}
      <div className="flex flex-col sm:grid sm:grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4 mb-10">
        <div className="flex items-center gap-3 w-full">
          <ProviderLogo provider={providerA} className="size-4" />
          <ModelPicker entries={entries} value={entryA.modelId} otherValue={entryB.modelId} onChange={(v) => setModels(v, entryB.modelId)} label="First model" />
        </div>
        <button
          onClick={() => setModels(entryB.modelId, entryA.modelId)}
          className="size-10 rounded-full border border-[var(--border-bright)] flex items-center justify-center text-[color:var(--muted)] hover:text-[color:var(--foreground)] hover:border-[var(--accent)] transition-colors shrink-0 rotate-90 sm:rotate-0"
          aria-label="Swap models"
        >
          <ArrowLeftRight className="size-4" />
        </button>
        <div className="flex items-center gap-3 w-full">
          <ModelPicker entries={entries} value={entryB.modelId} otherValue={entryA.modelId} onChange={(v) => setModels(entryA.modelId, v)} label="Second model" />
          <ProviderLogo provider={providerB} className="size-4" />
        </div>
      </div>
      {/* Stats */}
      <div className="card-hairline p-6 mb-6">
        <div className="grid grid-cols-[1fr_auto_1fr] gap-4 mb-2">
          <Link href={`/model/${modelSlug(entryA.modelId)}`} prefetch={false} className="text-sm font-semibold text-right text-[color:var(--foreground)] hover:text-[color:var(--accent)] transition-colors">
            {displayNameOf(entryA.modelId)}
          </Link>
          <span className="w-28" />
          <Link href={`/model/${modelSlug(entryB.modelId)}`} prefetch={false} className="text-sm font-semibold text-[color:var(--foreground)] hover:text-[color:var(--accent)] transition-colors">
            {displayNameOf(entryB.modelId)}
          </Link>
        </div>
        <StatRow label="F2" a={entryA.f2} b={entryB.f2} fmt={(v) => v.toFixed(1)} />
        <StatRow label="F1" a={entryA.f1} b={entryB.f1} fmt={(v) => v.toFixed(1)} />
        <StatRow label="Recall" a={entryA.recall} b={entryB.recall} fmt={formatScore} />
        <StatRow label="Precision" a={entryA.precision} b={entryB.precision} fmt={formatScore} />
        <StatRow label="Comments" a={entryA.comments} b={entryB.comments} fmt={(v) => String(v)} neutral />
        <StatRow label="Cost / PR" a={entryA.costPerPR} b={entryB.costPerPR} fmt={(v) => formatMoney(v, 3)} higherIsBetter={false} />
        <StatRow label="Cost / bug" a={entryA.costPerBugFound} b={entryB.costPerBugFound} fmt={(v) => formatMoney(v, 3)} higherIsBetter={false} />
        {[...new Set([entryA.costNote, entryB.costNote].filter(Boolean))].map((n) => (
          <p key={n} className="text-xs text-[color:var(--muted)] mt-3">Cost note: {n}</p>
        ))}
      </div>
      {/* Golden tally */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        <div className="card-hairline p-4 text-center">
          <span className="text-2xl font-mono font-bold text-[color:var(--foreground)] tabular-nums block">{tally.both}</span>
          <span className="text-xs font-mono text-[color:var(--muted-dim)] uppercase tracking-widest">both found</span>
        </div>
        <div className="card-hairline p-4 text-center">
          <span className="text-2xl font-mono font-bold text-[color:var(--accent)] tabular-nums block">{tally.onlyA}</span>
          <span className="text-xs font-mono text-[color:var(--muted-dim)] uppercase tracking-widest">only {displayNameOf(entryA.modelId)}</span>
        </div>
        <div className="card-hairline p-4 text-center">
          <span className="text-2xl font-mono font-bold text-[color:var(--accent-2)] tabular-nums block">{tally.onlyB}</span>
          <span className="text-xs font-mono text-[color:var(--muted-dim)] uppercase tracking-widest">only {displayNameOf(entryB.modelId)}</span>
        </div>
        <div className="card-hairline p-4 text-center">
          <span className="text-2xl font-mono font-bold text-[color:var(--muted-dim)] tabular-nums block">{tally.neither}</span>
          <span className="text-xs font-mono text-[color:var(--muted-dim)] uppercase tracking-widest">neither found</span>
        </div>
      </div>
      {/* Per-PR diff */}
      {/* h2, nao h3: a pagina saltava de h1 direto pra h3. */}
      <h2 className="text-xs font-mono text-[color:var(--muted-dim)] uppercase font-normal mb-4">Per-PR diff ({perCase.length})</h2>
      <div className="flex flex-col gap-2">
        {perCase.map(({ caseId, repo, language, goldens }) => {
          const diffCount = goldens.filter((g) => g.foundA !== g.foundB).length;
          return (
            // <details> nativo, nao {isOpen && ...}: com o render condicional o
            // texto dos goldens — a UNICA coisa que diferencia uma pagina de par da
            // outra — so entrava no DOM depois do clique. Medido: 99% de texto
            // identico entre pares, 1 palavra exclusiva por pagina. Com <details> o
            // conteudo fica no DOM sempre, escondido por CSS, e o crawler le.
            <details key={caseId} className="card-hairline overflow-hidden group">
              <summary
                className="relative w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 px-5 py-3.5 hover:bg-[var(--surface-2)] transition-colors text-left cursor-pointer list-none [&::-webkit-details-marker]:hidden"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[11px] font-mono text-[color:var(--muted-dim)] uppercase tracking-widest shrink-0">
                    {REPO_LABELS[repo] || repo} · {LANGUAGE_LABELS[language] || language}
                  </span>
                  <span className="text-sm text-[color:var(--foreground)] truncate font-mono">{caseId}</span>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <span className="text-xs font-mono text-[color:var(--muted)]">
                    {diffCount > 0 ? <span className="text-[color:var(--accent)]">{diffCount} disagree</span> : 'agree'} · {goldens.length} gold bugs
                  </span>
                  <ChevronDown className="size-4 text-[color:var(--muted)] group-open:hidden" />
                  <ChevronUp className="size-4 text-[color:var(--muted)] hidden group-open:block" />
                </div>
              </summary>
              <div className="border-t border-[var(--border)] px-5 py-4">
                  {goldens.length === 0 ? (
                    <p className="text-sm text-[color:var(--muted-dim)]">No gold bugs in this PR.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {goldens.map((g, i) => (
                        <div key={i} className="flex items-start gap-3 text-sm bg-[var(--background)] border border-[var(--border)] rounded-md p-3">
                          {/* aria-hidden nos icones + rotulo em texto ao lado.
                              Os goldens sao os MESMOS bugs em todos os modelos: o
                              que diferencia uma pagina de par da outra e quem achou
                              o que, e isso so existia como Check/X. Icone nao e lido
                              por crawler nem por leitor de tela, e sem ele as 45
                              paginas ficam com texto identico (medido: 99%). O
                              rotulo tambem tira a ambiguidade de qual coluna e qual
                              modelo, que hoje o usuario tem que adivinhar. */}
                          <div className="flex items-center gap-1.5 shrink-0 pt-0.5" aria-hidden="true">
                            {g.foundA ? <Check className="size-4 text-[color:var(--success)]" /> : <X className="size-4 text-[color:var(--muted-dim)]" />}
                            {g.foundB ? <Check className="size-4 text-[color:var(--success)]" /> : <X className="size-4 text-[color:var(--muted-dim)]" />}
                          </div>
                          <div className="min-w-0">
                            {g.severity && <span className="text-[10px] font-mono text-[color:var(--muted-dim)] uppercase tracking-widest block mb-1">{g.severity}</span>}
                            <span className="text-[color:var(--foreground-2)] leading-relaxed">{g.text}</span>
                            <span className="block mt-1.5 text-[11px] font-mono text-[color:var(--muted-dim)]">
                              {displayNameOf(entryA.modelId)} {g.foundA ? 'found it' : 'missed it'}
                              {' · '}
                              {displayNameOf(entryB.modelId)} {g.foundB ? 'found it' : 'missed it'}
                            </span>
                        </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}