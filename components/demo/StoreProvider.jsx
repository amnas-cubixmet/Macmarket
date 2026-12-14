'use client';
import {createContext,useContext,useEffect,useState,useCallback,useRef} from 'react';
import {getProduct,cartTotals} from '../../data/demo-products.mjs';
const Context=createContext(null);
const key='macmarket-demo-v1';
const lineKey=(id,variant)=>id+':'+(variant||'');
function limit(p,variant){return p.variants.length?(p.variants.find(v=>v.id===variant)?.stock||0):p.stock;}
export function DemoProvider({children}){
 const [items,setItems]=useState([]),[wishlist,setWishlist]=useState([]),[recent,setRecent]=useState([]),[ready,setReady]=useState(false),[drawer,setDrawer]=useState(false),[coupon,setCoupon]=useState(''),[order,setOrder]=useState(null),[notice,updateNotice]=useState('');
 const noticeTimer=useRef(null);
 const setNotice=useCallback(message=>{clearTimeout(noticeTimer.current);updateNotice(message);if(message)noticeTimer.current=setTimeout(()=>{updateNotice('');noticeTimer.current=null;},3500);},[]);
 useEffect(()=>()=>clearTimeout(noticeTimer.current),[]);
 useEffect(()=>{const timer=setTimeout(()=>{try{const saved=JSON.parse(localStorage.getItem(key)||'{}'); if(Array.isArray(saved.items))setItems(saved.items.filter(l=>l&&getProduct(l.id)&&Number.isInteger(l.qty)&&l.qty>0).map(l=>({...l,qty:Math.min(l.qty,limit(getProduct(l.id),l.variant))})).filter(l=>l.qty>0));if(Array.isArray(saved.wishlist))setWishlist([...new Set(saved.wishlist.filter(id=>getProduct(id)))]);if(Array.isArray(saved.recent))setRecent([...new Set(saved.recent.filter(id=>getProduct(id)))].slice(0,8));}catch{}setReady(true);},0);return()=>clearTimeout(timer);},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem(key,JSON.stringify({items,wishlist,recent}));}catch{}},[items,wishlist,recent,ready]);
 const markViewed=useCallback(id=>setRecent(prev=>[id,...prev.filter(x=>x!==id)].slice(0,8)),[]);
 function change(id,variant,delta){const p=getProduct(id);if(!p||!ready)return;const max=limit(p,variant);setItems(prev=>{const k=lineKey(id,variant);const existing=prev.find(x=>lineKey(x.id,x.variant)===k);const qty=Math.max(0,Math.min(max,(existing?.qty||0)+delta));return [...prev.filter(x=>lineKey(x.id,x.variant)!==k),...(qty?[{id,variant,qty}]:[])];});if(delta>0&&max)setNotice(p.name+' added to your bag.');}
 function remove(id,variant){setItems(prev=>prev.filter(x=>lineKey(x.id,x.variant)!==lineKey(id,variant)));}
 function toggle(id){if(ready)setWishlist(prev=>prev.includes(id)?prev.filter(x=>x!==id):[id,...prev]);}
 const lines=items.map(l=>({...l,product:getProduct(l.id)})).filter(l=>l.product);
 const totals=cartTotals(lines,coupon);
 function placeOrder(){if(!lines.length||!ready)return false;setOrder({reference:'DEMO-'+crypto.randomUUID().slice(0,8).toUpperCase(),lines,totals});setItems([]);setCoupon('');return true;}
 return <Context.Provider value={{ready,lines,wishlist,recent,markViewed,change,remove,toggle,drawer,setDrawer,coupon,setCoupon,totals,order,placeOrder,notice,setNotice,count:lines.reduce((n,l)=>n+l.qty,0)}}>{children}</Context.Provider>;
}
export function useDemo(){const store=useContext(Context);if(!store)throw new Error('Missing demo provider');return store;}
