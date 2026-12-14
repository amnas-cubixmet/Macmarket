import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,430,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const cart=page.locator('.mm-header-cart'), badge=cart.locator('.mm-header-cart-count');
   assert.equal(await badge.count(),0);
   const box=await cart.boundingBox();
   assert.ok(box.width>=44&&box.height>=44&&box.x+box.width<=width+1);
   const add=page.getByRole('button',{name:/^Add to cart /}).first();
   await add.click();
   await page.getByRole('button',{name:'Open shopping bag, 1 items'}).waitFor();
   assert.equal(await badge.textContent(),'1');
   await add.click();
   await page.getByRole('button',{name:'Open shopping bag, 2 items'}).waitFor();
   assert.equal(await badge.textContent(),'2');
   await cart.click();
   await page.getByRole('dialog',{name:'Your bag'}).waitFor();
   await page.getByRole('button',{name:/Remove /}).first().click();
   assert.equal(await badge.count(),0);
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Header cart badge checks passed');
