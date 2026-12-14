import {notFound} from 'next/navigation';
import {DemoShell} from '../../../components/demo/Layout';
import {ProductDetail} from '../../../components/demo/Products';
import {products,getProduct} from '../../../data/demo-products.mjs';
export function generateStaticParams(){return products.map(p=>({slug:p.slug}));}
export async function generateMetadata({params}){const p=getProduct((await params).slug);return {title:p?p.name+' | MACMARKET demo':'Product not found'};}
export default async function Page({params}){const p=getProduct((await params).slug);if(!p)notFound();return <DemoShell><ProductDetail p={p}/></DemoShell>}
