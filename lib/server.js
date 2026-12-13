import {MongoClient} from 'mongodb';
import {createHmac,timingSafeEqual,createHash} from 'node:crypto';
export async function db(){
 if(!process.env.MONGODB_URI)throw Error('Database configuration required');
 if(!globalThis.macmarketMongo)globalThis.macmarketMongo=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000}).connect().catch(e=>{delete globalThis.macmarketMongo;throw e});
 const client=await globalThis.macmarketMongo;return {client,d:client.db(process.env.MONGODB_DB||'macmarket')};
}
function secret(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('Configure SESSION_SECRET with at least 32 characters');return s}
function mac(value){return createHmac('sha256',secret()).update(value).digest('hex')}
export function safeEqual(a,b){const x=createHash('sha256').update(String(a)).digest(),y=createHash('sha256').update(String(b)).digest();return timingSafeEqual(x,y)}
export function token(){const t=String(Date.now()+8*3600000);return t+'.'+mac(t)}
export function authorized(req){try{const [t,s]=String(req.cookies.get('macmarket_admin')?.value||'').split('.');return Number(t)>Date.now()&&safeEqual(mac(t),s)}catch{return false}}
export function originOK(req){const origin=req.headers.get('origin');return !origin||origin===new URL(req.url).origin}
export async function throttle(d,req,kind,max){const key=mac(kind+':'+(req.headers.get('x-forwarded-for')||'unknown').split(',')[0]+':'+Math.floor(Date.now()/600000));const r=await d.collection('rateLimits').findOneAndUpdate({_id:key},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+1200000)}},{upsert:true,returnDocument:'after'});if(r.count>max)throw Error('Too many requests. Try again later.');}
