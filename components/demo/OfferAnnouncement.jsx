'use client';
import Link from 'next/link';
import {useState} from 'react';
import {Pause,Play} from 'lucide-react';
import {products,categories} from '../../data/demo-products.mjs';

const offers=categories.flatMap(category=>{
  const discounts=products.filter(p=>p.category===category.slug&&p.stock>0&&p.originalPrice>p.price).map(p=>Math.round(100*(1-p.price/p.originalPrice)));
  return discounts.length?[category.name+' · Up to '+Math.max(...discounts)+'% off']:[];
});
const messages=[...offers,'Demo storefront · No real purchases'];

export function OfferAnnouncement(){
  const [paused,setPaused]=useState(false);
  return <aside className="mm-announcement" aria-label="Store offers">
    <Link href="/products" className="mm-announcement-window" aria-label={'Browse demo offers. '+messages.join('. ')}>
      <div className={'mm-announcement-track'+(paused?' mm-announcement-paused':'')}>
        <div className="mm-announcement-group">{messages.map(message=><span key={message}>{message}</span>)}</div>
        {offers.length>0&&<div className="mm-announcement-group mm-announcement-copy" aria-hidden="true">{messages.map(message=><span key={message}>{message}</span>)}</div>}
      </div>
    </Link>
    {offers.length>0&&<button type="button" className="mm-announcement-toggle" aria-label={paused?'Resume offers':'Pause offers'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
  </aside>;
}
