import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {sampleStays,filterStays,mapEmbedUrl} from '../data/demo-stays.mjs';
assert.equal(filterStays(sampleStays,{tier:'Luxury'}).length,1);
assert.equal(filterStays(sampleStays,{tier:'Budget friendly',max:'1500'}).length,1);
assert.equal(filterStays(sampleStays,{amenity:'Swimming pool',ac:'AC'}).length,1);
assert.equal(filterStays(sampleStays,{photos:'actual'}).length,0);
assert.equal(mapEmbedUrl('<iframe src="https://www.google.com/maps/embed?pb=example"></iframe>'),'https://www.google.com/maps/embed?pb=example');
assert.equal(mapEmbedUrl('https://www.google.com.evil.test/maps/embed?pb=x'),'');
assert.equal(mapEmbedUrl('javascript:alert(1)'),'');
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.route('https://www.google.com/maps?**',route=>route.fulfill({body:'Map stub',contentType:'text/plain'}));
   await page.goto('http://localhost:3000/products?category=hospitality',{waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'Luxury',exact:true}).click();
   assert.equal(await page.locator('.mm-stay-card').count(),1);
   await page.getByRole('button',{name:'Budget friendly',exact:true}).click();
   assert.equal(await page.locator('.mm-stay-card').count(),1);
   await page.getByRole('button',{name:'All stays',exact:true}).click();
   await page.getByText('More filters',{exact:true}).click();
   await page.getByLabel('Facility',{exact:true}).selectOption('Swimming pool');
   assert.equal(await page.locator('.mm-stay-card').count(),1);
   await Promise.all([page.waitForURL('**/hospitality/hill-retreat-demo'),page.getByRole('link',{name:'View property'}).click()]);
   await page.getByRole('button',{name:'Bedroom',exact:true}).click();
   assert.equal(await page.locator('.mm-stay-thumbs button').count(),1);
   await page.getByRole('button',{name:'Show Google Maps'}).click();
   assert.ok((await page.locator('.mm-stay-map iframe').getAttribute('src')).includes('output=embed'));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Hospitality filter and map checks passed');
