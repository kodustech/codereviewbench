import { PairPage, pairMetadata, pairStaticParams } from '../pair-route';

export function generateStaticParams() {
    return pairStaticParams('balanced');
}

// Export estatico: so a ordem canonica vira pagina. A ordem invertida
// (`b-vs-a`) vai pra canonica por um 301 em public/_redirects.
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }) {
    const { pair } = await params;
    return pairMetadata('balanced', pair);
}

export default async function BalancedPairPage({ params }: { params: Promise<{ pair: string }> }) {
    const { pair } = await params;
    return <PairPage mode="balanced" pair={pair} />;
}
