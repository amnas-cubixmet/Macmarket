import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,375,390,430,768,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const hero=page.locator('.mm-hero');
   const box=await hero.boundingBox();
   assert.ok(box && box.x>=0 && box.x+box.width<=width+1);
   if(width<=760)assert.ok(box.height<=290,engine.name()+' compact hero '+width);
   const image=hero.locator('img');
   await image.evaluate(img=>img.decode());
   assert.ok(await image.evaluate(img=>img.naturalWidth>0));
   assert.equal(await hero.getByRole('link',{name:'Shop now'}).getAttribute('href'),'/products');
   assert.ok(await page.locator('#categories').count());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Responsive home hero checks passed');
