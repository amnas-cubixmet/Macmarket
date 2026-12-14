import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
    for(const width of [320,375,430,1280]){
      const page=await browser.newPage({viewport:{width,height:800},isMobile:width<761,hasTouch:width<761});
      await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
      const open=page.getByRole('button',{name:/Open shopping bag/});
      await open.click();
      const bag=page.getByRole('dialog',{name:'Your bag'});
      await bag.waitFor();
      assert.equal(await bag.getByText('Your bag is empty').count(),1);
      assert.equal(await bag.getByRole('link',{name:/Checkout/}).count(),0);
      assert.equal(await bag.getByRole('link',{name:'Continue shopping'}).count(),1);
      const bounds=await bag.boundingBox();
      assert.ok(bounds.x>=-1&&bounds.x+bounds.width<=width+1);
      if(width<761)assert.ok(bounds.height<650,'Empty bag should be compact');
      await bag.getByRole('button',{name:'Close bag'}).click();
      await bag.waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Add to bag',exact:true}).first().click();
      await open.click();
      await bag.waitFor();
      assert.equal(await bag.getByRole('link',{name:'Checkout (demo)'}).count(),1);
      await bag.getByRole('button',{name:/Increase /}).first().click();
      assert.equal(await bag.getByText('2 items',{exact:true}).count(),1);
      await bag.getByRole('button',{name:/Remove /}).first().click();
      assert.equal(await bag.getByText('Your bag is empty').count(),1);
      await bag.getByRole('button',{name:'Close bag'}).click();
      await page.close();
    }
  }finally{await browser.close();}
}
console.log('Cart drawer checks passed in Chromium and WebKit');
