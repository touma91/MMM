/* Test-facing controls only. A selected final form is a disposable test
 * fixture, not an evolution rule, unlock, or real save mutation. */
(()=>{
'use strict';
if(!window.GANISASU_ROSTER_DEMO)return;
const R=window.GANISASU_ROSTER, G=window.GANISASU_CARE_GROWTH,count=R.allNames.length;
const panel=document.createElement('aside');panel.className='roster-showcase';panel.setAttribute('aria-label',count+'人おためしモード');
const note=document.createElement('b');note.textContent=count+'人おためしモード';
const desc=document.createElement('p');desc.textContent=count+'人の最終進化をすぐ確認できる、保存されない試遊です。通常のセーブデータには影響しません。';
const controls=document.createElement('div'),select=document.createElement('select');select.id='rosterPreviewSelect';select.setAttribute('aria-label','育成で確認するキャラクター');
for(const entry of R.allEntries){const o=document.createElement('option');o.value=entry.name;o.textContent=entry.name;select.append(o);}
const button=document.createElement('button');button.type='button';button.id='rosterPreviewCare';button.textContent='最終進化を確認';
button.onclick=()=>{
 const name=select.value;if(!R.get(name))return;
 const stamp=Date.now();
 Object.assign(s,{name,stage:3,age:0,care:7,stats:{hunger:95,happy:95,energy:95,clean:95,love:35},
 traits:{},events:[],log:[],growth:{version:1,phase:3,total:7,stageCare:0,startedAt:stamp-G.RULES.reduce((sum,r)=>sum+r.duration,0),stageAt:stamp,lastAt:stamp,decayAt:stamp,lastAction:null,lastCare:{},values:{hunger:95,happy:95,energy:95,clean:95,love:35},egg:'normal',identity:name,result:name}});
 if(!s.discovered.includes(name))s.discovered.push(name);
 window.showView('care');window.render();window.animatePet('cheer');
};
controls.append(select,button);panel.append(note,desc,controls);
document.querySelector('.mainnav').insertAdjacentElement('afterend',panel);
})();
