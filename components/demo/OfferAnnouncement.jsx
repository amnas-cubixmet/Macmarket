'use client';
import Link from 'next/link';
import {useEffect,useRef} from 'react';
import {products,categories} from '../../data/demo-products.mjs';

const offers=categories.flatMap(category=>{
  const discounts=products.filter(p=>p.category===category.slug&&p.stock>0&&p.originalPrice>p.price).map(p=>Math.round(100*(1-p.price/p.originalPrice)));
  return discounts.length?[category.name+' · Up to '+Math.max(...discounts)+'% off']:[];
});
const messages=[...offers,'Demo storefront · No real purchases'];

export function OfferAnnouncement(){
  const viewport=useRef(null),track=useRef(null),group=useRef(null);
  useEffect(()=>{
    const view=viewport.current,rail=track.current,first=group.current;
    if(!view||!rail||!first)return;
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const measure=()=>{
      rail.style.setProperty('--mm-ticker-min',view.clientWidth+'px');
      const distance=first.getBoundingClientRect().width;
      if(distance>0)rail.style.setProperty('--mm-ticker-duration',Math.max(12,distance/42)+'s');
    };
    const sync=()=>{
      window.cancelAnimationFrame(frame);
      frame=window.requestAnimationFrame(measure);
    };
    sync();
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
    observer?.observe(view);
    observer?.observe(first);
    window.addEventListener('resize',measure);
    window.addEventListener('pageshow',sync);
    document.addEventListener('visibilitychange',sync);
    if(media.addEventListener)media.addEventListener('change',sync);else media.addListener(sync);
    return ()=>{observer?.disconnect();window.cancelAnimationFrame(frame);window.removeEventListener('resize',measure);window.removeEventListener('pageshow',sync);document.removeEventListener('visibilitychange',sync);if(media.removeEventListener)media.removeEventListener('change',sync);else media.removeListener(sync);};
  },[]);
  return <aside className="mm-announcement" aria-label="Store offers">
    <Link ref={viewport} href="/products" className="mm-announcement-window" aria-label={'Browse demo offers. '+messages.join('. ')}>
      <div ref={track} className={'mm-announcement-track'+(offers.length?'':' mm-announcement-static')}>
        <div ref={group} className="mm-announcement-group">{messages.map(message=><span key={message}>{message}</span>)}</div>
        {offers.length>0&&<div className="mm-announcement-group mm-announcement-copy" aria-hidden="true">{messages.map(message=><span key={message}>{message}</span>)}</div>}
      </div>
    </Link>
  </aside>;
}
