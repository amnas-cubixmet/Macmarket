import Link from 'next/link';
import Image from 'next/image';
import {Headphones,Smartphone,Shirt,Armchair,Backpack,Watch,Building2} from 'lucide-react';
import {categories,products} from '../../data/demo-products.mjs';
import {ProductGrid} from './Products';
export function Hero(){return <section className="mm-hero" aria-labelledby="mm-hero-title"><div className="mm-hero-copy"><p className="mm-kicker">Everyday essentials</p><h1 id="mm-hero-title">Discover more. Live better.</h1><p className="mm-hero-description">Tech, style &amp; home essentials. Explore our demo collection.</p><Link href="/products" className="mm-button">Shop now</Link></div><div className="mm-hero-media"><Image src="/macmarket-hero.webp" fill alt="Headphones, speaker and ceramic vase in a styled interior" priority sizes="(max-width:760px) 44vw, (max-width:1024px) 50vw, 700px"/></div></section>}
const categoryIcons={hospitality:Building2,electronics:Headphones,'mobile-accessories':Smartphone,fashion:Shirt,'home-living':Armchair,lifestyle:Backpack,'personal-accessories':Watch};
export function CategoryShowcase({standalone=false}){
  return <section className={'mm-section mm-home-categories'+(standalone?' mm-category-directory':'')} id="categories" aria-label="Shop by category">
    {!standalone&&<div className="mm-section-head"><h2>Shop by category</h2><Link href="/categories">All categories</Link></div>}
    <div className="mm-category-slider">{[{slug:'hospitality',name:'Hospitality'},...categories].map(c=>{
      const Icon=categoryIcons[c.slug]||Backpack;
      return <Link className="mm-category-tile" key={c.slug} href={c.slug==='hospitality'?'/hospitality':'/categories/'+c.slug}><span className="mm-category-icon" aria-hidden="true"><Icon size={28} strokeWidth={1.65}/></span><span className="mm-category-title">{c.name}</span></Link>;
    })}</div>
  </section>;
}
export function Collection({title,flag}){return <section className="mm-section"><div className="mm-section-head"><h2>{title}</h2><Link href="/products">View all</Link></div><ProductGrid items={products.filter(p=>p[flag]).slice(0,4)}/></section>}
export function PromotionalBanner(){return <section className="mm-promo"><div><p className="mm-kicker">The everyday edit</p><h2>Make room for better essentials.</h2><p>Explore sample home and living products.</p></div><Link href="/categories/home-living" className="mm-button">Discover home</Link></section>}
export function Home(){return <><Hero/><CategoryShowcase/><Collection title="Featured collection" flag="featured"/><Collection title="Trending now" flag="trending"/><PromotionalBanner/><Collection title="New arrivals" flag="newArrival"/><Collection title="Best sellers" flag="bestSeller"/><section className="mm-promo"><div><h2>Stay in the loop</h2><p>Newsletter preview — subscriptions are not enabled in this demonstration.</p></div><Link className="mm-button" href="/products">Keep exploring</Link></section></>}
