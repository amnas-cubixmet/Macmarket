import {DemoShell} from '../../components/demo/Layout';
import {Catalogue} from '../../components/demo/Products';
import {filterProducts} from '../../data/demo-products.mjs';
export default async function Page({searchParams}){const q=await searchParams;const query=Object.fromEntries(Object.entries(q).filter(([,v])=>typeof v==='string'));return <DemoShell><Catalogue title={query.q?'Search: '+query.q:'Search products'} action="/search" items={filterProducts(query)} query={query}/></DemoShell>}
