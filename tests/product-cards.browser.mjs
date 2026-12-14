import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,375,390,430,768,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const cards=page.locator('.mm-products').first().locator('.mm-product');
   assert.equal(await cards.count(),4);
   const first=cards.nth(0),second=cards.nth(1);
   assert.ok(await first.locator('.mm-card-media img').count());
   assert.ok(await second.locator('.mm-card-no-photo').count());
   const a=await first.locator('.mm-card-media').boundingBox(),b=await second.locator('.mm-card-media').boundingBox();
   assert.ok(Math.abs(a.height-b.height)<=1);
   assert.ok(Math.abs(a.width-a.height)<=1);
   const nameA=await first.locator('h3').boundingBox(),nameB=await second.locator('h3').boundingBox();
   assert.ok(Math.abs(nameA.y-nameB.y)<=1);
   const buttonA=await first.locator('.mm-card-actions').boundingBox(),buttonB=await second.locator('.mm-card-actions').boundingBox();
   assert.ok(Math.abs(buttonA.y-buttonB.y)<=1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const link=second.locator('.mm-card-photo-link');
   await Promise.all([page.waitForURL('**/products/pocket-bluetooth-speaker'),width<=760?link.tap():link.click()]);
   await page.getByRole('heading',{name:'Pocket Bluetooth speaker',level:1,exact:true}).waitFor();
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Uniform product card layout checks passed');
