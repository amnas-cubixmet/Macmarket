'use client';
import Image from 'next/image';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {Heart,ShoppingCart,ImageOff,X,SlidersHorizontal,Building2} from 'lucide-react';
import {products,categories,brands,getCategory,money} from '../../data/demo-products.mjs';
import {useDemo} from './StoreProvider';
export function Breadcrumbs({items=[]}){return <nav className="mm-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link>{items.map(([label,href])=><span key={label}> / {href?<Link href={href}>{label}</Link>:label}</span>)}</nav>}
export function EmptyState({title,body,href='/products',action='Explore products'}){return <div className="mm-empty"><h2>{title}</h2><p>{body}</p><Link className="mm-button" href={href}>{action}</Link></div>}
export function ProductPhoto({p,index=0,priority=false}){return p.images[index]?<Image src={p.images[index]} alt={p.name} width={640} height={640} priority={priority} sizes="(max-width:600px) 45vw, 300px" className="mm-photo"/>:null;}
export function ProductActions({p}){const {change,toggle,wishlist,ready}=useDemo();const [variant,setVariant]=useState(p.variants[0]?.id||''),[qty,setQty]=useState(1);const stock=p.variants.length?p.variants.find(v=>v.id===variant)?.stock||0:p.stock;return <div className="mm-actions">{p.variants.length>0&&<label>Option<select value={variant} onChange={e=>{setVariant(e.target.value);setQty(1);}}>{p.variants.map(v=><option key={v.id} value={v.id} disabled={!v.stock}>{v.label}</option>)}</select></label>}<p>{stock?'Available in demo catalogue':'Unavailable in demo catalogue'}</p><div className="mm-row"><label>Quantity<select value={qty} onChange={e=>setQty(Number(e.target.value))}>{Array.from({length:Math.max(1,Math.min(stock,12))},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><button className="mm-button" disabled={!ready||!stock} onClick={()=>change(p.id,variant,qty)}>Add to bag</button><button aria-label="Toggle wishlist" aria-pressed={wishlist.includes(p.id)} disabled={!ready} onClick={()=>toggle(p.id)}><Heart fill={wishlist.includes(p.id)?'currentColor':'none'} size={20}/></button></div>{ready&&stock>0&&<Link className="mm-button mm-secondary" href="/checkout" onClick={()=>change(p.id,variant,qty)}>Buy now (demo)</Link>}</div>}
export function ProductCard({p}){
  const {toggle,wishlist,change,ready}=useDemo();
  const href='/products/'+p.slug;
  const discount=p.originalPrice>p.price?Math.round(100*(1-p.price/p.originalPrice)):0;
  const saved=wishlist.includes(p.id);
  return <article className="mm-product">
    <div className="mm-card-media">
      <Link href={href} className="mm-card-photo-link" aria-label={'View '+p.name}>
        {p.images.length?<ProductPhoto p={p}/>:<span className="mm-card-no-photo"><ImageOff size={30} strokeWidth={1.4} aria-hidden="true"/><small>Image unavailable</small></span>}
      </Link>
      {discount>0&&<span className="mm-card-discount">−{discount}%</span>}
      <button type="button" className="mm-icon mm-card-heart" aria-label={'Wishlist '+p.name} aria-pressed={saved} disabled={!ready} onClick={()=>toggle(p.id)}><Heart size={19} fill={saved?'currentColor':'none'}/></button>
      {p.images.length>0&&<span className="mm-card-photo-note">Demo photo</span>}
    </div>
    <div className="mm-product-body">
      <small className="mm-card-brand">{p.brand}</small>
      <h3><Link href={href} title={p.name}>{p.name}</Link></h3>
      <div className="mm-price mm-card-price"><strong>{money(p.price)}</strong>{discount>0&&<del>{money(p.originalPrice)}</del>}</div>
      <div className="mm-card-actions">
        <Link className="mm-button mm-card-view" href={href} aria-label={'View details for '+p.name}>View</Link>
        {p.variants.length?<Link className="mm-card-cart" href={href} aria-label={'Choose options for '+p.name} title="Choose options"><ShoppingCart size={20} aria-hidden="true"/></Link>:<button type="button" className="mm-card-cart" disabled={!ready||!p.stock} aria-label={p.stock?'Add to cart '+p.name:p.name+' unavailable'} title={p.stock?'Add to cart':'Unavailable'} onClick={()=>change(p.id,'',1)}><ShoppingCart size={20} aria-hidden="true"/></button>}
      </div>
    </div>
  </article>;
}
export function ProductGrid({items}){return <div className="mm-products">{items.map(p=><ProductCard key={p.id} p={p}/>)}</div>}
export function ProductGallery({p}){const [index,setIndex]=useState(0);const ref=useRef(null);const angles=['Front','Side','Back','Detail','In use'];return <div className="mm-stay-gallery"><div className="mm-stay-main-photo">{p.images[index]?<button className="mm-image-button" onClick={()=>ref.current.showModal()} aria-label="Zoom product image"><ProductPhoto p={p} index={index} priority/></button>:<span className="mm-stay-placeholder"><ImageOff size={32}/> Photo not supplied</span>}</div><div className="mm-stay-thumbs">{angles.map((angle,i)=>p.images[i]?<button key={i} aria-label={angle+' photo'} aria-pressed={i===index} onClick={()=>setIndex(i)}><ProductPhoto p={p} index={i}/></button>:<a key={i} href={'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(p.name+' '+angle+' product photo')} target="_blank" rel="noreferrer" aria-label={'Find '+angle+' reference image'}><span className="mm-stay-placeholder"><ImageOff size={18}/><small>{angle}</small></span></a>)}</div><p className="mm-muted">Missing photo slots link to reference searches; not actual product photos.</p><dialog className="mm-dialog" ref={ref} aria-label="Product image zoom"><button onClick={()=>ref.current.close()}>Close image</button><ProductPhoto p={p} index={index}/></dialog></div>;}
export function ProductDetail({p}){const {markViewed,recent}=useDemo();useEffect(()=>markViewed(p.id),[p.id,markViewed]);const related=products.filter(x=>x.category===p.category&&x.id!==p.id).slice(0,4);return <><Breadcrumbs items={[[getCategory(p.category).name,'/categories/'+p.category],[p.name]]}/><div className="mm-detail"><ProductGallery p={p}/><div><p className="mm-kicker">{p.brand}</p><h1>{p.name}</h1><div className="mm-price"><strong>{money(p.price)}</strong><del>{money(p.originalPrice)}</del></div><p>{p.summary}</p><div className="mm-stay-amenities"><span>Warranty: not specified (demo)</span><span>Usage: {p.specifications.Features}</span></div>{p.images.length>0&&<p className="mm-muted">Representative demo photo. <a href="/images/products/credits.txt">Photo credits and licenses</a>.</p>}<ProductActions p={p}/><p className="mm-muted">Demo delivery only. No actual goods will be dispatched.</p></div></div><section className="mm-section"><h2>Product details</h2><p>{p.description}</p><dl>{Object.entries(p.specifications).map(([k,v])=><div className="mm-row mm-line" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>{related.length>0&&<section className="mm-section"><h2>Related products</h2><ProductGrid items={related}/></section>}{recent.some(id=>id!==p.id)&&<section className="mm-section"><h2>Recently viewed</h2><ProductGrid items={recent.filter(id=>id!==p.id).map(id=>products.find(x=>x.id===id)).filter(Boolean)}/></section>}</>}
const sortOptions=[['','Featured'],['low','Price: low to high'],['high','Price: high to low'],['new','New arrivals'],['best','Best sellers']];
function catalogueUrl(action,query,changes={}){
  const params=new URLSearchParams();
  for(const [key,value] of Object.entries({...query,...changes})){
    if(value&&['q','category','brand','min','max','available','sort'].includes(key))params.set(key,String(value));
  }
  const suffix=params.toString();
  return action+(suffix?'?'+suffix:'');
}
function CatalogueFilters({query,category,action,onSubmit}){
  return <form className="mm-catalogue-filter-form" action={action} method="get" onSubmit={onSubmit}>
    <label>Search<input name="q" defaultValue={query.q||''} placeholder="Search products" maxLength={80}/></label>
    {!category&&<label>Category<select name="category" defaultValue={query.category||''}><option value="">All categories</option>{action==='/products'&&<option value="hospitality">Hospitality</option>}{categories.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>}
    <label>Brand<select name="brand" defaultValue={query.brand||''}><option value="">All brands</option>{brands.map(b=><option key={b} value={b}>{b}</option>)}</select></label>
    <fieldset className="mm-filter-price"><legend>Price range (₹)</legend><div><label>Min<input name="min" type="number" min="0" inputMode="numeric" placeholder="0" defaultValue={query.min||''}/></label><label>Max<input name="max" type="number" min="0" inputMode="numeric" placeholder="Any" defaultValue={query.max||''}/></label></div></fieldset>
    <label className="mm-checkbox"><input name="available" type="checkbox" value="1" defaultChecked={Boolean(query.available)}/> In stock only</label>
    {query.sort&&<input type="hidden" name="sort" value={query.sort}/>}
    <div className="mm-filter-actions"><button className="mm-button" type="submit">Apply filters</button><Link href={action} className="mm-filter-clear">Clear all</Link></div>
  </form>;
}
export function CatalogueCategoryNav({query={}}){
  return <nav className="mm-catalogue-categories" aria-label="Filter by category">
    <Link href={catalogueUrl('/products',query,{category:''})} aria-current={!query.category?'true':undefined}>All</Link>
    <Link className="mm-hospitality-category" href="/products?category=hospitality" aria-current={query.category==='hospitality'?'true':undefined}><Building2 size={16} aria-hidden="true"/> Hospitality</Link>
    {categories.map(c=><Link key={c.slug} href={catalogueUrl('/products',query,{category:c.slug})} aria-current={query.category===c.slug?'true':undefined}>{c.name}</Link>)}
  </nav>;
}
export function Catalogue({items,query={},category,action='/products',title='Shop all products'}){
  const router=useRouter();
  const filterRef=useRef(null);
  const [pagination,setPagination]=useState({key:'',count:12});
  const queryKey=JSON.stringify(query);
  const visible=pagination.key===queryKey?pagination.count:12;
  const filters=[['q',query.q],['category',!category&&query.category?getCategory(query.category)?.name:null],['brand',query.brand],['min',query.min?'Min ₹'+query.min:null],['max',query.max?'Max ₹'+query.max:null],['available',query.available?'In stock':null]].filter(([,label])=>label);
  const heading=title==='Shop all products'?'All products':title;
  const closeFilters=()=>filterRef.current?.close();
  return <section className="mm-catalogue-page">
    <Breadcrumbs items={[[heading]]}/>
    <div className="mm-catalogue-heading"><div><h1>{heading}</h1>{category&&<p>{category.description}</p>}</div></div>
    {!category&&action==='/products'&&<CatalogueCategoryNav query={query}/>}
    <div className="mm-catalogue-toolbar">
      <span className="mm-results-count">{items.length} {items.length===1?'product':'products'}</span>
      <div className="mm-catalogue-controls">
        <button type="button" className="mm-mobile-filter-button" onClick={()=>filterRef.current?.showModal()}><SlidersHorizontal size={17}/> Filters{filters.length>0&&<span className="mm-filter-count">{filters.length}</span>}</button>
        <label className="mm-sort-control"><span className="mm-sort-label">Sort by</span><select aria-label="Sort products" value={query.sort||''} onChange={e=>router.push(catalogueUrl(action,query,{sort:e.target.value}))}>{sortOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      </div>
    </div>
    {filters.length>0&&<div className="mm-active-filters" aria-label="Applied filters">{filters.map(([key,label])=><Link key={key} href={catalogueUrl(action,query,{[key]:''})} aria-label={'Remove filter '+label}>{label}<X size={13}/></Link>)}<Link className="mm-clear-filters" href={action}>Clear all</Link></div>}
    <div className="mm-catalogue">
      <aside className="mm-desktop-filters" aria-label="Product filters"><div className="mm-filter"><h2>Filters</h2><CatalogueFilters key={queryKey} query={query} category={category} action={action}/></div></aside>
      <div className="mm-catalogue-results">{items.length?<><ProductGrid items={items.slice(0,visible)}/><div className="mm-catalogue-pagination"><p>Showing {Math.min(visible,items.length)} of {items.length} products</p>{visible<items.length&&<button type="button" className="mm-button mm-secondary mm-load" onClick={()=>setPagination({key:queryKey,count:visible+12})}>Load more products</button>}</div></>:<EmptyState title="No matching products" body="Try a different keyword or clear your filters." href={action} action="Clear filters"/>}</div>
    </div>
    <dialog ref={filterRef} className="mm-mobile-filter-dialog" aria-labelledby="mm-mobile-filter-title" onClick={e=>{if(e.target===e.currentTarget)closeFilters();}}>
      <div className="mm-mobile-filter-inner"><div className="mm-mobile-filter-head"><h2 id="mm-mobile-filter-title">Filters</h2><button type="button" className="mm-drawer-close" aria-label="Close filters" onClick={closeFilters}><X size={21}/></button></div><CatalogueFilters key={queryKey} query={query} category={category} action={action} onSubmit={closeFilters}/></div>
    </dialog>
  </section>;
}
