import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const presentation = readFileSync(new URL('../assets/js/option-a.js', import.meta.url), 'utf8');
const cart = readFileSync(new URL('../assets/js/cart.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/option-a-2f.css', import.meta.url), 'utf8');

function runtime(items) {
  const events = new Map(), attrs = new Map(), writes = [];
  const badge = {textContent:'0',setAttribute:(name,value)=>attrs.set(name,value)};
  Object.defineProperty(badge,'textContent',{get:()=>writes.at(-1) ?? '0',set:value=>writes.push(value)});
  const values = new Map([['winigen-ecommerce-cart-v1',JSON.stringify({version:1,items})]]);
  const localStorage = {getItem:key=>values.get(key) ?? null,setItem:(key,value)=>values.set(key,value)};
  const window = {
    addEventListener(name,fn) { const list=events.get(name)||[];list.push(fn);events.set(name,list); },
    dispatchEvent(event) { for(const fn of events.get(event.type)||[]) fn(event); },
    location:{pathname:'/cart.html',search:''}
  };
  const document = {
    readyState:'complete',body:{style:{setProperty(){}},classList:{contains:()=>true}},
    querySelector:()=>null,
    querySelectorAll:selector=>selector==='[data-oa-cart-count]'?[badge]:[],
    addEventListener(){}
  };
  class CustomEvent { constructor(type,options={}) {this.type=type;this.detail=options.detail;} }
  const context=vm.createContext({window,document,localStorage,CustomEvent,URLSearchParams,HTMLElement:class{},
    matchMedia:()=>({matches:true,addEventListener(){}}),location:window.location,console});
  const emit=name=>window.dispatchEvent(new CustomEvent(name));
  const catalog=()=>{window.WINIGEN_ECOMMERCE_CATALOG={products:[{commercialStatus:'ONLINE_CHECKOUT',
    directOrderCeilingGroup:'sample',directOrderCeilingGrams:10000,
    variants:[{key:'SKU-A',approvalStatus:'ACTIVE',unitAmount:40000,netWeightGrams:200},
      {key:'SKU-B',approvalStatus:'ACTIVE',unitAmount:45000,netWeightGrams:500}]}]};};
  return {window,attrs,writes,values,emit,catalog,
    presentation:()=>vm.runInContext(presentation,context),cart:()=>vm.runInContext(cart,context)};
}

test('uninitialized API or validation catalog never publishes an empty count',()=>{
  const s=runtime([{variantKey:'SKU-A',quantity:2}]);s.presentation();
  assert.deepEqual(s.writes,[]);assert.equal(s.attrs.has('data-oa-cart-ready'),false);
  s.cart();assert.deepEqual(s.writes,[],'API without catalog remains unknown');
  s.catalog();s.emit('winigen:ecommerce-ready');assert.deepEqual(s.writes,['2']);
  assert.equal(s.attrs.has('data-oa-cart-ready'),true);
});

test('known persisted counts hydrate once for empty, one, two and several items',()=>{
  for(const quantity of [0,1,2,7]) {
    const items=quantity?[{variantKey:'SKU-A',quantity}]:[];
    const s=runtime(items);s.presentation();s.catalog();s.cart();s.emit('winigen:ecommerce-ready');
    assert.deepEqual(s.writes,[String(quantity)]);
  }
});

test('both script arrival orders and repeated navigation use the existing validated cart',()=>{
  const items=[{variantKey:'SKU-A',quantity:2},{variantKey:'SKU-B',quantity:3},
    {variantKey:'retired',quantity:9},{variantKey:'SKU-A',quantity:-3}];
  for(const first of ['presentation','cart']) {
    const s=runtime(items);s.catalog();s[first]();s[first==='cart'?'presentation':'cart']();
    if(first==='presentation')s.emit('winigen:ecommerce-ready');
    assert.deepEqual(s.writes,['5']);s.emit('pageshow');assert.deepEqual(s.writes,['5','5']);
    assert.deepEqual(JSON.parse(s.values.get('winigen-ecommerce-cart-v1')).items,items,'no storage mutation');
  }
});

test('cart updates and cross-tab storage events refresh count without alternate state',()=>{
  const s=runtime([{variantKey:'SKU-A',quantity:2}]);s.catalog();s.cart();s.presentation();
  s.window.WinigenCart.update('SKU-A',3);assert.equal(s.writes.at(-1),'3');
  s.values.set('winigen-ecommerce-cart-v1',JSON.stringify({items:[{variantKey:'SKU-B',quantity:4}]}));
  s.window.dispatchEvent({type:'storage',key:'winigen-ecommerce-cart-v1'});assert.equal(s.writes.at(-1),'4');
  s.window.WinigenCart.remove('SKU-B');assert.equal(s.writes.at(-1),'0');
});

test('pre-paint CSS hides only the unknown badge and keeps the cart link available',()=>{
  assert.match(css,/\[data-oa-cart-count\]:not\(\[data-oa-cart-ready\]\)\{visibility:hidden\}/);
  assert.doesNotMatch(presentation,/WinigenCart\?\.itemCount\(\)\|\|0/);
});
