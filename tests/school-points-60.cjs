/* Exercise the same DOM event handlers and local-save object used in the
 * actual workplace. Minimal DOM harness (not a real mobile/browser layout). */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
class E{
 constructor(tag){this.tag=tag;this.children=[];this.parent=null;this.dataset={};this.handlers={};this.classList={add:c=>this.className=((this.className||'')+' '+c)};this._text='';}
 append(...xs){for(const x of xs){x.remove();x.parent=this;this.children.push(x);}}
 appendChild(x){this.append(x);return x;}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
 contains(x){return this===x||this.children.some(c=>c.contains?.(x));}
 set innerHTML(v){this.children.forEach(x=>x.parent=null);this.children=[];this._text=v;}
 get innerHTML(){return this._text;}
 set textContent(v){this._text=v;}
 get textContent(){return this._text+this.children.map(x=>x.textContent||'').join('');}
 setAttribute(){}
 addEventListener(name,fn){this.handlers[name]=fn;}
 click(){if(!this.disabled)this.handlers.click?.();}
 query(fn){return fn(this)?this:this.children.map(x=>x.query?.(fn)).find(Boolean);}
 getContext(){return this.canvas?.getContext('2d');}
}
const head=new E('head'),body=new E('body'),document={head,createElement(tag){const e=new E(tag);if(tag==='canvas')e.canvas=createCanvas(100,137);return e;},getElementById(id){return body.query(x=>x.id===id)||head.query(x=>x.id===id);}};
const w={GANISASU_CHARACTER_POSES:{draw:()=>true,ready:()=>true}},ctx=vm.createContext({window:w,document,Math,console});
for(const f of ['school-quiz','wardrobe'])vm.runInContext(fs.readFileSync('js/engine/'+f+'.js','utf8'),ctx);
const Q=w.GANISASU_SCHOOL_QUIZ,W=w.GANISASU_WARDROBE;
let saves=0,stored=null,game={discovered:['ぶっち','たけっち','おふうっち','つむごん'],residents:[],wardrobe:{version:1,unlocked:['brick'],equipped:{'ぶっち':'brick'}}};
const save=()=>{stored=JSON.parse(JSON.stringify(game));saves++;};
const setup=()=>{Q.configure(game,save);W.configure(game,()=>({totalVisits:500,metadata:{groupOutings:{history:[{completed:true}]}}}),save);};
setup();assert.equal(Q.balance(),0);assert.equal(W.selected('ぶっち'),'brick');assert.equal(W.unlocked('brick'),true);assert.equal(W.unlocked('indigo'),false);assert.equal(W.buy('indigo'),false);assert.equal(saves,0);
const quizHost=new E('div'),shopHost=new E('div');body.append(quizHost,shopHost);
Q.renderQuiz(quizHost);
const school=quizHost.query(x=>x.id==='schoolQuiz');assert.ok(school);const initialRound=Q.question().round;
const correct=Q.question().question.correct,button=school.query(x=>x.dataset.choice===correct);assert.ok(button);button.click();assert.equal(Q.balance(),5);
button.click();assert.equal(Q.balance(),5);assert.equal(Q.answer(initialRound,correct),false);
Q.renderQuiz(quizHost);assert.equal(Q.balance(),5);
const n=saves;Q.renderQuiz(quizHost);assert.equal(saves,n);
game=JSON.parse(JSON.stringify(stored));setup();Q.renderQuiz(quizHost);assert.equal(Q.balance(),5);assert.equal(Q.question().choice,correct);assert.equal(Q.answer(initialRound,correct),false);
const answerNext=()=>{const old=Q.question();assert.equal(Q.next(old.round),true);assert.notEqual(Q.question().question.id,old.question.id);assert.equal(Q.next(old.round),false);assert.equal(Q.answer(Q.question().round,Q.question().question.correct),true);};
answerNext();assert.equal(Q.balance(),10);
W.renderShop(shopHost);const shop=shopHost.query(x=>x.id==='wardrobeShop');const buy=shop.query(x=>x.dataset.outfitId==='moss');assert.ok(buy);assert.equal(buy.disabled,false);buy.click();assert.equal(Q.balance(),0);assert.equal(W.unlocked('moss'),true);buy.click();assert.equal(Q.balance(),0);assert.equal(W.buy('moss'),false);
const equip=shop.query(x=>x.dataset.outfitId==='moss');equip.click();assert.equal(W.selected('ぶっち'),'moss');assert.equal(W.selected('たけっち'),'original');assert.equal(W.equip('ぶっち','original'),true);assert.equal(W.selected('ぶっち'),'original');assert.equal(Q.balance(),0);
assert.equal(W.equip('たけっち','indigo'),false);assert.equal(W.buy('indigo'),false);
assert.equal(W.equip('たけっち','brick'),true);
let old=Q.question();Q.next(old.round);let q=Q.question();assert.equal(Q.answer(q.round,(q.question.correct+1)%3),true);assert.equal(Q.balance(),0);assert.equal(Q.answer(q.round,q.question.correct),false);
const ids=new Set();
for(let i=0;i<24;i++){answerNext();ids.add(Q.question().question.id);}
assert.equal(ids.size,24);assert.equal(Q.balance(),120);
assert.equal(W.buy('indigo'),true);assert.equal(Q.balance(),90);assert.equal(W.buy('indigo'),false);assert.equal(Q.balance(),90);assert.equal(W.equip('つむごん','indigo'),true);
const fresh=['いおっち','とりごん','ひかりん'];
game.discovered.push(...fresh);W.renderShop(shopHost);
for(const name of fresh){
 const sel=shop.query(x=>x.id==='wardrobeCharacter');assert.ok(sel.children.some(o=>o.value===name),name+' selectable');
 sel.value=name;sel.handlers.change();const btn=shop.query(x=>x.dataset.outfitId==='indigo');assert.equal(btn.disabled,false);btn.click();
 assert.equal(W.selected(name),'indigo');assert.equal(Q.balance(),90);
 const originalBtn=shop.query(x=>x.dataset.outfitId==='original');originalBtn.click();assert.equal(W.selected(name),'original');
 const reEquip=shop.query(x=>x.dataset.outfitId==='indigo');reEquip.click();assert.equal(W.selected(name),'indigo');
}
game=JSON.parse(JSON.stringify(stored));setup();assert.equal(Q.balance(),90);assert.equal(W.selected('つむごん'),'indigo');assert.equal(W.selected('たけっち'),'brick');for(const name of fresh)assert.equal(W.selected(name),'indigo');
const original=game;game={discovered:['つむごん'],residents:[]};setup();assert.equal(Q.balance(),0);Q.start();Q.answer(Q.question().round,Q.question().question.correct);assert.equal(Q.balance(),5);assert.equal(original.schoolQuiz.points,90);assert.equal(original.wardrobe.equipped['つむごん'],'indigo');
// The completion reward is exclusive to Tsumugon and never a purchase.
W.renderShop(shopHost);let reward=shopHost.query(x=>x.dataset.outfitId==='icePrincess');assert.ok(reward&&reward.disabled);reward.click();assert.equal(W.selected('つむごん'),'original');
game.discovered=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん','いおっち','とりごん','ひかりん'];
W.renderShop(shopHost);reward=shopHost.query(x=>x.dataset.outfitId==='icePrincess');assert.ok(reward&&!reward.disabled);reward.click();assert.equal(W.selected('つむごん'),'icePrincess');assert.equal(Q.balance(),5);
const completedSel=shopHost.query(x=>x.id==='wardrobeCharacter');completedSel.value='ぶっち';completedSel.handlers.change();assert.ok(!shopHost.query(x=>x.dataset.outfitId==='icePrincess'));assert.equal(W.equip('ぶっち','icePrincess'),false);
const entry=fs.readFileSync('js/world-v10.js','utf8'),html=fs.readFileSync('index.html','utf8');assert.ok(html.indexOf('school-quiz.js')<html.indexOf('wardrobe.js'));assert.ok(entry.includes("type==='library'&&V10.boxWorldPreview&&window.GANISASU_SCHOOL_QUIZ"));assert.ok(entry.includes('window.GANISASU_SCHOOL_QUIZ.renderQuiz(quizHost)'));assert.ok(entry.includes('window.GANISASU_SCHOOL_QUIZ?.configure(game,()=>saveV10())'));
console.log('PASS school points',JSON.stringify({uniqueQuestions:ids.size,points:90,saves,oldOwnership:true,reload:true,uiHandlers:true,demoIsolation:true}));
