import {DemoShell} from '../../components/demo/Layout';
import {Catalogue,CatalogueCategoryNav,Breadcrumbs} from '../../components/demo/Products';
import {StayDirectory} from '../../components/demo/Hospitality';
import {filterProducts} from '../../data/demo-products.mjs';
export default async function Page({searchParams}){
  const q=await searchParams;
  const query=Object.fromEntries(Object.entries(q).filter(([,v])=>typeof v==='string'));
  return <DemoShell>{query.category==='hospitality'?<section className="mm-catalogue-page"><Breadcrumbs items={[[ 'All products','/products'],['Hospitality']]}/><div className="mm-catalogue-heading"><h1>All products</h1></div><CatalogueCategoryNav query={{category:'hospitality'}}/><div className="mm-stay-embedded"><StayDirectory embedded initialQuery={query.q||''}/></div></section>:<Catalogue items={filterProducts(query)} query={query}/>}</DemoShell>;
}
