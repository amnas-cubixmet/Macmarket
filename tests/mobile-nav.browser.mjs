import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,430]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const nav=page.getByRole('navigation',{name:'Mobile navigation'});
   assert.equal(await nav.locator('a').count(),4);
   assert.deepEqual(await nav.locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['/','/products','/wishlist','/cart']);
   assert.equal(await nav.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),4);
   await page.getByRole('link',{name:'All categories',exact:true}).waitFor();
   for(const path of ['/','/products','/wishlist','/cart']){
    if(path!=='/')await Promise.all([page.waitForURL('**'+path),nav.locator('a[href="'+path+'"]').tap()]);
    const current=nav.locator('a[aria-current="page"]');
    await current.waitFor();
    assert.equal(await current.count(),1);
    assert.equal(await current.getAttribute('href'),path);
    assert.equal(await current.evaluate(e=>getComputedStyle(e).color),'rgb(35, 102, 83)');
   }
   for(const route of ['/categories','/categories/electronics','/products/studio-wireless-headphones','/search?q=watch']){
     await page.goto('http://localhost:3000'+route);
     const active=nav.locator('a[aria-current="location"]');
     assert.equal(await active.count(),1);
     assert.equal(await active.getAttribute('href'),'/products');
   }
   await page.goto('http://localhost:3000/checkout');
   assert.equal(await nav.locator('a[aria-current="location"]').getAttribute('href'),'/cart');
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Four-tab mobile navigation checks passed');
