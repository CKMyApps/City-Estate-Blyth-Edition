import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame,applyAction} from './engine.mjs';
const src=(await readFile(new URL('./worker.mjs',import.meta.url),'utf8'))
 .replace("import { DurableObject } from 'cloudflare:workers';","class DurableObject {}")
 .replace("import { createGame, applyAction } from './engine.mjs';","import { createGame, applyAction } from "+JSON.stringify(new URL('./engine.mjs',import.meta.url).href)+";")
 .replace("import html from '../index.html';","const html='test';")
 .replace("import qr from '../donate.webp';","const qr=new Uint8Array();")
 .replace("import logo from '../ckmyapps.png';","const logo=new Uint8Array();")
 .replace("import menuMusic from '../menu.mp3';","const menuMusic=new Uint8Array();")
 .replace("import menuBg from '../menu-bg.webp';","const menuBg=new Uint8Array();")
 .replace("import manifest from '../manifest.webmanifest';","const manifest='{}';")
 .replace("import serviceWorker from '../sw.js';","const serviceWorker='/* test */';")
 .replace("import icon192 from '../icon-192.png';","const icon192=new Uint8Array();")
 .replace("import icon512 from '../icon-512.png';","const icon512=new Uint8Array();")
 .replace("import iconMaskable from '../icon-maskable.png';","const iconMaskable=new Uint8Array();")
 .replace("import appleIcon from '../apple-touch-icon.png';","const appleIcon=new Uint8Array();");
const {default:worker,EstateRoom}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const rooms=new Map(),env={ROOMS:{getByName(name){if(!rooms.has(name)){let data;const sql={exec(query,...v){if(query.startsWith('SELECT'))return {toArray:()=>data?[{data}]:[]};if(query.startsWith('INSERT'))data=v[0];if(query.startsWith('DELETE'))data=undefined;return {toArray:()=>[]}}};rooms.set(name,new EstateRoom({storage:{sql,setAlarm:async()=>{}}},{}))}return rooms.get(name)}}};
const request=async(path,body,token)=>{const r=await worker.fetch(new Request('https://test.invalid'+path,{method:body===undefined?'GET':'POST',headers:token?{Authorization:'Bearer '+token}:{},body:body===undefined?undefined:JSON.stringify(body)}),env);return [r.status,await r.json()]};
let [status,a]=await request('/api/room',{theme:'blyth',name:'Host',variant:'quick'});assert.equal(status,200);assert.equal(a.count,1);assert.ok(a.token);const path='/api/room/'+a.code;
assert.equal((await request(path+'/start',{},a.token))[0],409);
let [,b]=await request(path+'/join',{name:'Guest'});assert.equal(b.seat,1);assert.equal(b.count,2);assert.notEqual(b.token,a.token);assert.equal((await request(path+'/start',{},b.token))[0],403);
let [,g]=await request(path+'/start',{},a.token);assert.equal(g.game.players.length,2);assert.equal(g.game.theme,'blyth');assert.equal(g.game.deck,undefined);assert.equal((await request(path+'/action',{action:'roll',revision:g.revision},b.token))[0],409);
const before=g.revision;[,g]=await request(path+'/action',{action:'roll',revision:g.revision},a.token);assert.equal(g.revision,before+1);
assert.equal((await request(path+'/action',{action:'roll',revision:before},a.token))[0],409);
if(g.game.phase==='buy'){[,g]=await request(path+'/action',{action:'buy',revision:g.revision},a.token);assert.equal(g.game.phase,'end')}
if(g.game.phase==='end'){[,g]=await request(path+'/action',{action:'next',revision:g.revision},a.token);assert.equal(g.game.turn,1)}
let [,view]=await request(path,undefined,b.token);assert.deepEqual(view.game,g.game);assert.equal(view.token,undefined);
let [,rejoined]=await request(path+'/join',{},b.token);assert.equal(rejoined.seat,1);
assert.equal((await request(path,undefined,'bad'))[0],401);
assert.equal((await request(path+'/join',{}))[0],409);
console.log('PASS: create room, join, host-only start, two-player state, authoritative roll, revision locking, purchase, next turn, reconnect, private tokens/deck.');
let e=createGame('blyth',2);e.phase='end';e.players[0].pos=24;e.players[0].detained=1;e=applyAction(e,0,'next');e.phase='end';e=applyAction(e,1,'next');assert.equal(e.phase,'detained');e=applyAction(e,0,'release');assert.equal(e.players[0].cash,1440);console.log('PASS: detention release, turn management.');

assert.equal(g.game.variant,'quick');assert.equal(g.game.players[0].playerName,'Host');assert.equal(g.game.players[1].playerName,'Guest');
let [,won]=await request(path+'/action',{action:'forfeit',revision:g.revision},b.token);assert.equal(won.game.phase,'won');assert.equal(won.game.winner,0);
let [,rematch]=await request(path+'/rematch',{},a.token);assert.equal(rematch.game.phase,'roll');assert.equal(rematch.game.players[1].out,false);assert.equal(rematch.game.variant,'quick');
console.log('PASS: names, quick mode, surrender, rematch.');

for(const [path,type] of [['/manifest.webmanifest','application/manifest+json'],['/sw.js','application/javascript'],['/icon-192.png','image/png'],['/icon-512.png','image/png'],['/icon-maskable.png','image/png'],['/apple-touch-icon.png','image/png']]){
 const r=await worker.fetch(new Request('https://test.invalid'+path),env);
 assert.equal(r.status,200);assert.ok(r.headers.get('Content-Type').startsWith(type));
 if(path==='/sw.js')assert.equal(r.headers.get('Service-Worker-Allowed'),'/');
}
console.log('PASS: PWA manifest, service worker and icon routes.');
