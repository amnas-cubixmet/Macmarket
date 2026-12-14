import {notFound} from 'next/navigation';
import {DemoShell} from '../../../components/demo/Layout';
import {Catalogue} from '../../../components/demo/Products';
import {categories,getCategory,filterProducts} from '../../../data/demo-products.mjs';
export function generateStaticParams(){return categories.map(c=>({slug:c.slug}));}
export default async function Page({params,searchParams}){const c=getCategory((await params).slug);if(!c)notFound();const q=await searchParams;const query={...Object.fromEntries(Object.entries(q).filter(([,v])=>typeof v==='string')),category:c.slug};return <DemoShell><Catalogue title={c.name} category={c} action={'/categories/'+c.slug} items={filterProducts(query)} query={query}/></DemoShell>}
