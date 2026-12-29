// City Estate: Blyth Edition • shared game logic.
const themes={blyth:['Blyth','Blyth']};
const streets={blyth:["Cowpen Road", "Church Street", "Blyth Golf Club", "Waterloo Road", "Bowes Street", "Regent Street", "Bridge Street", "Market Place", "Blyth High Light", "South Beach", "Blyth Battery", "Blyth Beach", "Ridley Park", "Belgrave Crescent", "Wensleydale Terrace", "Quay Road", "The Commissioners Quay Inn", "Port of Blyth", "Plessey Road", "The Masons Arms", "Croft Park"].map(n=>[n,n])};
const JAIL=16, RELEASE=60, START_BONUS=160;
function makeBoard(theme){let i=0;const specials={0:['start','Start','Αφετηρία','➜'],4:['event','Chance','Τύχη','✦'],8:['rest','Free Parking','Δωρεάν στάθμευση','P'],11:['fee','Income Tax','Φόρος εισοδήματος','£'],13:['transport','Blyth Bebside railway station','Blyth Bebside railway station','↔'],16:['jail','Jail / Visiting','Φυλακή / Επίσκεψη','▤'],20:['event','Chance','Τύχη','✦'],23:['fee','Service Fee','Τέλος υπηρεσιών','−'],24:['gojail','Go to Jail','Πήγαινε φυλακή','↪'],26:['transport','Blyth bus station','Blyth bus station','↔'],28:['event','Chance','Τύχη','✦']};
 return Array.from({length:32},(_,p)=>{if(specials[p]){let [kind,en,el,sym]=specials[p];return {kind,en,el,sym,price:kind==='transport'?200:0,rent:kind==='transport'?35:0}}let group=Math.floor(i/3),[en,el]=streets[theme][i],price=80+group*40+(i%3)*15;i++;return{kind:'land',en,el,group,price,rent:Math.round(price*.12),build:50+group*15}})}
