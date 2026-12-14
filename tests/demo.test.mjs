import test from 'node:test';
import assert from 'node:assert/strict';
import {products,categories,filterProducts,cartTotals,getProduct} from '../data/demo-products.mjs';
test('demo catalogue has unique products and valid categories',()=>{assert.equal(products.length,24);assert.equal(new Set(products.map(p=>p.slug)).size,24);assert.ok(products.every(p=>categories.some(c=>c.slug===p.category)&&p.originalPrice>=p.price));});
test('search and category filters',()=>{assert.ok(filterProducts({q:'headphones'}).length>0);assert.ok(filterProducts({category:'electronics'}).every(p=>p.category==='electronics'));assert.ok(filterProducts({available:'1'}).every(p=>p.stock>0));assert.deepEqual(filterProducts({q:'no product exists'}),[]);});
test('sorting and price range',()=>{const p=filterProducts({sort:'low',min:'500',max:'2000'});assert.ok(p.every((x,i)=>x.price>=500&&x.price<=2000&&(!i||p[i-1].price<=x.price)));});
test('demo totals and discounts',()=>{const lines=[{product:getProduct('usb-c-charger'),qty:2}];assert.deepEqual(cartTotals(lines,'DEMO10'),{subtotal:1398,delivery:79,discount:139,total:1338});assert.equal(cartTotals([], 'DEMO10').total,0);});
