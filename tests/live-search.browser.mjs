import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,430,1280]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:width<=760,hasTouch:width<=760});
   await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});
   const input=page.getByRole('combobox',{name:'Search products'});
   await input.click();
   const panel=page.locator('.mm-search-panel');
   await panel.waitFor();
   assert.equal(await panel.locator('.mm-search-result').count(),24);
   const bounds=await panel.boundingBox();
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1);
   await input.fill('headphones');
   assert.equal(await panel.locator('.mm-search-result').count(),1);
   assert.equal(await panel.getByText('Studio wireless headphones',{exact:true}).count(),1);
   await input.fill('zzzzzz');
   assert.equal(await panel.getByText('No matching products. Try another search.').count(),1);
   await input.press('Escape');
   await panel.waitFor({state:'hidden'});
   await input.click();
   await input.fill('headphones');
   const result=panel.getByRole('link',{name:/Studio wireless headphones/});
   assert.equal(await result.getAttribute('href'),'/products/studio-wireless-headphones');
   // iOS may blur the input with a null relatedTarget before dispatching a tap.
   await input.evaluate(e=>e.blur());
   await panel.waitFor({state:'visible'});
   await Promise.all([page.waitForURL('**/products/studio-wireless-headphones'),width<=760?result.tap():result.click()]);
   await page.getByRole('heading',{name:'Studio wireless headphones',exact:true,level:1}).waitFor();
   await panel.waitFor({state:'hidden'});
   await page.goto('http://localhost:3000/');
   await input.click();
   await input.fill('keyboard');
   const keyboard=panel.getByRole('link',{name:/Mechanical keyboard/});
   await Promise.all([page.waitForURL('**/products/mechanical-keyboard'),width<=760?keyboard.tap():keyboard.click()]);
   await page.getByRole('heading',{name:'Mechanical keyboard',exact:true,level:1}).waitFor();
   await page.goto('http://localhost:3000/');
   await input.click();
   await input.fill('watch');
   await Promise.all([page.waitForURL('**/search?q=watch'),input.press('Enter')]);
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Live product search checks passed');
