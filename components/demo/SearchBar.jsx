'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useId,useRef,useState} from 'react';
import {Search,ShoppingBag} from 'lucide-react';
import {filterProducts,money} from '../../data/demo-products.mjs';
import {ProductPhoto} from './Products';

export function SearchBar(){
  const router=useRouter();
  const [query,setQuery]=useState('');
  const [open,setOpen]=useState(false);
  const root=useRef(null),input=useRef(null),panel=useRef(null);
  const id=useId();
  const items=filterProducts({q:query});
  useEffect(()=>{
    if(!open)return;
    const outside=e=>{if(!root.current?.contains(e.target))setOpen(false);};
    const resize=()=>{
      const element=root.current;
      if(!element)return;
      const vv=window.visualViewport;
      const bottom=vv?vv.height+vv.offsetTop:window.innerHeight;
      const available=bottom-element.getBoundingClientRect().bottom-12;
      element.style.setProperty('--mm-search-space',Math.max(112,Math.min(420,available))+'px');
    };
    resize();
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    window.addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    window.visualViewport?.addEventListener('scroll',resize);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);window.removeEventListener('resize',resize);window.visualViewport?.removeEventListener('resize',resize);window.visualViewport?.removeEventListener('scroll',resize);};
  },[open]);
  function openProduct(e,href){
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();
    router.push(href);
    input.current?.blur();
    setOpen(false);
    setQuery('');
  }
  function handleKeys(e){
    if(e.key==='Escape'){
      e.preventDefault();
      input.current?.focus();
      setOpen(false);
      return;
    }
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    if(!open){setOpen(true);return;}
    const links=Array.from(panel.current?.querySelectorAll('a')||[]);
    if(!links.length)return;
    const index=links.indexOf(document.activeElement);
    if(index<0&&e.key==='ArrowUp')return;
    e.preventDefault();
    if(e.key==='ArrowUp'&&index===0)input.current?.focus();
    else links[Math.max(0,Math.min(links.length-1,index+(e.key==='ArrowDown'?1:-1)))]?.focus();
  }
  return <div ref={root} className="mm-search-shell" onKeyDown={handleKeys}>
    <form className="mm-search" action="/search" role="search" onSubmit={()=>setOpen(false)}>
      <input ref={input} name="q" type="search" aria-label="Search products" aria-expanded={open} aria-controls={open?id:undefined} aria-autocomplete="none" role="combobox" placeholder="Search products, brands and more" maxLength={80} autoComplete="off" enterKeyHint="search" value={query} onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} onChange={e=>{setQuery(e.target.value);setOpen(true);}}/>
      <button type="submit" aria-label="Submit search"><Search size={20}/></button>
    </form>
    {open&&<section id={id} ref={panel} className="mm-search-panel" aria-label="Product suggestions">
      <div className="mm-search-panel-head"><strong>{query.trim()?'Search results':'Products'}</strong><small>{items.length} {items.length===1?'product':'products'}</small></div>
      <div className="mm-search-results" role="group" aria-label="Products">
        {items.length?items.map(p=><Link key={p.id} href={'/products/'+p.slug} className="mm-search-result" onClick={e=>openProduct(e,'/products/'+p.slug)}>
          <span className="mm-search-thumb">{p.images.length?<ProductPhoto p={p}/>:<ShoppingBag size={20} strokeWidth={1.5} aria-hidden="true"/>}</span>
          <span className="mm-search-result-copy"><strong>{p.name}</strong><small>{money(p.price)}</small></span>
        </Link>):<p className="mm-search-empty">No matching products. Try another search.</p>}
      </div>
      <Link className="mm-search-all" href={query.trim()?'/search?q='+encodeURIComponent(query.trim()):'/products'} onClick={()=>setOpen(false)}>{query.trim()?'View all results':'View all products'}</Link>
    </section>}
  </div>;
}
