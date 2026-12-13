export const statuses=['Pending','Confirmed','Shipped','Delivered','Cancelled'];
export const transitions={Pending:['Confirmed','Cancelled'],Confirmed:['Shipped','Cancelled'],Shipped:['Delivered'],Delivered:[],Cancelled:[]};
export function product(input){
 const name=String(input.name||'').trim(),category=String(input.category||'').trim(),description=String(input.description||'').trim();
 const price=Number(input.price),stock=Number(input.stock),images=Array.isArray(input.images)?input.images:[];
 if(!name||name.length>120||!category||category.length>80||description.length>5000||input.price===''||!Number.isFinite(price)||price<0||price>10000000||input.stock===''||!Number.isInteger(stock)||stock<0||stock>1000000||images.length>6||images.some(x=>typeof x!=='string'||!/^https:\/\/res\.cloudinary\.com\//.test(x))) throw Error('Invalid product fields');
 return {name,category,description,priceMinor:Math.round(price*100),stock,images,active:input.active!==false,featured:input.featured===true};
}
export function basket(items){
 if(!Array.isArray(items)||!items.length||items.length>30)throw Error('Invalid basket');
 const map=new Map();
 for(const i of items){if(!/^[a-f0-9]{24}$/.test(i.id)||!Number.isInteger(i.qty)||i.qty<1||i.qty>20)throw Error('Invalid item');const n=(map.get(i.id)||0)+i.qty;if(n>20)throw Error('Quantity limit exceeded');map.set(i.id,n)}
 return [...map].map(([id,qty])=>({id,qty}));
}
export function customer(input){const c={name:String(input.name||'').trim(),phone:String(input.phone||'').trim(),address:String(input.address||'').trim()};if(c.name.length<2||c.name.length>100||!/^[+0-9 ()-]{7,25}$/.test(c.phone)||c.address.length<10||c.address.length>800)throw Error('Enter a valid name, phone and delivery address');return c;}
