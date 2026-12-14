'use client';
import Link from 'next/link';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {CheckCircle,Info,UserRound,MapPin,Truck,Wallet,ShoppingBag,ShieldCheck} from 'lucide-react';
import {money,getProduct} from '../../data/demo-products.mjs';
import {useDemo} from './StoreProvider';
import {Breadcrumbs,EmptyState,ProductGrid,ProductPhoto} from './Products';
export function CartSummary({totals}){return <div className="mm-summary"><h2>Order summary</h2>{[['Subtotal',totals.subtotal],['Demo delivery',totals.delivery],['Discount',-totals.discount],['Total',totals.total]].map(([label,value])=><div className="mm-row mm-line" key={label}><span>{label}</span><strong>{money(value)}</strong></div>)}</div>}
export function Cart(){const {lines,ready,change,remove,totals,coupon,setCoupon}=useDemo();const [code,setCode]=useState(coupon);return <><Breadcrumbs items={[[ 'Shopping bag' ]]}/><h1>Your shopping bag</h1>{!ready?<p role="status">Loading your demo bag…</p>:!lines.length?<EmptyState title="Your bag is empty" body="Explore the catalogue to add demonstration products."/>:<div className="mm-checkout"><div>{lines.map(l=><article className="mm-cart-line" key={l.id+':'+l.variant}><ProductPhoto p={l.product}/><div><Link href={'/products/'+l.product.slug}><strong>{l.product.name}</strong></Link><p>{l.variant||'Standard'} · {money(l.product.price)} each</p><div className="mm-quantity"><button aria-label={'Decrease '+l.product.name} onClick={()=>change(l.id,l.variant,-1)}>−</button><span>{l.qty}</span><button aria-label={'Increase '+l.product.name} onClick={()=>change(l.id,l.variant,1)}>+</button><button onClick={()=>remove(l.id,l.variant)}>Remove</button></div></div><strong>{money(l.product.price*l.qty)}</strong></article>)}<Link href="/products">Continue shopping</Link></div><aside><CartSummary totals={totals}/><form onSubmit={e=>{e.preventDefault();setCoupon(code.trim());}}><label>Demo coupon<input value={code} onChange={e=>setCode(e.target.value)} placeholder="DEMO10"/></label><button className="mm-button mm-secondary">Apply coupon</button>{coupon&&<p role="status">{coupon.toUpperCase()==='DEMO10'?'Demo discount applied.':'This coupon is not valid.'}</p>}</form><Link className="mm-button" href="/checkout">Proceed to checkout</Link></aside></div>}</>}
export function Wishlist(){const {wishlist,ready}=useDemo();const list=wishlist.map(getProduct).filter(Boolean);return <><Breadcrumbs items={[[ 'Wishlist' ]]}/><h1>Your wishlist</h1>{!ready?<p role="status">Loading wishlist…</p>:list.length?<ProductGrid items={list}/>:<EmptyState title="Nothing saved yet" body="Save your favourite products using the heart icon."/>}</>}
export function Checkout(){
  const {lines,totals,ready,placeOrder,count}=useDemo();
  const router=useRouter();
  return <section className="mm-checkout-page">
    <Breadcrumbs items={[[ 'Bag','/cart' ],['Checkout']]}/>
    <div className="mm-checkout-heading"><h1>Checkout</h1><Link href="/cart">Edit cart</Link></div>
    <div className="mm-checkout-demo"><Info size={17} aria-hidden="true"/><p><strong>Demo checkout.</strong> Use fictional details only. No real payment or delivery.</p></div>
    {!ready?<p role="status">Loading bag…</p>:!lines.length?<EmptyState title="No items to check out" body="Add a product before placing a demo order."/>:
      <div className="mm-checkout mm-checkout-layout">
        <form id="mm-checkout-form" className="mm-checkout-fields" autoComplete="off" onSubmit={e=>{e.preventDefault();if(placeOrder())router.push('/order-success');}}>
          <section className="mm-checkout-panel" aria-labelledby="mm-contact-title">
            <div className="mm-checkout-section-head"><span className="mm-checkout-section-icon"><UserRound size={19}/></span><h2 id="mm-contact-title">Contact details</h2></div>
            <div className="mm-checkout-inputs">
              <label>Full name<input required maxLength={80} autoComplete="off" placeholder="Demo Customer"/></label>
              <div className="mm-checkout-field-grid">
                <label>Mobile number<input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} autoComplete="off" placeholder="0000000000"/></label>
                <label>Email address<input required type="email" autoComplete="off" placeholder="demo@example.invalid"/></label>
              </div>
            </div>
          </section>
          <section className="mm-checkout-panel" aria-labelledby="mm-address-title">
            <div className="mm-checkout-section-head"><span className="mm-checkout-section-icon"><MapPin size={19}/></span><h2 id="mm-address-title">Delivery address</h2></div>
            <div className="mm-checkout-inputs">
              <label>Address<textarea required maxLength={120} rows={2} autoComplete="off" placeholder="House no., street or area"/></label>
              <div className="mm-checkout-field-grid">
                <label>City<input required maxLength={60} autoComplete="off" placeholder="City"/></label>
                <label>State<input required maxLength={60} autoComplete="off" placeholder="State"/></label>
                <label>Postal code<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" placeholder="000000"/></label>
                <label>Country<input required defaultValue="India" readOnly aria-readonly="true"/></label>
              </div>
            </div>
          </section>
          <section className="mm-checkout-panel" aria-labelledby="mm-delivery-title">
            <div className="mm-checkout-section-head"><span className="mm-checkout-section-icon"><Truck size={19}/></span><h2 id="mm-delivery-title">Delivery</h2></div>
            <label className="mm-checkout-choice"><input type="radio" name="delivery" defaultChecked/><span><strong>Standard delivery</strong><small>Demo delivery only</small></span><strong>{totals.delivery===0?'Free':money(totals.delivery)}</strong></label>
          </section>
          <section className="mm-checkout-panel" aria-labelledby="mm-payment-title">
            <div className="mm-checkout-section-head"><span className="mm-checkout-section-icon"><Wallet size={19}/></span><h2 id="mm-payment-title">Payment</h2></div>
            <label className="mm-checkout-choice"><input type="radio" name="payment" defaultChecked/><span><strong>Cash on delivery</strong><small>Demo only — no payment collected</small></span></label>
            <label className="mm-checkout-choice mm-checkout-choice-disabled"><input type="radio" name="payment" disabled/><span><strong>Online payment</strong><small>Not available in demo</small></span></label>
          </section>
        </form>
        <aside className="mm-checkout-order" aria-label="Order summary">
          <div className="mm-checkout-section-head"><span className="mm-checkout-section-icon"><ShoppingBag size={19}/></span><h2>Order summary</h2><small>{count} {count===1?'item':'items'}</small></div>
          <div className="mm-checkout-order-list">{lines.map(l=><div className="mm-checkout-order-item" key={l.id+':'+l.variant}><span className="mm-checkout-thumb">{l.product.images.length?<ProductPhoto p={l.product}/>:<ShoppingBag size={20} strokeWidth={1.5}/>}</span><span className="mm-checkout-item-copy"><strong>{l.product.name}</strong><small>Qty: {l.qty}</small></span><strong>{money(l.product.price*l.qty)}</strong></div>)}</div>
          <div className="mm-checkout-totals">{[['Subtotal',totals.subtotal],['Delivery',totals.delivery],['Discount',-totals.discount],['Total',totals.total]].map(([label,value])=><div className={'mm-row'+(label==='Total'?' mm-checkout-total':'')} key={label}><span>{label}</span><strong>{label==='Delivery'&&value===0?'Free':money(value)}</strong></div>)}</div>
          <button className="mm-button mm-checkout-submit" type="submit" form="mm-checkout-form">Place demo order <span>{money(totals.total)}</span></button>
          <p className="mm-checkout-footnote"><ShieldCheck size={15}/> No real transaction will occur.</p>
        </aside>
      </div>}
  </section>;
}
export function OrderSuccess(){const {order}=useDemo();return <div className="mm-confirm"><CheckCircle size={50}/><h1>{order?'Demo order confirmed':'No active demo order'}</h1><p>No real purchase, payment or delivery has been initiated.</p>{order&&<><p>Reference: <strong>{order.reference}</strong></p>{order.lines.map(l=><p key={l.id+':'+l.variant}>{l.product.name} × {l.qty}</p>)}<CartSummary totals={order.totals}/></>}<Link className="mm-button" href="/products">Continue shopping</Link><Link href="/">Return to homepage</Link></div>}
export function Account({login=false}){return <><Breadcrumbs items={[[login?'Demo sign in':'Your account']]}/><h1>{login?'Demo sign in':'Your account'}</h1><p className="mm-warning">Preview only. Real login credentials are not requested or stored.</p>{login?<div className="mm-empty"><h2>Account sign-in preview</h2><p>Authentication is not enabled.</p><Link className="mm-button" href="/account">View demo account</Link></div>:<div className="mm-categories">{[['Profile','Demo customer profile'],['Addresses','No addresses stored'],['Order history','No real orders'],['Wishlist','View saved products']].map(([h,p])=><div className="mm-category" key={h}><h2>{h}</h2><p>{p}</p>{h==='Wishlist'&&<Link href="/wishlist">Open wishlist</Link>}</div>)}<Link href="/login">Sign-in preview</Link></div>}</>}
