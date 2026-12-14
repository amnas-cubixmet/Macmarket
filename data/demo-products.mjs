// Fictional catalogue. No database, API, remote image URL or real inventory.
export const categories = [
  {slug:'electronics',name:'Electronics',description:'Audio, smart devices and everyday technology.'},
  {slug:'mobile-accessories',name:'Mobile Accessories',description:'Power and protection for your devices.'},
  {slug:'fashion',name:'Fashion',description:'Everyday essentials and contemporary style.'},
  {slug:'home-living',name:'Home & Living',description:'Considered pieces for the spaces you love.'},
  {slug:'lifestyle',name:'Lifestyle',description:'Practical essentials for life on the move.'},
  {slug:'personal-accessories',name:'Personal Accessories',description:'Small details with a lasting impression.'}
];
const rows = [
['studio-wireless-headphones','Studio wireless headphones','electronics','Studio',2499,3499,'Over-ear wireless audio with cushioned earcups.','Bluetooth; USB-C charging'],
['air-wireless-earbuds','Air wireless earbuds','electronics','Studio',1499,1999,'Compact earbuds with a pocket-sized charging case.','Wireless stereo; charging case'],
['active-smartwatch','Active smartwatch','electronics','Pulse',2999,3999,'A slim everyday watch with a digital display.','Touch display; adjustable strap'],
['pocket-bluetooth-speaker','Pocket Bluetooth speaker','electronics','Studio',1199,1599,'Portable sound in a compact enclosure.','Bluetooth; rechargeable'],
['gaming-headset','Gaming headset','electronics','Arc',1899,2499,'Over-ear gaming audio with an adjustable microphone.','Wired; adjustable headband'],
['mechanical-keyboard','Mechanical keyboard','electronics','Arc',2999,3499,'Compact keyboard with tactile mechanical keys.','USB connection; tactile switches'],
['usb-c-charger','USB-C wall charger','mobile-accessories','Core',699,999,'A compact charger for compatible USB-C devices.','USB-C port; wall adapter'],
['power-bank','Portable power bank','mobile-accessories','Core',1399,1799,'Backup power for everyday travel.','USB-C; 10000 mAh sample capacity'],
['phone-case','Protective smartphone case','mobile-accessories','Core',499,699,'Slim protective case with raised edges.','Flexible polymer; model-specific'],
['laptop-sleeve','Minimal laptop sleeve','mobile-accessories','Core',899,1199,'A padded sleeve for daily commutes.','Padded fabric; zip closure'],
['casual-sneakers','Everyday casual sneakers','fashion','Form',1999,2499,'Clean casual sneakers for daily styling.','Textile upper; rubber sole'],
['cotton-tee','Essential cotton T-shirt','fashion','Form',699,899,'A classic crew-neck casual tee.','Cotton fabric; regular fit'],
['canvas-backpack','Canvas travel backpack','fashion','Form',1599,1999,'A versatile backpack for work and travel.','Canvas fabric; zip compartments'],
['city-handbag','City structured handbag','fashion','Form',1899,2499,'A structured bag with a clean silhouette.','Synthetic leather; carry handles'],
['desk-lamp','Modern desk lamp','home-living','Habitat',1299,1699,'A simple desk light for a focused workspace.','Adjustable head; LED'],
['accent-chair','Modern accent chair','home-living','Habitat',5999,7499,'A comfortable chair for a reading corner.','Upholstered seat; wood-style legs'],
['ceramic-mug','Ceramic coffee mug','home-living','Habitat',399,499,'A minimalist mug for everyday coffee.','Ceramic; 300 ml'],
['decorative-vase','Sculptural decorative vase','home-living','Habitat',899,1199,'A sculptural decorative piece for shelves.','Ceramic; matte finish'],
['woven-cushion','Woven cushion','home-living','Habitat',599,799,'A soft cushion with a woven texture.','Textile cover; 40 cm square'],
['water-bottle','Daily reusable water bottle','lifestyle','Everyday',799,999,'A reusable bottle for travel and work.','Stainless steel; 500 ml'],
['portable-fan','Mini portable fan','lifestyle','Everyday',999,1299,'A compact rechargeable personal fan.','USB charging; handheld'],
['classic-sunglasses','Classic sunglasses','personal-accessories','Form',899,1199,'A timeless frame for everyday styling.','Acetate-style frame; tinted lenses'],
['minimal-watch','Minimal wristwatch','personal-accessories','Pulse',1499,1999,'A clean analogue watch with a slim profile.','Analogue dial; adjustable strap'],
['slim-wallet','Slim everyday wallet','personal-accessories','Everyday',649,899,'A compact wallet with card compartments.','Synthetic leather; card slots']
];
/** @type {import('../types/demo-product').DemoProduct[]} */
export const products = rows.map(([slug,name,category,brand,price,originalPrice,summary,spec],i)=>({
  id:slug,slug,name,category,brand,price,originalPrice,stock:i===17?0:12,
  summary,description:summary+' This is a fictional demonstration listing, not available for purchase.',
  specifications:{Features:spec,Condition:'Demo listing'},images:({"studio-wireless-headphones":["/images/products/studio-wireless-headphones.webp"],"gaming-headset":["/images/products/gaming-headset.webp"],"mechanical-keyboard":["/images/products/mechanical-keyboard.webp"],"phone-case":["/images/products/phone-case.webp"],"city-handbag":["/images/products/city-handbag.webp"],"desk-lamp":["/images/products/desk-lamp.webp"]})[slug]||[],
  variants:slug==='cotton-tee'?['S','M','L','XL'].map(label=>({id:label,label,stock:8})):slug==='casual-sneakers'?['UK 6','UK 7','UK 8','UK 9'].map(label=>({id:label,label,stock:6})):[],
  featured:i%3===0,trending:i%3===1,newArrival:i%3===2,bestSeller:i%4===0
}));
export const getProduct = slug => products.find(p=>p.slug===slug);
export const getCategory = slug => categories.find(c=>c.slug===slug);
export const brands = [...new Set(products.map(p=>p.brand))].sort();
export const money = amount => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(amount);
export function filterProducts(query={}) {
  const q=String(query.q||'').trim().toLowerCase();
  let result=products.filter(p=>(!q||[p.name,p.brand,getCategory(p.category)?.name,p.summary].join(' ').toLowerCase().includes(q)) &&
    (!query.category||p.category===query.category)&&(!query.brand||p.brand===query.brand)&&
    (!query.min||p.price>=Number(query.min))&&(!query.max||p.price<=Number(query.max))&&(!query.available||p.stock>0));
  if(query.sort==='low')result.sort((a,b)=>a.price-b.price);
  else if(query.sort==='high')result.sort((a,b)=>b.price-a.price);
  else if(query.sort==='new')result.sort((a,b)=>Number(b.newArrival)-Number(a.newArrival));
  else if(query.sort==='best')result.sort((a,b)=>Number(b.bestSeller)-Number(a.bestSeller));
  else result.sort((a,b)=>Number(b.featured)-Number(a.featured));
  return result;
}
export function cartTotals(lines, coupon='') {
  const subtotal=lines.reduce((sum,line)=>sum+line.product.price*line.qty,0);
  const delivery=subtotal===0||subtotal>=1999?0:79;
  const discount=coupon.trim().toUpperCase()==='DEMO10'?Math.floor(subtotal*0.1):0;
  return {subtotal,delivery,discount,total:subtotal+delivery-discount};
}