const events=[["Croft Park ticket sales", "Εισιτήρια στο Croft Park", 110], ["Repairs on Plessey Road", "Έργα στην Plessey Road", -65], ["Market Place profits", "Κέρδη από το Market Place", 75], ["Golf club dues", "Συνδρομή στο Blyth Golf Club", -35], ["Ridley Park festival", "Φεστιβάλ στο Ridley Park", 140], ["Bus station lighting", "Φωτισμός του σταθμού λεωφορείων", -45], ["Quiz night at The Masons Arms", "Νίκη στο κουίζ του The Masons Arms", 80], ["Boat insurance", "Ασφάλιση σκάφους", -55], ["Quayside stall sales", "Πωλήσεις στην προκυμαία", 95], ["Beach hut repairs", "Επισκευή παραλιακής καμπίνας", -40], ["Offshore wind dividend", "Μέρισμα από υπεράκτιο αιολικό πάρκο", 120], ["Missed the train at Bebside", "Έχασες το τρένο στο Bebside", -30], ["Spartans cup run", "Πρόκριση των Spartans στο Κύπελλο", 160], ["High Light restoration", "Συντήρηση του High Light", -70], ["Blyth Battery open day", "Ημέρα επισκεπτών στο Blyth Battery", 60], ["Croft Park floodlight repairs", "Επισκευή προβολέων του Croft Park", -85], ["Beach clean-up award", "Βραβείο καθαρισμού παραλίας", 45], ["Market stall permit", "Άδεια πάγκου στην αγορά", -50], ["Full house at The Commissioners Quay Inn", "Πληρότητα στο The Commissioners Quay Inn", 100], ["Quay repairs", "Επισκευή προκυμαίας", -95]];
function shuffleCards(){let a=events.map((_,i)=>i);for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function normalizeGame(g){g.difficulty??='normal';g.variant??='classic';g.auction??=null;g.offer??=null;g.lastResult??=null;g.players.forEach((p,i)=>{p.token??=i;p.playerName??='';});return g}
export function currentActor(g){return g.phase==='auction'?g.auction.actor:g.phase==='trade'?g.offer.to:g.turn}
export function createGame(theme,count,options={}){
 if(!Object.hasOwn(themes,theme)||!Number.isInteger(count)||count<2||count>4)throw Error('Invalid game setup');
 const board=makeBoard(theme),mode=options.mode||'online';return normalizeGame({version:2,lang:options.lang||'en',theme,mode,turn:0,phase:'roll',dice:[1,1],players:Array.from({length:count},(_,i)=>({id:i,cash:1500,pos:0,ai:mode==='ai'&&i>0,out:false,detained:0,playerName:String(options.names?.[i]||'').trim().slice(0,24),token:Number.isInteger(options.token)?(i+Math.max(0,Math.min(3,options.token)))%4:i})),deck:shuffleCards(),lastCard:null,assets:board.map(()=>({owner:null,level:0,pledged:false})),houses:32,hotels:12,log:[],round:1,winner:null,difficulty:['easy','normal','hard'].includes(options.difficulty)?options.difficulty:'normal',variant:options.variant==='quick'?'quick':'classic'});
}
export function applyAction(state,seat,action,index){
 state=normalizeGame(structuredClone(state));
 if(state.phase==='won'||state.players[seat]?.out||!state.players[seat]||(action!=='forfeit'&&currentActor(state)!==seat))throw Error('NOT_YOUR_TURN');
 let G=structuredClone(state),board=makeBoard(G.theme),selected=0;
 const tr=(en,el)=>G.lang==='el'?el:en,cash=n=>'£'+n;
 const name=p=>p.playerName||tr('Player','Παίκτης')+' '+(p.id+1),cur=()=>G.players[G.turn],title=t=>tr(t.en,t.el);
 const note=s=>{G.log.unshift(s);G.log=G.log.slice(0,45)},render=()=>{},schedule=()=>{},storage={get:(k,d)=>d,set:()=>true};
function drawCard(p){if(!G.deck.length)G.deck=shuffleCards();let idx=G.deck.pop(),[en,el,n]=events[idx];G.lastCard={idx,player:p.id};note(tr(en,el));if(n>0){p.cash+=n;note(name(p)+' +'+cash(n))}else pay(p,-n)}
function jailAction(payFee){let p=cur();if(G.phase!=='detained'||!p.detained)return;if(payFee){if(p.cash<RELEASE)return;p.cash-=RELEASE;note(name(p)+' −'+cash(RELEASE));p.detained=0;G.phase='roll'}else{p.detained=0;G.phase='end';note(name(p)+' · '+tr('released after skipping a turn','αποφυλακίστηκε χάνοντας μία σειρά'))}render();schedule()}

function rentAt(i){let a=G.assets[i],t=board[i];if(a.pledged)return 0;if(t.kind==='transport')return t.rent*(1+G.assets.filter((v,j)=>j!==i&&board[j].kind==='transport'&&v.owner===a.owner&&!v.pledged).length);return t.rent*(1+a.level*2+(a.level===0&&monopoly(i)?1:0))}
function monopoly(i){let t=board[i],a=G.assets[i];return t.kind==='land'&&a.owner!==null&&G.assets.every((x,j)=>board[j].group!==t.group||x.owner===a.owner&&!x.pledged)}
function pay(p,amount,recipient=null){p.cash-=amount;if(recipient!==null)G.players[recipient].cash+=amount;note(name(p)+' −'+cash(amount)+(recipient!==null?' → '+name(G.players[recipient]):''));if(p.cash<0){G.phase='debt';G.debtor=p.id;G.creditor=recipient;return false}return true}
function land(){let p=cur(),i=p.pos,t=board[i],a=G.assets[i];G.phase='end';G.lastCard=null;note(name(p)+' · '+title(t));if(t.price&&a.owner===null)G.phase='buy';else if(t.price&&a.owner!==p.id){let r=rentAt(i);if(r)pay(p,r,a.owner)}else if(t.kind==='fee')pay(p,i===11?90:55);else if(t.kind==='event')drawCard(p);else if(t.kind==='gojail'){p.pos=JAIL;selected=JAIL;p.detained=1;note(name(p)+' · '+tr('sent to jail','οδηγήθηκε στη φυλακή'))}else if(t.kind==='jail')note(tr('Just visiting','Απλή επίσκεψη'));else if(t.kind==='rest')note(tr('Free parking — no payment','Δωρεάν στάθμευση — χωρίς πληρωμή'));render();schedule()}
function buy(){let p=cur(),i=p.pos,t=board[i];if(G.phase!=='buy'||G.assets[i].owner!==null||p.cash<t.price)return;p.cash-=t.price;G.assets[i].owner=p.id;note(name(p)+' '+tr('bought','αγόρασε')+' '+title(t));G.phase='end';render();schedule()}
function decline(){if(G.phase!=='buy')return;let i=cur().pos;G.auction={property:i,bid:0,leader:null,actor:G.turn,active:G.players.filter(p=>!p.out&&p.cash>=10).map(p=>p.id)};G.phase='auction';note(tr('Auction: ','Δημοπρασία: ')+title(board[i]));if(!G.auction.active.includes(G.turn))auctionAdvance(G.turn);}
function closeAuction(){let a=G.auction;if(a.leader!==null){let p=G.players[a.leader];p.cash-=a.bid;G.assets[a.property].owner=p.id;note(name(p)+' '+tr('won auction: ','κέρδισε δημοπρασία: ')+title(board[a.property])+' '+cash(a.bid))}else note(tr('No bids.','Χωρίς προσφορές.'));G.auction=null;G.phase='end'}
function auctionAdvance(from){let a=G.auction;a.active=a.active.filter(i=>i===a.leader||(!G.players[i].out&&G.players[i].cash>=a.bid+10));let candidates=a.active.filter(i=>i!==a.leader);if(!candidates.length){closeAuction();return}for(let n=1;n<=G.players.length;n++){let i=(from+n)%G.players.length;if(candidates.includes(i)){a.actor=i;return}}}
function auctionBid(value){let a=G.auction;if(G.phase!=='auction'||!a||!Number.isSafeInteger(value)||value<a.bid+10||value>G.players[seat].cash||!a.active.includes(seat))return;a.bid=value;a.leader=seat;note(name(G.players[seat])+' · '+cash(value));auctionAdvance(seat)}
function auctionPass(){let a=G.auction;if(G.phase!=='auction'||!a||seat===a.leader)return;a.active=a.active.filter(i=>i!==seat);auctionAdvance(seat)}
function tradable(i,owner){return i===null||(Number.isInteger(i)&&i>=0&&i<32&&G.assets[i].owner===owner&&!G.assets[i].pledged&&!G.assets[i].level)}
function offerTrade(o){if(!['roll','end'].includes(G.phase)||!o||typeof o!=='object')return;let {to,give,take,giveCash,takeCash}=o;let p=G.players[seat],q=G.players[to];if(!Number.isInteger(to)||to===seat||!q||q.out||!Number.isSafeInteger(giveCash)||!Number.isSafeInteger(takeCash)||giveCash<0||takeCash<0||giveCash>p.cash||takeCash>q.cash||!tradable(give,seat)||!tradable(take,to)||(give===null&&take===null&&!giveCash&&!takeCash))return;G.offer={from:seat,to,give,take,giveCash,takeCash,previous:G.phase};G.phase='trade';note(name(p)+' · '+tr('trade offer to ','πρόταση ανταλλαγής σε ')+name(q))}
function tradeAnswer(accept){if(G.phase!=='trade'||!G.offer)return;let o=G.offer,p=G.players[o.from],q=G.players[o.to];if(accept){if(!tradable(o.give,p.id)||!tradable(o.take,q.id)||p.cash<o.giveCash||q.cash<o.takeCash)return;p.cash+=o.takeCash-o.giveCash;q.cash+=o.giveCash-o.takeCash;if(o.give!==null)G.assets[o.give].owner=q.id;if(o.take!==null)G.assets[o.take].owner=p.id;note(tr('Trade accepted.','Η ανταλλαγή έγινε.'))}else note(tr('Trade declined.','Η ανταλλαγή απορρίφθηκε.'));G.phase=o.previous;G.offer=null}
function eliminate(id){let p=G.players[id];if(p.out)return;if(G.creditor!==null&&G.creditor!==undefined&&G.debtor===id&&p.cash<0)G.players[G.creditor].cash+=p.cash;p.out=true;p.cash=0;G.assets.forEach(a=>{if(a.owner===id){if(a.level===5)G.hotels++;else G.houses+=a.level;a.owner=null;a.level=0;a.pledged=false}});note(name(p)+' · '+tr('left the game','αποχώρησε'))}
function wealth(p){return p.cash+G.assets.reduce((n,a,i)=>n+(a.owner===p.id?Math.round(board[i].price*(a.pledged?.5:1))+a.level*(board[i].build||0):0),0)}
function finish(id){G.winner=id;G.phase='won';G.auction=null;G.offer=null}
function forfeit(){eliminate(seat);let alive=G.players.filter(p=>!p.out);if(alive.length===1){finish(alive[0].id);return}if(G.phase==='trade'&&(G.offer.from===seat||G.offer.to===seat)){let prev=G.offer.previous;G.offer=null;G.phase=prev}if(G.phase==='auction'){let a=G.auction;a.active=a.active.filter(i=>i!==seat);if(a.leader===seat){a.leader=null;a.bid=0}if(G.turn===seat){G.auction=null;G.phase='end';next();return}auctionAdvance(seat);return}if(G.turn===seat){G.phase='end';next()}}

function canBuild(i,p){let a=G.assets[i],t=board[i];if(t.kind!=='land'||a.owner!==p.id||!monopoly(i)||a.level>=5||p.cash<t.build)return false;let levels=G.assets.filter((x,j)=>board[j].group===t.group).map(x=>x.level);return a.level===Math.min(...levels)&&(a.level===4?G.hotels>0:G.houses>0)}
function build(i,p){if(!canBuild(i,p))return;let a=G.assets[i],t=board[i];p.cash-=t.build;if(a.level===4){G.hotels--;G.houses+=4}else G.houses--;a.level++;note(name(p)+' '+tr('developed','αναβάθμισε')+' '+title(t));render()}
function mortgage(i,p){let a=G.assets[i];if(a.owner!==p.id||a.pledged||a.level||G.assets.some((x,j)=>board[j].group===board[i].group&&board[i].kind==='land'&&x.level>0))return;a.pledged=true;p.cash+=Math.floor(board[i].price/2);note(tr('Mortgage: ','Υποθήκη: ')+title(board[i]));if(G.phase==='debt'&&p.cash>=0)G.phase='end';render()}
function redeem(i,p){let a=G.assets[i],cost=Math.ceil(board[i].price*.55);if(a.owner!==p.id||!a.pledged||p.cash<cost)return;p.cash-=cost;a.pledged=false;render()}
function sell(i,p){let a=G.assets[i],t=board[i];if(a.owner!==p.id||!a.level)return;let max=Math.max(...G.assets.filter((x,j)=>board[j].group===t.group).map(x=>x.level));if(a.level!==max||(a.level===5&&G.houses<4))return;if(a.level===5){G.hotels++;G.houses-=4}else G.houses++;a.level--;p.cash+=Math.floor(t.build/2);if(G.phase==='debt'&&p.cash>=0)G.phase='end';render()}
function bankrupt(){if(G.phase!=='debt')return;eliminate(G.turn);G.phase='end';next()}
function next(){if(G.phase!=='end')return;let alive=G.players.filter(p=>!p.out);if(alive.length===1){finish(alive[0].id);let s=storage.get('estate-stats',{games:0,wins:0});s.games++;if(!alive[0].ai)s.wins++;storage.set('estate-stats',s);render();return}do{G.turn=(G.turn+1)%G.players.length;if(!G.turn)G.round++}while(cur().out);if(G.variant==='quick'&&G.round>15){finish(alive.sort((a,b)=>wealth(b)-wealth(a)||b.cash-a.cash||a.id-b.id)[0].id);return}G.phase=cur().detained?'detained':'roll';G.lastCard=null;selected=cur().pos;render();schedule()}

 function roll(){let p=cur();if(G.phase!=='roll')return;G.dice=[1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)];let total=G.dice[0]+G.dice[1];for(let n=0;n<total;n++){p.pos=(p.pos+1)%32;if(p.pos===0){p.cash+=START_BONUS;note(name(p)+' +'+cash(START_BONUS))}}land()}
 const manage=['roll','end','debt'].includes(G.phase);
 if(['build','sell','mortgage','redeem'].includes(action)&&(!manage||!Number.isInteger(index)||index<0||index>=board.length))throw Error('INVALID_ACTION');
 switch(action){
 case 'roll':roll();break;
 case 'buy':buy();break;
 case 'decline':decline();break;
 case 'bid':auctionBid(index);break;
 case 'auctionPass':auctionPass();break;
 case 'offer':offerTrade(index);break;
 case 'accept':tradeAnswer(true);break;
 case 'reject':tradeAnswer(false);break;
 case 'forfeit':forfeit();break;
 case 'next':next();break;
 case 'release':jailAction(true);break;
 case 'skip':jailAction(false);break;
 case 'build':if(G.phase==='debt')throw Error('INVALID_ACTION');build(index,cur());break;
 case 'sell':sell(index,cur());break;
 case 'mortgage':mortgage(index,cur());break;
 case 'redeem':redeem(index,cur());break;
 case 'bankrupt':bankrupt();break;
 default:throw Error('INVALID_ACTION');
 }
 if(JSON.stringify(state)===JSON.stringify(G))throw Error('INVALID_ACTION');
 return G;
}

