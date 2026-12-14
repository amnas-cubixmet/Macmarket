'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {Pause,Play} from 'lucide-react';
import {products,categories} from '../../data/demo-products.mjs';

const offers=categories.flatMap(category=>{
  const discounts=products.filter(p=>p.category===category.slug&&p.stock>0&&p.originalPrice>p.price).map(p=>Math.round(100*(1-p.price/p.originalPrice)));
  return discounts.length?[category.name+' · Up to '+Math.max(...discounts)+'% off']:[];
});
const messages=[...offers,'Demo storefront · No real purchases'];

export function OfferAnnouncement(){
  const [paused,setPaused]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [optIn,setOptIn]=useState(false);
  const viewport=useRef(null),track=useRef(null),group=useRef(null);
  useEffect(()=>{
    const view=viewport.current,rail=track.current,first=group.current;
    if(!view||!rail||!first)return;
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion=()=>setReduced(media.matches);
    const measure=()=>{
      rail.style.setProperty('--mm-ticker-min',view.clientWidth+'px');
      const distance=first.getBoundingClientRect().width;
      if(distance>0)rail.style.setProperty('--mm-ticker-duration',Math.max(12,distance/42)+'s');
    };
    syncMotion();
    measure();
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
    observer?.observe(view);
    observer?.observe(first);
    window.addEventListener('resize',measure);
    if(media.addEventListener)media.addEventListener('change',syncMotion);else media.addListener(syncMotion);
    return ()=>{observer?.disconnect();window.removeEventListener('resize',measure);if(media.removeEventListener)media.removeEventListener('change',syncMotion);else media.removeListener(syncMotion);};
  },[]);
  const stopped=paused||(reduced&&!optIn);
  return <aside className={'mm-announcement'+(optIn?' mm-announcement-opt-in':'')} aria-label="Store offers">
    <Link ref={viewport} href="/products" className="mm-announcement-window" aria-label={'Browse demo offers. '+messages.join('. ')}>
      <div ref={track} className={'mm-announcement-track'+(paused?' mm-announcement-paused':'')+(offers.length?'':' mm-announcement-static')}>
        <div ref={group} className="mm-announcement-group">{messages.map(message=><span key={message}>{message}</span>)}</div>
        {offers.length>0&&<div className="mm-announcement-group mm-announcement-copy" aria-hidden="true">{messages.map(message=><span key={message}>{message}</span>)}</div>}
      </div>
    </Link>
    {offers.length>0&&<button type="button" className="mm-announcement-toggle" aria-label={stopped?'Resume offers':'Pause offers'} onClick={()=>{if(reduced&&!optIn){setOptIn(true);setPaused(false);}else setPaused(v=>!v);}}>{stopped?<Play size={15}/>:<Pause size={15}/>}</button>}
  </aside>;
}
