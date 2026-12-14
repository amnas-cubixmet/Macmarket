import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
    for(const width of [320,375,390,430,1280]){
      const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
      await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
      const track=page.locator('.mm-announcement-track');
      await track.waitFor();
      assert.equal(await page.locator('.mm-announcement-toggle svg').count(),0);
      assert.ok(await page.locator('.mm-announcement-toggle').evaluate(e=>e.getBoundingClientRect().width<=1));
      const before=await track.evaluate(e=>getComputedStyle(e).transform);
      await page.waitForTimeout(700);
      const after=await track.evaluate(e=>getComputedStyle(e).transform);
      assert.notEqual(before,after,engine.name()+' '+width+' ticker must move');
      const geometry=await page.locator('.mm-announcement').evaluate(e=>({width:e.getBoundingClientRect().width,viewport:innerWidth,overflow:getComputedStyle(e.querySelector('.mm-announcement-window')).overflowX,groups:[...e.querySelectorAll('.mm-announcement-group')].map(n=>n.getBoundingClientRect().width)}));
      assert.ok(geometry.width<=geometry.viewport+1);
      assert.equal(geometry.overflow,'hidden');
      assert.ok(Math.abs(geometry.groups[0]-geometry.groups[1])<1);
      await page.getByRole('button',{name:'Pause offers'}).focus();
      await page.keyboard.press('Space');
      assert.equal(await track.evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
      await page.getByRole('button',{name:'Resume offers'}).focus();
      await page.keyboard.press('Space');
      assert.equal(await track.evaluate(e=>getComputedStyle(e).animationPlayState),'running');
      await page.close();
    }
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
    const track=page.locator('.mm-announcement-track');
    assert.equal(await track.evaluate(e=>getComputedStyle(e).animationName),'none');
    await page.getByRole('button',{name:'Resume offers'}).focus();
      await page.keyboard.press('Space');
    assert.equal(await track.evaluate(e=>getComputedStyle(e).animationName),'mm-offer-ticker');
    await page.close();
  }finally{await browser.close();}
}
console.log('Offer ticker checks passed in Chromium and WebKit');
