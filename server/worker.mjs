import { DurableObject } from 'cloudflare:workers';
import { createGame, applyAction } from './engine.mjs';
import html from '../index.html';
import qr from '../donate.webp';
import logo from '../ckmyapps.png';
import menuMusic from '../menu.mp3';
import menuBg from '../menu-bg.webp';
import manifest from '../manifest.webmanifest';
import serviceWorker from '../sw.js';
import icon192 from '../icon-192.png';
import icon512 from '../icon-512.png';
import iconMaskable from '../icon-maskable.png';
import appleIcon from '../apple-touch-icon.png';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
const token=()=>crypto.randomUUID()+crypto.randomUUID();
const validCode=s=>/^[0-9A-F]{12}$/.test(s);
const TTL=7*24*60*60*1000;
const safeName=n=>typeof n==='string'?n.trim().slice(0,24):'';
function result(room,seat,secret){return {members:room.tokens.map((_,i)=>({name:room.names?.[i]||'',online:Date.now()-(room.lastSeen?.[i]||0)<20000})),variant:room.variant||'classic',code:room.code,seat,count:room.tokens.length,theme:room.theme,revision:room.revision,game:room.game?{...room.game,deck:undefined}:null,...(secret?{token:secret}:{})}}
export class EstateRoom extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS room (id INTEGER PRIMARY KEY, data TEXT NOT NULL)')}
 load(){const row=this.ctx.storage.sql.exec('SELECT data FROM room WHERE id=1').toArray()[0];return row?JSON.parse(row.data):null}
 save(r){this.ctx.storage.sql.exec('INSERT OR REPLACE INTO room (id,data) VALUES (1,?)',JSON.stringify(r))}
 async alarm(){this.ctx.storage.sql.exec('DELETE FROM room')}
 async call(op,params,auth){
  let r=this.load();
  if(op==='create'){
   if(r)return {error:'CODE_CONFLICT',status:409};
   if(!['blyth'].includes(params.theme))return {error:'INVALID_BOARD',status:400};
   const secret=token();r={code:params.code,theme:params.theme,tokens:[secret],names:[safeName(params.name)],lastSeen:[Date.now()],variant:params.variant==='quick'?'quick':'classic',revision:1,game:null};this.save(r);await this.ctx.storage.setAlarm(Date.now()+TTL);return result(r,0,secret);
  }
  if(!r)return {error:'ROOM_NOT_FOUND',status:404};
  r.names??=r.tokens.map(()=> '');r.lastSeen??=r.tokens.map(()=>0);r.variant??='classic';let seat=r.tokens.indexOf(auth);
  if(op==='join'){
   if(seat>=0){r.lastSeen[seat]=Date.now();this.save(r);return result(r,seat)}
   if(r.game)return {error:'GAME_STARTED',status:409};
   if(r.tokens.length>=4)return {error:'ROOM_FULL',status:409};
   const secret=token();r.tokens.push(secret);r.names.push(safeName(params.name));r.lastSeen.push(Date.now());r.revision++;this.save(r);await this.ctx.storage.setAlarm(Date.now()+TTL);return result(r,r.tokens.length-1,secret);
  }
  if(seat<0)return {error:'JOIN_FIRST',status:401};
  if(op==='read'){if(Date.now()-r.lastSeen[seat]>8000){r.lastSeen[seat]=Date.now();this.save(r)}return result(r,seat)}
  r.lastSeen[seat]=Date.now();
  if(op==='start'){
   if(seat!==0)return {error:'HOST_ONLY',status:403};
   if(r.game)return result(r,seat);
   if(r.tokens.length<2)return {error:'NEED_TWO_PLAYERS',status:409};
   r.game=createGame(r.theme,r.tokens.length,{names:r.names,variant:r.variant});
  }else if(op==='rematch'){
   if(seat!==0)return {error:'HOST_ONLY',status:403};
   if(r.game?.phase!=='won')return {error:'INVALID_ACTION',status:409};
   r.game=createGame(r.theme,r.tokens.length,{names:r.names,variant:r.variant});
  }else if(op==='action'){
   if(!r.game)return {error:'GAME_NOT_STARTED',status:409};
   if(params.revision!==r.revision)return {error:'STALE_STATE',status:409};
   try{r.game=applyAction(r.game,seat,params.action,params.index)}catch(e){return {error:e.message,status:409}}
  }else return {error:'INVALID_ACTION',status:400};
  r.revision++;this.save(r);await this.ctx.storage.setAlarm(Date.now()+TTL);return result(r,seat)
 }
}
export default {
 async fetch(request,env){
  const u=new URL(request.url),p=u.pathname;
  if(request.method==='GET'&&(p==='/'||p==='/index.html'))return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
  if(request.method==='GET'&&p==='/donate.webp')return new Response(qr,{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=86400'}});
  if(request.method==='GET'&&p==='/ckmyapps.png')return new Response(logo,{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'}});
  if(request.method==='GET'&&p==='/menu.mp3')return new Response(menuMusic,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=86400'}});
  if(request.method==='GET'&&p==='/menu-bg.webp')return new Response(menuBg,{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=86400'}});
  if(request.method==='GET'&&p==='/manifest.webmanifest')return new Response(manifest,{headers:{'Content-Type':'application/manifest+json; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}});
  if(request.method==='GET'&&p==='/sw.js')return new Response(serviceWorker,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-cache','Service-Worker-Allowed':'/','X-Content-Type-Options':'nosniff'}});
  const icons={'/icon-192.png':icon192,'/icon-512.png':icon512,'/icon-maskable.png':iconMaskable,'/apple-touch-icon.png':appleIcon};
  if(request.method==='GET'&&Object.hasOwn(icons,p))return new Response(icons[p],{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'}});
  if(p==='/api/health')return json({ok:true,edition:'blyth',version:'0.1.2'});
  if(!p.startsWith('/api/room'))return json({error:'NOT_FOUND'},404);
  const origin=request.headers.get('Origin');if(origin&&origin!==u.origin)return json({error:'INVALID_ORIGIN'},403);
  let params={};
  if(request.method==='POST'){
   if(Number(request.headers.get('Content-Length')||0)>4096)return json({error:'TOO_LARGE'},413);
   try{const raw=await request.text();if(raw.length>4096)return json({error:'TOO_LARGE'},413);params=raw?JSON.parse(raw):{};if(!params||typeof params!=='object'||Array.isArray(params))throw Error()}catch{return json({error:'INVALID_JSON'},400)}
  }
  const auth=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');
  if(p==='/api/room'&&request.method==='POST'){
   for(let i=0;i<3;i++){const roomCode=code(),stub=env.ROOMS.getByName(roomCode),res=await stub.call('create',{...params,code:roomCode},'');if(res.error==='CODE_CONFLICT')continue;return json(res,res.status||200)}
   return json({error:'TRY_AGAIN'},503)
  }
  const m=p.match(/^\/api\/room\/([A-F0-9]{12})(?:\/(join|start|action|rematch))?$/);
  if(!m||!validCode(m[1]))return json({error:'INVALID_ROOM'},400);
  const op=m[2]||'read';
  if((op==='read'&&request.method!=='GET')||(op!=='read'&&request.method!=='POST'))return json({error:'INVALID_METHOD'},405);
  const res=await env.ROOMS.getByName(m[1]).call(op,params,auth);return json(res,res.status||200)
 }
};
