import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../index.html', import.meta.url),'utf8').split('<script>')[1].split('</script>')[0];
const noop=()=>{};
function element(){return {style:{setProperty:noop},classList:{toggle:noop,add:noop,remove:noop},children:[],append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},replaceChildren(...a){this.children=a},setAttribute:noop,remove:noop,addEventListener:noop,querySelectorAll:()=>[],querySelector:()=>null}}
const ids={},document={body:element(),documentElement:element(),getElementById:id=>ids[id]??=element(),createElement:element,addEventListener:noop,createTextNode:String,querySelectorAll:()=>[]};
let opened;
runInNewContext(code+`
assert.equal($('homeBtns').children.length,7)
$('homeBtns').children.at(-1).onclick()
assert.equal(getOpened(),undefined);assert.ok($('dialog').children[1].textContent.includes('Athens'));$('dialog').children.at(-1).children[0].onclick();closeDialog();setup();start('blyth',3,'local')
assert.equal(board.length,32)
assert.equal(board.filter(t=>t.price).length,23)
assert.equal(board[31].en,'Croft Park')
assert.equal(cash(1500),'£1,500')
assert.equal(events.length,20)
selected=31;render();$('lang').onclick();runAction('roll')
assert.equal(G.lang,'el')
for(let k=0;k<30;k++){
 let g=EstateCore.createGame('blyth',2+k%3,{mode:'ai',variant:'quick',difficulty:['easy','normal','hard'][k%3]})
 for(let i=0;i<2000&&g.phase!=='won';i++){
 let [action,n]=EstateCore.aiMove(g)
 g=EstateCore.applyAction(g,EstateCore.currentActor(g),action,n)
 }
 assert.equal(g.phase,'won')
}
`,{assert,getOpened:()=>opened,structuredClone,document,window:{addEventListener:noop,open:u=>opened=u},navigator:{},location:new URL('file:///index.html'),URL,Audio:class{pause(){}},clearTimeout:noop,setTimeout:noop,alert:m=>{throw Error(m)},console});
assert.equal(opened,'https://city-estate.ckmyapps-cityestate.workers.dev/');
console.log('PASS: menu, original link, local board, GBP, language, roll, 30 Quick games.');
