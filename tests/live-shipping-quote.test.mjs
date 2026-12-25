import assert from 'node:assert/strict';
import worker from '../worker.js';
class KV{async get(){return null} async put(){} async delete(){}}
let quoteBody=null,stripeBody=null,quoteOk=true;
const stock={shop:{id:'shop',price:10,quantity:20},supplier:{id:'supplier',price:8,quantity:999,dropship:true}};
const env={STRIPE_SECRET_KEY:'sk_test_mock',WO_RESERVATIONS:new KV(),WO_ORDERS:new KV(),INVENTORY_API:{async fetch(input,init={}){
 const u=new URL(String(input));
 if(u.pathname.endsWith('/item'))return Response.json({ok:true,item:stock[u.searchParams.get('id')]});
 if(u.pathname.endsWith('/shipping-quote')){quoteBody=JSON.parse(init.body);return Response.json(quoteOk?{ok:true,shippingFeeCents:615}:{ok:false,error:'Carrier unavailable'},{status:quoteOk?200:503});}
 throw Error(u.pathname);
}}};
const original=globalThis.fetch;globalThis.fetch=async(input,init)=>{assert.match(String(input),/api.stripe.com/);stripeBody=new URLSearchParams(init.body);return Response.json({id:'pi_mock',client_secret:'secret_mock'});};
const request=(items,method='shipping')=>worker.fetch(new Request('https://wo.test/api/cart/create-intent',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://themanapocket.com'},body:JSON.stringify({items,fulfillment:{method,name:'Mock customer',phone:'5555550100',shippingAddress:{line1:'1 Main St',city:'Seattle',state:'WA',zip:'98101'}}})}),env,{});
try{
 let r=await request([{id:'shop',qty:3,price:1}]);assert.equal(r.status,200);let data=await r.json();assert.equal(data.totals.subtotal,30);assert.equal(data.totals.shipping,6.15,'one quote, not three item-price fees');assert.equal(stripeBody.get('amount'),'3615');assert.equal(stripeBody.get('metadata[shippingFeeCents]'),'615');
 assert.deepEqual(quoteBody.items,[{itemId:'shop',quantity:3}]);
 r=await request([{id:'shop',qty:1},{id:'supplier',qty:1}]);assert.equal(r.status,200);data=await r.json();assert.deepEqual(quoteBody.items,[{itemId:'shop',quantity:1}],'supplier never enters the shop parcel');assert.ok(data.totals.supplierShipping>0,'existing supplier schedule is separate');assert.equal(data.totals.shipping,Math.round((6.15+data.totals.supplierShipping)*100)/100);
 quoteOk=false;stripeBody=null;r=await request([{id:'shop',qty:1}]);assert.equal(r.status,503);assert.equal(stripeBody,null,'no payment intent on a failed carrier quote');
 r=await request([{id:'shop',qty:1}],'pickup_fedway');assert.equal(r.status,200);assert.equal((await r.json()).totals.shipping,0,'pickup needs no carrier');
 console.log('Main checkout carrier totals, supplier separation, outage safety, Stripe metadata and free pickup passed');
}finally{globalThis.fetch=original;}
