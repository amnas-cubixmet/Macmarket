import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<761,hasTouch:width<761});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const add=page.getByRole('button',{name:/^Add to cart /}).first();
   await add.click();
   const toast=page.locator('.mm-toast');
   await toast.waitFor();
   assert.equal(await toast.getByText('Added to cart',{exact:true}).count(),1);
   const bounds=await toast.boundingBox();
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1&&bounds.height<110);
   if(width<761){const nav=await page.locator('.mm-bottom').boundingBox();assert.ok(bounds.y+bounds.height<=nav.y+1);}
   await toast.getByRole('button',{name:'Dismiss notification'}).click();
   await toast.waitFor({state:'hidden'});
   await add.click();
   await toast.waitFor();
   await toast.waitFor({state:'hidden',timeout:5500});
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Cart toast checks passed');
