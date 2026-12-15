import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  for(const width of [320,390,430,768,1280]){
   const mobile=width<=760;
   const page=await browser.newPage({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile});
   await page.goto('http://localhost:3000/products',{waitUntil:'networkidle'});
   await page.getByRole('heading',{name:'All products',exact:true}).waitFor();
   assert.equal(await page.locator('.mm-catalogue-results .mm-product').count(),12);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.getByRole('button',{name:'Load more products'}).click();
   assert.equal(await page.locator('.mm-catalogue-results .mm-product').count(),24);
   const sidebar=page.locator('.mm-desktop-filters');
   const dialog=page.locator('.mm-mobile-filter-dialog');
   if(mobile){assert.equal(await sidebar.isVisible(),false);await page.getByRole('button',{name:'Filters',exact:true}).tap();await dialog.waitFor();}
   else assert.equal(await sidebar.isVisible(),true);
   const form=(mobile?dialog:sidebar).locator('form');
   await form.getByLabel('Category',{exact:true}).selectOption('electronics');
   await Promise.all([page.waitForURL(url=>url.searchParams.get('category')==='electronics'),form.getByRole('button',{name:'Apply filters'}).click()]);
   await page.locator('.mm-catalogue-results .mm-product').first().waitFor();
   assert.equal(await page.locator('.mm-results-count').textContent(),'6 products');
   assert.equal(await page.locator('.mm-catalogue-results .mm-product').count(),6);
   await Promise.all([page.waitForURL(url=>url.searchParams.get('sort')==='low'),page.getByRole('combobox',{name:'Sort products'}).selectOption('low')]);
   await page.locator('.mm-catalogue-results .mm-product').first().getByRole('heading',{name:'Pocket Bluetooth speaker'}).waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.goto('http://localhost:3000/products',{waitUntil:'networkidle'});
   const categoryNav=page.getByRole('navigation',{name:'Filter by category'});
   await Promise.all([page.waitForURL(url=>url.pathname==='/products'&&url.searchParams.get('category')==='hospitality'),categoryNav.getByRole('link',{name:'Hospitality',exact:true}).click()]);
   await page.getByRole('heading',{name:'Hotels & resorts',exact:true}).waitFor();
   assert.equal(await categoryNav.getByRole('link',{name:'Hospitality',exact:true}).getAttribute('aria-current'),'true');
   assert.equal(await page.locator('.mm-stay-card').count(),3);
   assert.equal(await page.locator('.mm-catalogue-results .mm-product').count(),0);
   assert.equal(await page.getByRole('link',{name:'Add property'}).getAttribute('href'),'/hospitality/manage');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await Promise.all([page.waitForURL(url=>url.pathname==='/hospitality/hill-retreat-demo'),page.locator('.mm-stay-card').first().getByRole('link',{name:'View property'}).click()]);
   await page.getByRole('heading',{name:'Hill Retreat — Demo resort',exact:true}).waitFor();
   await page.goBack();
   await page.getByRole('heading',{name:'Hotels & resorts',exact:true}).waitFor();
   await Promise.all([page.waitForURL(url=>url.pathname==='/products'&&!url.searchParams.get('category')),categoryNav.getByRole('link',{name:'All',exact:true}).click()]);
   await page.locator('.mm-catalogue-results .mm-product').first().waitFor();
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('Responsive product catalogue checks passed');
