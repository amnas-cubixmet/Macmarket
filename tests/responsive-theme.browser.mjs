import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,430,768,1024,1280,1440,1920]){
   const page=await browser.newPage({viewport:{width,height:900},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const info=await page.evaluate(()=>{
     const box=s=>document.querySelector(s).getBoundingClientRect();
     const style=s=>getComputedStyle(document.querySelector(s));
     return {overflow:document.documentElement.scrollWidth-innerWidth,header:box('.mm-header-main').width,main:box('.mm-main').width,brand:box('.mm-brand').width,search:box('.mm-search').width,hero:box('.mm-hero').width,theme:style('.mm').getPropertyValue('--mm-accent').trim(),radius:style('.mm-product').borderRadius,nav:style('.mm-bottom').display,columns:style('.mm-products').gridTemplateColumns.split(' ').length,underline:style('.mm-category-tile').textDecorationLine};
   });
   assert.ok(info.overflow<=1,engine.name()+' overflow '+width);
   assert.ok(Math.abs(info.header-info.main)<=1,'Header/main alignment');
   assert.ok(Math.abs(info.hero-info.main)<=1,'Hero/main alignment');
   assert.ok(info.search>0&&info.brand>0);
   assert.equal(info.theme,'#236653');
   assert.equal(info.underline,'none');
   assert.equal(info.nav,width<=760?'grid':'none');
   assert.equal(info.columns,width<=760?2:width<=1024?3:4);
   assert.equal(info.radius,width<=760?'8px':'10px');
   for(const route of ['/products','/categories','/cart','/wishlist','/checkout']){
    await page.goto('http://localhost:3000'+route,{waitUntil:'domcontentloaded'});
    assert.ok(await page.locator('.mm-main').isVisible(),route);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow '+width);
   }
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Shared desktop/mobile design checks passed');
