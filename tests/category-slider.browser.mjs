import { chromium,webkit } from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,375,390,430,768,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const slider=page.locator('.mm-category-slider');
   assert.equal(await slider.locator('.mm-category-tile').count(),7);
   assert.equal(await slider.locator('.mm-category-icon svg').count(),7);
   assert.equal(await slider.locator('.mm-category-title').count(),7);
   assert.equal(await slider.locator('p,h3').count(),0);
   const geometry=await slider.evaluate(e=>({width:e.clientWidth,scroll:e.scrollWidth,overflow:getComputedStyle(e).overflowX,bar:getComputedStyle(e).scrollbarWidth}));
   if(width<=760&&width<560){
     assert.ok(geometry.scroll>geometry.width);
     assert.equal(geometry.overflow,'auto');
     await slider.evaluate(e=>e.scrollLeft=e.scrollWidth);
     await page.waitForTimeout(250);
     assert.ok(await slider.evaluate(e=>e.scrollLeft>0));
   }
   await Promise.all([page.waitForURL('**/categories/personal-accessories'),slider.getByRole('link',{name:'Personal Accessories',exact:true}).click()]);
   assert.ok(page.url().endsWith('/categories/personal-accessories'));
   await page.goto('http://localhost:3000/categories');
   assert.equal(await page.locator('.mm-category-directory .mm-category-tile').count(),7);
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Category icon slider checks passed');
