/* Dependency-free controller integration test: real app/UI/crypto with a small
   DOM and in-memory storage adapter. Browser layout/native APIs are not tested. */
'use strict';
const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
class Node {
  constructor(tag, text = '') { this.tag = tag; this.children = []; this._text = text; this.className = ''; this.attrs = {}; this.events = {}; this.value = ''; this.classList = {add: (...c) => {this.className += ' ' + c.join(' ');}, remove:()=>{}}; }
  append(...nodes) { for(const n of nodes){ n.parent = this; this.children.push(n); } }
  replaceChildren(...nodes){ this.children=[]; this._text=''; this.append(...nodes); }
  get textContent(){ return this._text + this.children.map(n=>n.textContent).join(''); }
  set textContent(s){ this.replaceChildren(); this._text=String(s); }
  get lastChild(){return this.children.at(-1);}
  get firstChild(){return this.children[0];}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}
  addEventListener(k,fn){this.events[k]=fn;}
  remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
  querySelector(s){const m=s.match(/^\[name="(.*)"\]$/);return walk(this).find(n=>n.name===m?.[1]);}
  click(){this.onclick?.();this.events.click?.();}
}
const walk = n => [n,...n.children.flatMap(walk)];
const root = new Node('main'), toast = new Node('div'), importer = new Node('input');
const document = {getElementById:id=>({'app':root,'toast':toast,'import-file':importer}[id]),createElement:t=>new Node(t),createTextNode:t=>new Node('#text',t),addEventListener:()=>{}};
const state = new Map();
const storage = {get:async k=>state.get(k),put:async(k,v)=>state.set(k,v),commit:async(next,prev)=>{assert.equal(state.get('vault'),prev);state.set('vault',next);}};
const context = vm.createContext({document,HubStorage:storage,crypto:webcrypto,TextEncoder,TextDecoder,btoa,atob,URL,console,confirm:()=>true,setTimeout:()=>0,clearTimeout:()=>{},isSecureContext:true});
context.window=context;
function load(f){vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',f),'utf8'),context,{filename:f});}
const pause = () => new Promise(r=>setTimeout(r,10));
async function idle(){for(let i=0;i<500;i++){if(!root.attrs['aria-busy'])return;await pause();}throw Error('Action timed out');}
const nodes = () => walk(root);
const button = label => {const b=nodes().find(n=>n.tag==='button'&&n.textContent.trim()===label);assert(b,`missing button ${label}`);return b;};
const nav = label => {const b=nodes().find(n=>n.tag==='button'&&n.className.includes('nav-button')&&n.textContent.startsWith(label));assert(b);b.click();};
const input = name => {const i=nodes().find(n=>n.name===name);assert(i,`missing field ${name}`);return i;};
const rows = () => nodes().filter(n=>n.className==='account-row');
const row = value => {const b=rows().find(n=>n.textContent.includes(value));assert(b,`missing row ${value}`);return b;};
async function submit(){const f=nodes().find(n=>n.tag==='form');assert(f);(f.onsubmit||f.events.submit)({preventDefault(){}});await idle();}
const master='test-only master passphrase';
const set = values => {for(const [k,v] of Object.entries(values))input(k).value=v;};
const data = async()=>JSON.parse(JSON.stringify((await context.HubCrypto.open(state.get('vault'),master)).payload));
(async()=>{
  load('config.js');load('crypto.js');load('ui.js');
  // Start with a real schema-1 encrypted backup from the old app format.
  const old={schema:1,accounts:[{id:'old-one',category:'sites',name:'Demo Site',username:'first',password:'first-secret',url:'https://example.com',wallets:[{type:'Demo',number:'111'}]},{id:'old-two',category:'sites',name:' demo  SITE ',username:'legacy',password:'legacy-secret',wallets:[]},{id:'aff-one',category:'affiliate',name:'Demo Site',affiliateId:'AFF-1',wallets:[]}]};
  state.set('vault',(await context.HubCrypto.create(old,master)).envelope);
  load('app.js'); await pause();
  set({master});await submit();assert.equal(rows().length,1);assert(rows()[0].textContent.includes('2 accounts'));row('Demo Site').click();assert.equal(rows().length,2);
  button('Add account').click();assert.equal(input('name').value,'Demo Site');assert(input('name').readOnly);assert.equal(input('url').value,'https://example.com');for(const k of ['username','password','email','phone','account'])assert.equal(input(k).value,'');
  assert(!nodes().some(n=>n.name==='number'));
  set({account:'Third account',username:'third',password:'third-secret',email:'third@example.com',phone:'123'});button('Add wallet').click();set({type:'Test',number:'222'});await submit();
  let p=await data();assert.equal(p.accounts.length,4);assert.deepEqual(p.accounts.slice(0,3),old.accounts);assert.equal(p.accounts[3].wallets[0].number,'222');assert.notEqual(p.accounts[3].id,'old-one');assert(!root.textContent.includes('third-secret'));
  button('Back to accounts').click();assert.equal(rows().length,3);row('Third account').click();button('Edit account').click();set({username:'third-edited'});await submit();assert.equal((await data()).accounts[3].username,'third-edited');
  button('Add another account').click();button('Cancel').click();assert.equal(rows().length,3);assert.equal((await data()).accounts.length,4);
  nav('Affiliate');assert.equal(rows().length,1);row('Demo Site').click();assert.equal(rows().length,1);button('Add account').click();assert.equal(input('affiliateId').value,'');set({affiliateId:'AFF-2',account:'Second affiliate'});await submit();button('Back to accounts').click();assert.equal(rows().length,2);
  nav('Sites');const search=nodes().find(n=>n.type==='search');search.value='third-edited';search.events.input();assert.equal(rows().length,1);row('Demo Site').click();assert.equal(rows().length,3);row('Third account').click();button('Delete account').click();await idle();assert.equal(rows().length,2);p=await data();assert.equal(p.accounts.length,4);assert.deepEqual(p.accounts.slice(0,3),old.accounts);assert.equal(p.accounts[3].affiliateId,'AFF-2');
  // Moving one account by renaming it does not rename its siblings.
  row('legacy').click();button('Edit account').click();set({name:'Other site'});await submit();button('Back to accounts').click();assert.equal(rows().length,1);nav('Sites');assert.equal(rows().length,2);
  button('Lock').click();set({master});await submit();assert.equal(rows().length,2);row('Other site').click();row('legacy').click();button('Delete account').click();await idle();assert.equal(rows().length,1);
  console.log('PASS: legacy encrypted records, grouping, contextual add, independent credentials and wallets, affiliate separation, search, edit/move, cancel, individual and last-account delete, lock/reopen');
})().catch(e=>{console.error(e);process.exitCode=1;});
