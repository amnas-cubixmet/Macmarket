import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,375,430,768,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const footer=page.locator('.mm-footer');
   assert.equal(await footer.getByRole('link',{name:'MACMARKET',exact:true}).getAttribute('href'),'/');
   for(const href of ['/products','/categories','/wishlist','/cart','/about','/contact','/account'])assert.ok(await footer.locator('a[href="'+href+'"]').count(),href);
   assert.equal(await footer.getByText('Demo storefront · No real purchases',{exact:true}).count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(width<=760){
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    const bottom=await footer.locator('.mm-footer-bottom').boundingBox(),nav=await page.locator('.mm-bottom').boundingBox();
    assert.ok(bottom.y+bottom.height<=nav.y+1,'Footer must clear bottom navigation');
   }
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Responsive footer checks passed');
