'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';
import {ProductCard} from './Products';

export function OfferCarousel({items}){
  const track=useRef(null), section=useRef(null), cooldown=useRef(0);
  const [overflow,setOverflow]=useState(false),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(false);
  useEffect(()=>{
    const el=track.current;
    if(!el)return;
    const update=()=>setOverflow(el.scrollWidth>el.clientWidth+2);
    const observer=new ResizeObserver(update);
    observer.observe(el);
    update();
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion=()=>setReduced(media.matches);
    motion();
    media.addEventListener('change',motion);
    return ()=>{observer.disconnect();media.removeEventListener('change',motion);};
  },[items.length]);
  function move(direction){
    const el=track.current;
    if(!el)return;
    const max=el.scrollWidth-el.clientWidth;
    if(max<=2)return;
    const first=el.firstElementChild;
    const gap=parseFloat(getComputedStyle(el).columnGap)||0;
    const step=(first?.getBoundingClientRect().width||el.clientWidth)+gap;
    let left=el.scrollLeft+direction*step;
    if(direction>0&&el.scrollLeft>=max-3)left=0;
    else if(direction<0&&el.scrollLeft<=3)left=max;
    el.scrollTo({left:Math.max(0,Math.min(max,left)),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  useEffect(()=>{
    if(!overflow||paused||reduced)return;
    const interval=window.setInterval(()=>{
      const el=track.current,area=section.current;
      if(!el||!area||document.hidden||Date.now()<cooldown.current||area.contains(document.activeElement)||area.querySelector('dialog[open]'))return;
      if(window.matchMedia('(hover: hover)').matches&&area.matches(':hover'))return;
      const bounds=area.getBoundingClientRect();
      if(bounds.bottom<=0||bounds.top>=window.innerHeight)return;
      const max=el.scrollWidth-el.clientWidth;
      if(max<=2)return;
      const step=(el.firstElementChild?.getBoundingClientRect().width||el.clientWidth)+(parseFloat(getComputedStyle(el).columnGap)||0);
      el.scrollTo({left:el.scrollLeft>=max-3?0:Math.min(max,el.scrollLeft+step),behavior:'smooth'});
    },3500);
    return ()=>window.clearInterval(interval);
  },[overflow,paused,reduced]);
  if(!items.length)return null;
  const delay=()=>{cooldown.current=Date.now()+8000;};
  return <section ref={section} className="mm-section mm-offers" aria-labelledby="mm-offer-title">
    <div className="mm-section-head mm-offer-head">
      <div><p className="mm-kicker">Special prices</p><h2 id="mm-offer-title">Offers &amp; deals</h2></div>
      <div className="mm-offer-tools"><Link href="/products">View all products</Link>{overflow&&<div className="mm-offer-controls" aria-label="Offer navigation">
        <button type="button" aria-label="Previous offer" onClick={()=>{delay();move(-1);}}><ChevronLeft size={20}/></button>
        {!reduced&&<button type="button" aria-label={paused?'Resume automatic scrolling':'Pause automatic scrolling'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={18}/>:<Pause size={18}/>}</button>}
        <button type="button" aria-label="Next offer" onClick={()=>{delay();move(1);}}><ChevronRight size={20}/></button>
      </div>}</div>
    </div>
    <div ref={track} className="mm-offer-track" role="region" aria-label="Discounted products" tabIndex={0} onPointerDown={delay} onTouchStart={delay} onWheel={delay} onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();delay();move(e.key==='ArrowLeft'?-1:1);}}}>
      {items.map(p=><ProductCard key={p.id} p={p}/>)}
    </div>
  </section>;
}
