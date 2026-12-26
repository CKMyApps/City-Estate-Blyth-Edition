import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const origin='https://city-estate.example';
for(const base of ['', '/City-Estate-Blyth']){
const handlers=new Map(),stores=new Map();
let online=true,claimed=false;
class Req extends Request{constructor(input,opts){super(typeof input==='string'?new URL(input,origin):input,opts)}}
const key=r=>typeof r==='string'?new URL(r,origin).href:r.url;
const fetchMock=async req=>{if(!online)throw Error('offline');const path=new URL(key(req)).pathname;return new Response(path===base+'/menu.mp3'?'0123456789':'asset:'+path,{headers:{'Content-Type':path===base+'/menu.mp3'?'audio/mpeg':'text/plain'}})};
const caches={
 async open(name){if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {async addAll(requests){for(const req of requests)store.set(key(req),await fetchMock(req))},async put(req,r){store.set(key(req),r.clone())},async match(req){return store.get(key(req))?.clone()}}},
 async keys(){return [...stores.keys()]},async delete(name){return stores.delete(name)},async match(req,{cacheName}={}){return (await this.open(cacheName)).match(req)}
};
const self={registration:{scope:origin+base+'/'},location:{origin},clients:{async claim(){claimed=true}},addEventListener(type,fn){handlers.set(type,fn)}};
runInNewContext(await readFile(new URL('../sw.js',import.meta.url),'utf8'),{self,caches,Request:Req,Response,URL,fetch:fetchMock,console});
const lifecycle=async name=>{let wait;handlers.get(name)({waitUntil(p){wait=p}});await wait;};
const dispatch=async request=>{let promise;handlers.get('fetch')({request,respondWith(p){promise=p}});return promise?await promise:undefined};
await lifecycle('install');await lifecycle('activate');assert.ok(claimed);assert.equal((await caches.keys()).length,1);
online=false;
const nav={url:origin+base+'/?lang=el',method:'GET',mode:'navigate',headers:new Headers()};
assert.equal(await (await dispatch(nav)).text(),'asset:'+base+'/');
assert.equal(await (await dispatch(new Req(base+'/menu-bg.webp'))).text(),'asset:'+base+'/menu-bg.webp');
const audio=await dispatch(new Req(base+'/menu.mp3',{headers:{Range:'bytes=2-5'}}));assert.equal(audio.status,206);assert.equal(await audio.text(),'2345');
assert.equal(await dispatch(new Req('/api/room/123')),undefined);
assert.equal(await dispatch(new Req('/api/room',{method:'POST'})),undefined);
console.log('PASS: cache install, offline navigation, cached image, audio byte range, API bypass.');
}
const manifest=JSON.parse(await readFile(new URL('../manifest.webmanifest',import.meta.url),'utf8'));
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');assert.ok(manifest.icons.some(i=>i.purpose==='maskable'));
for(const icon of manifest.icons){const bytes=await readFile(new URL('../'+icon.src,import.meta.url));const size=Number(icon.sizes.split('x')[0]);assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size)}
console.log('PASS: manifest and icon dimensions.');