export function aiMove(g){let i=currentActor(g),p=g.players[i],b=makeBoard(g.theme),d=g.difficulty||'normal',reserve=d==='easy'?370:d==='hard'?90:220;const assetValue=k=>k===null?0:b[k].price;
if(g.phase==='auction'){let a=g.auction,limit=Math.min(p.cash-reserve,Math.round(b[a.property].price*(d==='hard'?1.25:d==='easy'?.72:1)));return a.bid+10<=limit?['bid',a.bid+10]:['auctionPass']}
if(g.phase==='trade'){let o=g.offer;return [assetValue(o.give)+o.giveCash>=assetValue(o.take)+o.takeCash*(d==='hard'?1.12:1)?'accept':'reject']}
if(g.phase==='roll'){for(let k=0;k<32;k++){let a=g.assets[k],t=b[k];if(d!=='easy'&&t.kind==='land'&&a.owner===i&&!a.pledged&&a.level<5&&p.cash>reserve+t.build&&g.assets.every((x,j)=>b[j].group!==t.group||x.owner===i&&!x.pledged)&&a.level===Math.min(...g.assets.filter((x,j)=>b[j].group===t.group).map(x=>x.level))&&(a.level===4?g.hotels:g.houses)>0)return ['build',k]}return ['roll']}
if(g.phase==='buy')return [p.cash>=b[p.pos].price+reserve?'buy':'decline'];if(g.phase==='detained')return [p.cash>=60+reserve?'release':'skip'];if(g.phase==='end')return ['next'];if(g.phase==='debt'){for(let k=0;k<32;k++){let a=g.assets[k],t=b[k];if(a.owner!==i||!a.level)continue;if(a.level===Math.max(...g.assets.filter((x,j)=>b[j].group===t.group).map(x=>x.level))&&(a.level!==5||g.houses>=4))return ['sell',k]}for(let k=0;k<32;k++){let a=g.assets[k],t=b[k];if(a.owner===i&&!a.level&&!a.pledged&&!g.assets.some((x,j)=>t.kind==='land'&&b[j].group===t.group&&x.level>0))return ['mortgage',k]}return ['bankrupt']}return ['next']}
export {makeBoard,events};
