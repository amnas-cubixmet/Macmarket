import { notFound } from 'next/navigation';
import { settings } from '../../../lib/catalog';
import { StoreProvider } from '../../store-client';

export const dynamic = 'force-dynamic';
const titles = { about: 'About us', delivery: 'Delivery policy', returns: 'Returns and refunds', privacy: 'Privacy policy', terms: 'Terms and conditions' };
export async function generateMetadata({ params }) {
  const { slug } = await params;
  if (!Object.hasOwn(titles, slug)) notFound();
  return { title: titles[slug], alternates: { canonical: '/info/' + slug } };
}
export default async function Info({ params }) {
  const { slug } = await params;
  if (!Object.hasOwn(titles, slug)) notFound();
  const config = await settings();
  if (!config[slug]) notFound();
  return <div className="theme" style={{ '--ink': config.primary, '--accent': config.accent, '--paper': config.background }}>
    <StoreProvider config={config}><main className="shell info prose"><h1>{titles[slug]}</h1><p>{config[slug]}</p></main></StoreProvider>
  </div>;
}
