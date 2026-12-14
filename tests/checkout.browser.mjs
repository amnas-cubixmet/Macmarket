import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,375,430,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   await page.getByRole('button',{name:/^Add to cart /}).first().click();
   await page.getByRole('button',{name:'Open shopping bag, 1 items'}).waitFor();
   await page.goto('http://localhost:3000/checkout',{waitUntil:'networkidle'});
   const form=page.locator('#mm-checkout-form');
   await form.waitFor();
   assert.equal(await form.locator('.mm-checkout-panel').count(),4);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await form.getByLabel('Full name',{exact:true}).fill('Demo Customer');
   await form.getByLabel('Mobile number',{exact:true}).fill('0000000000');
   await form.getByLabel('Email address',{exact:true}).fill('demo@example.invalid');
   await form.getByLabel('Address',{exact:true}).fill('Demo street');
   await form.getByLabel('City',{exact:true}).fill('Demo City');
   await form.getByLabel('State',{exact:true}).fill('Kerala');
   await form.getByLabel('Postal code',{exact:true}).fill('000000');
   assert.ok(await form.evaluate(e=>e.checkValidity()));
   await Promise.all([page.waitForURL('**/order-success'),page.getByRole('button',{name:/Place demo order/}).click()]);
   await page.getByRole('heading',{name:'Demo order confirmed',exact:true}).waitFor();
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Responsive checkout and demo order checks passed');
