import {NextResponse} from 'next/server';
import {ObjectId} from 'mongodb';
import {createHash,randomUUID} from 'node:crypto';
import {db,authorized,token,safeEqual,originOK,throttle} from '../../../lib/server';
import {product,basket,customer,transitions} from '../../../lib/core.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
const json=(v,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'no-store'}});
const id=v=>new ObjectId(String(v));
const cookie={httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/',maxAge:28800};
export async function GET(req){try{
 const mode=req.nextUrl.searchParams.get('mode');if(mode==='admin'&&!authorized(req))return json({error:'Sign in required'},401);
 const {d}=await db();const products=await d.collection('products').find(mode==='admin'?{}:{active:true}).sort({featured:-1,createdAt:-1}).limit(1000).toArray();
 if(mode==='admin'){const orders=await d.collection('orders').find({}).sort({createdAt:-1}).limit(200).toArray();return json({products,orders});}
 return json({products});
 }catch(e){console.error('Store read failed',e.message);return json({error:'Store configuration or database unavailable'},503)}}
export async function POST(req){
 if(!originOK(req))return json({error:'Invalid origin'},403);
 try{
 const type=req.headers.get('content-type')||'';
 if(type.includes('multipart/form-data')){
 if(!authorized(req))return json({error:'Sign in required'},401);
 const {CLOUDINARY_CLOUD_NAME:cloud,CLOUDINARY_API_KEY:key,CLOUDINARY_API_SECRET:secret}=process.env;
 if(!cloud||!key||!secret)return json({error:'Configure Cloudinary first'},503);
 if(Number(req.headers.get('content-length')||0)>4200000)return json({error:'Image too large'},413);
 const f=(await req.formData()).get('file');if(!f||!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>4000000)return json({error:'Use JPG, PNG or WebP under 4 MB'},400);
 const timestamp=Math.floor(Date.now()/1000),folder='macmarket/products',public_id=randomUUID();
 const signature=createHash('sha256').update('folder='+folder+'&public_id='+public_id+'&timestamp='+timestamp+secret).digest('hex');
 const data=new FormData();for(const [k,v] of Object.entries({file:f,api_key:key,folder,public_id,timestamp:String(timestamp),signature}))data.append(k,v);
 const response=await fetch('https://api.cloudinary.com/v1_1/'+encodeURIComponent(cloud)+'/image/upload',{method:'POST',body:data});const uploaded=await response.json();
 if(!response.ok||!uploaded.secure_url)return json({error:'Image upload failed'},502);
 return json({url:uploaded.secure_url});
 }
 if(Number(req.headers.get('content-length')||0)>100000)return json({error:'Request too large'},413);
 const b=await req.json(),action=b.action;
 if(action==='logout'){const r=json({ok:true});r.cookies.set('macmarket_admin','',{...cookie,maxAge:0});return r;}
 if(action==='login'){
 const {d}=await db();await throttle(d,req,'login',10);
 if(!process.env.ADMIN_PASSWORD||process.env.ADMIN_PASSWORD.length<12||!safeEqual(b.password,process.env.ADMIN_PASSWORD))return json({error:'Invalid credentials'},401);
 const r=json({ok:true});r.cookies.set('macmarket_admin',token(),cookie);return r;
 }
 if(action==='order'){
 const items=basket(b.items),c=customer(b.customer||{}),{client,d}=await db();await throttle(d,req,'order',15);
 const session=client.startSession(),orderId=new ObjectId();
 try{await session.withTransaction(async()=>{
 const lines=[];let totalMinor=0;
 for(const line of items){const p=await d.collection('products').findOneAndUpdate({_id:id(line.id),active:true,stock:{$gte:line.qty}},{$inc:{stock:-line.qty}},{session,returnDocument:'before'});if(!p)throw Error('An item is unavailable or out of stock');lines.push({id:line.id,name:p.name,qty:line.qty,priceMinor:p.priceMinor});totalMinor+=p.priceMinor*line.qty;}
 await d.collection('orders').insertOne({_id:orderId,customer:c,items:lines,totalMinor,status:'Pending',payment:'Cash on delivery',createdAt:new Date()},{session});
 });}finally{await session.endSession()}return json({id:String(orderId)},201);
 }
 if(!authorized(req))return json({error:'Sign in required'},401);
 const {client,d}=await db();
 if(action==='saveProduct'){const p=product(b.product||{});if(b.id){const r=await d.collection('products').updateOne({_id:id(b.id)},{$set:{...p,updatedAt:new Date()}});if(!r.matchedCount)return json({error:'Product not found'},404);}else await d.collection('products').insertOne({...p,createdAt:new Date()});return json({ok:true});}
 if(action==='archive'){await d.collection('products').updateOne({_id:id(b.id)},{$set:{active:false}});return json({ok:true});}
 if(action==='status'){
 const session=client.startSession();try{await session.withTransaction(async()=>{const order=await d.collection('orders').findOne({_id:id(b.id)},{session});if(!order||!transitions[order.status]?.includes(b.status))throw Error('Invalid order status transition');await d.collection('orders').updateOne({_id:order._id,status:order.status},{$set:{status:b.status,updatedAt:new Date()}},{session});if(b.status==='Cancelled')for(const i of order.items)await d.collection('products').updateOne({_id:id(i.id)},{$inc:{stock:i.qty}},{session});});}finally{await session.endSession()}return json({ok:true});
 }
 return json({error:'Unknown action'},400);
 }catch(e){console.error('Store action failed',e.message);const allowed=['Invalid','Enter a valid','Quantity limit','An item','Too many'];const safe=allowed.some(x=>e.message.startsWith(x));return json({error:safe?e.message:'Unable to complete request. Check configuration and try again.'},safe?400:503)}
}
