import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,430]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const nav=page.getByRole('navigation',{name:'Mobile navigation'});
   for(const path of ['/','/categories','/search','/wishlist','/cart']){
    if(path!=='/')await Promise.all([page.waitForURL('**'+path),nav.locator('a[href="'+path+'"]').tap()]);
    const current=nav.locator('a[aria-current="page"]');
    await current.waitFor();
    assert.equal(await current.count(),1);
    assert.equal(await current.getAttribute('href'),path);
    assert.equal(await current.evaluate(e=>getComputedStyle(e).color),'rgb(35, 102, 83)');
   }
   await page.goto('http://localhost:3000/categories/electronics');
   assert.equal(await nav.locator('a[aria-current="location"]').getAttribute('href'),'/categories');
   for(const route of ['/products','/products/studio-wireless-headphones','/products?category=electronics']){
     await page.goto('http://localhost:3000'+route);
     const active=nav.locator('a[aria-current="location"]');
     assert.equal(await active.count(),1);
     assert.equal(await active.getAttribute('href'),'/categories');
     assert.equal(await active.evaluate(e=>getComputedStyle(e).color),'rgb(35, 102, 83)');
   }
   await page.goto('http://localhost:3000/checkout');
   assert.equal(await nav.locator('a[aria-current="location"]').getAttribute('href'),'/cart');
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Active mobile navigation checks passed');
