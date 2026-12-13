import test from 'node:test';import assert from 'node:assert/strict';import {product,basket,customer,transitions} from '../lib/core.mjs';
test('product converts price into integer minor units',()=>assert.equal(product({name:'Test',category:'Home',price:12.99,stock:3}).priceMinor,1299));
test('invalid product rejected',()=>assert.throws(()=>product({name:'Test',category:'Home',price:-1,stock:3})));
test('basket aggregates duplicate items',()=>{const id='0123456789abcdef01234567';assert.deepEqual(basket([{id,qty:2},{id,qty:3}]),[{id,qty:5}])});
test('invalid quantities rejected',()=>assert.throws(()=>basket([{id:'0123456789abcdef01234567',qty:0}])));
test('invalid customer rejected',()=>assert.throws(()=>customer({name:'x',phone:'x',address:'x'})));
test('cancelled and delivered cannot be reopened',()=>{assert.deepEqual(transitions.Cancelled,[]);assert.deepEqual(transitions.Delivered,[])});
