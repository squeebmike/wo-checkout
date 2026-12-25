import assert from 'node:assert/strict';
import worker from '../worker.js';
import vm from 'node:vm';
const response=await worker.fetch(new Request('https://wo.test/wo-cart.js',{headers:{origin:'https://themanapocket.com'}}),{STRIPE_PUBLISHABLE_KEY:'pk_test',WO_RESERVATIONS:{get:async()=>null},WO_ORDERS:{get:async()=>null}},{});
const script=await response.text();
const start=script.indexOf('function woItemPurchaseNotes('),end=script.indexOf('function openWoLiveItemDetail(',start);
const context={URL,woItemImages:i=>[i.image],escapeHtml:s=>String(s??'').replaceAll('<','&lt;')};
vm.runInNewContext(script.slice(start,end)+';this.notes=woItemPurchaseNotes;',context);
const notes=context.notes({name:'Pikachu PSA 10',image:'https://tcgplayer-cdn.tcgplayer.com/product/1.jpg'},'/item/copy/slug');
assert.match(notes,/Reference image/);assert.match(notes,/not been recorded separately/);assert.match(notes,/Certificate number is not shown in this quick view/);assert.match(notes,/shipping-and-returns/);assert.match(notes,/\/item\/copy\/slug/);
assert.doesNotMatch(context.notes({name:'Raw card',image:'https://shop.example/actual.jpg'},'/item/raw/card'),/Reference image|grading details/i);
assert.match(context.notes({gradingCompany:'PSA',grade:'10',certNumber:'<cert>'},'/item/slab/card'),/Recorded grade: PSA 10/);
assert.match(context.notes({gradingCompany:'PSA',grade:'10',certNumber:'<cert>'},'/item/slab/card'),/&lt;cert>/);
console.log('Quick view photo/grade honesty, escaped certificate, policy and exact product link passed');

assert.match(context.notes({quantity:1},'/item/a'),/We ship tomorrow/);
assert.doesNotMatch(context.notes({quantity:999,dropship:true},'/item/a'),/We ship tomorrow/);
assert.doesNotMatch(context.notes({quantity:1,presaleShipsLater:true},'/item/a'),/We ship tomorrow/);
