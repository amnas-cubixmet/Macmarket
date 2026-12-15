'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef} from 'react';
import {Heart,ShoppingBag,User,House,LayoutGrid,X,Check} from 'lucide-react';
import {categories,money} from '../../data/demo-products.mjs';
import {useDemo} from './StoreProvider';
import {OfferAnnouncement} from './OfferAnnouncement';
import {ProductPhoto} from './Products';
import {SearchBar} from './SearchBar';
export function Header(){const {count,wishlist,setDrawer}=useDemo();return <><OfferAnnouncement/><header className="mm-header"><div className="mm-wrap mm-header-main"><Link className="mm-brand" href="/">MACMARKET</Link><SearchBar/><div className="mm-header-icons"><Link aria-label="Account" href="/account"><User size={21}/></Link><Link aria-label={'Wishlist, '+wishlist.length+' items'} href="/wishlist"><Heart size={21}/><small>{wishlist.length}</small></Link><button type="button" className="mm-icon mm-header-cart" aria-label={'Open shopping bag, '+count+' items'} onClick={()=>setDrawer(true)}><ShoppingBag size={23} strokeWidth={1.8} aria-hidden="true"/>{count>0&&<span className="mm-header-cart-count" aria-hidden="true">{count>99?'99+':count}</span>}</button></div></div><nav className="mm-wrap mm-links" aria-label="Store categories"><Link href="/products">Shop all</Link><Link href="/hospitality">Hospitality</Link>{categories.map(c=><Link key={c.slug} href={'/categories/'+c.slug}>{c.name}</Link>)}</nav></header></>}
export function Footer(){
  return <footer className="mm-footer">
    <div className="mm-wrap">
      <div className="mm-footer-grid">
        <div className="mm-footer-intro">
          <Link className="mm-brand" href="/">MACMARKET</Link>
          <p>Discover everyday essentials, technology, fashion and home living in one place.</p>
          <Link className="mm-footer-shop" href="/products">Explore products</Link>
        </div>
        <nav className="mm-footer-links" aria-label="Explore">
          <h2>Explore</h2>
          <Link href="/products">All products</Link>
          <Link href="/categories">Categories</Link><Link href="/hospitality">Hotels & resorts</Link><Link href="/hospitality/manage">List a property</Link>
          <Link href="/wishlist">Wishlist</Link>
          <Link href="/cart">Shopping bag</Link>
        </nav>
        <nav className="mm-footer-links" aria-label="Information">
          <h2>Information</h2>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact us</Link>
          <Link href="/account">My account</Link>
        </nav>
      </div>
      <div className="mm-footer-bottom">
        <small>© MACMARKET. All rights reserved.</small>
        <small className="mm-footer-demo">Demo storefront · No real purchases</small>
      </div>
    </div>
  </footer>;
}
export function MobileNav(){
  const {count,wishlist}=useDemo();
  const pathname=usePathname();
  const links=[[House,'Home','/'],[LayoutGrid,'Products','/products'],[Heart,'Wishlist ('+wishlist.length+')','/wishlist'],[ShoppingBag,'Cart ('+count+')','/cart']];
  return <nav className="mm-bottom" aria-label="Mobile navigation">{links.map(([Icon,label,href])=>{
    const exact=pathname===href;
    const active=exact||(href!=='/'&&pathname?.startsWith(href+'/'))||(href==='/cart'&&['/checkout','/order-success'].includes(pathname))||(href==='/products'&&(pathname==='/categories'||pathname?.startsWith('/categories/')||pathname==='/search'||pathname?.startsWith('/search/')||pathname==='/hospitality'||pathname?.startsWith('/hospitality/')));
    return <Link key={href} href={href} className={active?'mm-nav-active':undefined} aria-current={active?(exact?'page':'location'):undefined}><span className="mm-bottom-icon"><Icon size={20} strokeWidth={active?2.4:1.8}/></span><span className="mm-bottom-label">{label}</span></Link>;
  })}</nav>;
}
export function CartDrawer(){
  const {drawer,setDrawer,lines,totals,count,change,remove}=useDemo();
  const ref=useRef(null),heading=useRef(null);
  const empty=lines.length===0;
  useEffect(()=>{
    const el=ref.current;
    if(!el)return;
    if(drawer&&!el.open){
      el.showModal();
      heading.current?.focus({preventScroll:true});
    }else if(!drawer&&el.open)el.close();
    if(!drawer)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=previous;};
  },[drawer]);
  const close=()=>setDrawer(false);
  return <dialog ref={ref} className={'mm-drawer'+(empty?' mm-drawer-empty':'')} aria-labelledby="mm-drawer-title" onClose={close} onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div className="mm-drawer-inner">
      <div className="mm-drawer-head">
        <div><h2 ref={heading} tabIndex={-1} id="mm-drawer-title">Your bag</h2><p>{count} {count===1?'item':'items'}</p></div>
        <button type="button" className="mm-drawer-close" aria-label="Close bag" onClick={close}><X size={22}/></button>
      </div>
      {empty?<div className="mm-drawer-empty-state">
        <div className="mm-drawer-empty-icon"><ShoppingBag size={34} strokeWidth={1.5}/></div>
        <h3>Your bag is empty</h3>
        <p>Explore the collection and add something you love.</p>
        <Link href="/products" className="mm-button" onClick={close}>Continue shopping</Link>
      </div>:<>
        <div className="mm-drawer-list">
          {lines.map(l=>{
            const variant=l.product.variants.find(v=>v.id===l.variant);
            const stock=variant?variant.stock:l.product.stock;
            return <article className="mm-drawer-item" key={l.id+':'+l.variant}>
              <Link href={'/products/'+l.product.slug} onClick={close} className="mm-drawer-thumb" aria-label={l.product.name}>{l.product.images.length?<ProductPhoto p={l.product}/>:<ShoppingBag size={24} strokeWidth={1.5} aria-hidden="true"/>}</Link>
              <div className="mm-drawer-item-info">
                <Link href={'/products/'+l.product.slug} onClick={close} className="mm-drawer-name">{l.product.name}</Link>
                {variant&&<small>{variant.label}</small>}
                <strong>{money(l.product.price*l.qty)}</strong>
                <div className="mm-drawer-item-actions">
                  <div className="mm-drawer-stepper" aria-label={'Quantity for '+l.product.name}>
                    <button type="button" aria-label={'Decrease '+l.product.name} disabled={l.qty<=1} onClick={()=>change(l.id,l.variant,-1)}>−</button>
                    <span>{l.qty}</span>
                    <button type="button" aria-label={'Increase '+l.product.name} disabled={l.qty>=stock} onClick={()=>change(l.id,l.variant,1)}>+</button>
                  </div>
                  <button className="mm-drawer-remove" type="button" aria-label={'Remove '+l.product.name} onClick={()=>remove(l.id,l.variant)}>Remove</button>
                </div>
              </div>
            </article>;
          })}
        </div>
        <div className="mm-drawer-summary">
          <div className="mm-row"><strong>Subtotal</strong><strong>{money(totals.subtotal)}</strong></div>
          <p>Delivery and discounts calculated at checkout.</p>
          <Link className="mm-button" href="/checkout" onClick={close}>Checkout (demo)</Link>
          <Link className="mm-button mm-secondary" href="/cart" onClick={close}>View bag</Link>
        </div>
      </>}
    </div>
  </dialog>;
}
export function DemoShell({children}){const {notice,setNotice}=useDemo();return <div className="mm"><a className="mm-skip" href="#mm-main">Skip to content</a><Header/><main id="mm-main" className="mm-wrap mm-main">{children}</main><Footer/><MobileNav/><CartDrawer/><div className="mm-toast-region" role="status" aria-live="polite" aria-atomic="true">{notice&&<div className="mm-toast"><span className="mm-toast-icon" aria-hidden="true"><Check size={19} strokeWidth={2.5}/></span><div className="mm-toast-copy">{notice.endsWith(' added to your bag.')?<><strong>Added to cart</strong><span>{notice.slice(0,-' added to your bag.'.length)}</span></>:<strong>{notice}</strong>}</div><button type="button" aria-label="Dismiss notification" onClick={()=>setNotice('')}><X size={18}/></button></div>}</div></div>}
