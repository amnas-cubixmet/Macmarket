export const stayReferences=[
  {
    "label": "Exterior",
    "file": "Resort.JPG",
    "author": "Sreerajcochin",
    "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Resort.JPG",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Resort.JPG/960px-Resort.JPG",
    "local": "/images/stays/reference-1.webp"
  },
  {
    "label": "Bedroom",
    "file": "Bed in hotel room 4.jpg",
    "author": "Kurt Kaiser",
    "license": "https://creativecommons.org/publicdomain/zero/1.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Bed_in_hotel_room_4.jpg",
    "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Bed%20in%20hotel%20room%204.jpg?width=960",
    "local": "/images/stays/reference-2.webp"
  },
  {
    "label": "Swimming pool",
    "file": "Plunge pool (Taj Green Cove) – January 2023 – by MainlyTwelve.jpg",
    "author": "MainlyTwelve",
    "license": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Plunge_pool_(Taj_Green_Cove)_%E2%80%93_January_2023_%E2%80%93_by_MainlyTwelve.jpg",
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Plunge_pool_%28Taj_Green_Cove%29_%E2%80%93_January_2023_%E2%80%93_by_MainlyTwelve.jpg/960px-Plunge_pool_%28Taj_Green_Cove%29_%E2%80%93_January_2023_%E2%80%93_by_MainlyTwelve.jpg",
    "local": "/images/stays/reference-3.webp"
  },
  {
    "label": "Garden",
    "file": "Lis hotel garden.jpg",
    "author": "Rattanaprasit",
    "license": "https://creativecommons.org/licenses/by-sa/4.0/",
    "source": "https://commons.wikimedia.org/wiki/File:Lis_hotel_garden.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Lis_hotel_garden.jpg/500px-Lis_hotel_garden.jpg",
    "local": "/images/stays/reference-4.webp"
  },
  {
    "label": "Lobby",
    "file": "SagamoreLobby.jpg",
    "author": "MattWade",
    "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    "source": "https://commons.wikimedia.org/wiki/File:SagamoreLobby.jpg",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/SagamoreLobby.jpg/960px-SagamoreLobby.jpg",
    "local": "/images/stays/reference-5.webp"
  }
];
export const stayTypes=['Resort','Hotel','Homestay','Guest house','Villa'];
export const amenityOptions=['Swimming pool','Campfire','Indoor games','Garden','Kids play area','Wi-Fi','Parking','Restaurant'];
export const sampleStays=[
{id:'hill-retreat-demo',name:'Hill Retreat — Demo resort',type:'Resort',tier:'Luxury',location:'Munnar, Kerala',rooms:10,ac:'AC & Non-AC',rate:2500,guests:2,beds:1,amenities:['Swimming pool','Campfire','Indoor games','Garden','Kids play area'],description:'Fictional resort listing for demonstrating the hospitality interface.',reference:true,images:[]},
{id:'city-stay-demo',name:'City Stay — Demo hotel',type:'Hotel',tier:'Standard',location:'Kochi, Kerala',rooms:20,ac:'AC',rate:1800,guests:2,beds:1,amenities:['Wi-Fi','Parking','Restaurant'],description:'Fictional hotel listing for demonstration.',reference:true,images:[]},
{id:'green-home-demo',name:'Green Home — Demo homestay',type:'Homestay',tier:'Budget friendly',location:'Wayanad, Kerala',rooms:4,ac:'Non-AC',rate:1500,guests:3,beds:2,amenities:['Garden','Parking','Wi-Fi'],description:'Fictional homestay listing for demonstration.',reference:true,images:[]}
];

export const stayTiers=['Budget friendly','Standard','Luxury'];
export const photoCategories=['Exterior','Bedroom','Swimming pool','Garden','Lobby','Other'];
export function stayTier(stay){return stayTiers.includes(stay.tier)?stay.tier:'Standard';}
export function filterStays(stays,{q='',type='All',tier='All',max='',amenity='',ac='',photos='',sort='featured'}={}){
 const result=stays.filter(s=>(type==='All'||s.type===type)&&(tier==='All'||stayTier(s)===tier)&&(!q.trim()||[s.name,s.location].join(' ').toLowerCase().includes(q.trim().toLowerCase()))&&(max===''||s.rate<=Number(max))&&(!amenity||s.amenities.includes(amenity))&&(!ac||s.ac===ac||s.ac==='AC & Non-AC')&&(!photos||(photos==='actual'?(!s.reference&&s.images.length>0):(s.reference?stayReferences.some(p=>p.label===photos):s.images.some((_,i)=>(s.photoLabels?.[i]||'Other')===photos)))));
 return sort==='low'?result.sort((a,b)=>a.rate-b.rate):sort==='high'?result.sort((a,b)=>b.rate-a.rate):result;
}
export function mapEmbedUrl(value){
 const raw=String(value||'').trim();
 if(!raw)return '';
 const src=raw.startsWith('<')?raw.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1]:raw;
 try{
   const u=new URL((src||'').replaceAll('&amp;','&'));
   if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
   if(u.hostname==='www.google.com'&&u.pathname==='/maps/embed'&&u.searchParams.has('pb'))return u.href;
   if(['www.google.com','maps.google.com'].includes(u.hostname)&&['/maps','/maps/'].includes(u.pathname)&&u.searchParams.get('output')==='embed'&&u.searchParams.get('q'))return u.href;
 }catch{}
 return '';
}
export function locationEmbed(location){return 'https://www.google.com/maps?q='+encodeURIComponent(location)+'&output=embed';}
