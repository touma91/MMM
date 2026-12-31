/* Opt-in, disposable roster showcase. The real game's storage object is never
 * read or written here (including its single-writer ownership key). Only
 * this page sees an in-memory storage. Reload starts a fresh fixture. */
(()=>{
'use strict';
const query=new URLSearchParams(location.search);
const staging=window.GANISASU_DEVELOPMENT_PREVIEW===true||/\/dev\/(?:index\.html)?$/.test(location.pathname||'');
if(!staging&&(query.get('boxworld')!=='preview'||query.get('roster')!=='showcase'))return;
const emptyTrial=query.get('resetTrial')==='1';
const roster=window.GANISASU_ROSTER, memory=new Map(), now=Date.now();
const storage=Object.freeze({
 getItem(key){return memory.has(String(key))?memory.get(String(key)):null;},
 setItem(key,value){memory.set(String(key),String(value));},
 removeItem(key){memory.delete(String(key));},
 clear(){memory.clear();},
 key(i){return [...memory.keys()][i]??null;},
 get length(){return memory.size;}
});
try{
 Object.defineProperty(window,'localStorage',{value:storage,writable:false,configurable:false});
 if(window.localStorage!==storage)throw Error('Could not isolate showcase storage');
}catch(error){
 // The parser is still at the first script in the head: stop the game from
 // booting at all if this environment cannot supply disposable storage.
 document.open();
 document.write('<!doctype html><html lang="ja"><meta charset="utf-8"><p>おためしモードの保存隔離ができないため、このページではゲームを起動しません。</p></html>');
 document.close();
 return;
}
const people=(emptyTrial?[]:roster.allEntries).map((e,i)=>({id:'demo-'+e.id,name:e.name,face:e.face,desc:'広場で暮らす仲間。',traits:{},joined:now,mood:'のんびり',wx:350+(i%3)*42,wy:1190+Math.floor(i/3)*40,x:43+(i%3)*5,y:85+Math.floor(i/3)*3,path:[],moving:false}));
storage.setItem('uchino_minna_tchi_v01',JSON.stringify({name:'たまごっち',stage:0,age:0,care:0,residents:people,discovered:emptyTrial?[]:roster.allNames,stats:{hunger:70,happy:65,energy:80,clean:80,love:0},traits:{},events:[],log:[],last:now,born:false}));
window.GANISASU_ROSTER_DEMO=Object.freeze({storage,emptyTrial});
})();
