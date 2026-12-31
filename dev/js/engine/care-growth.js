/* Hybrid growth: elapsed time decides when; care style decides who.
 * Pure model with injected timestamps. No storage, DOM or real clock access. */
(()=>{
'use strict';
const RULES=Object.freeze([
 Object.freeze({duration:10_000,care:2,actions:['warm','voice']}),
 Object.freeze({duration:60_000,care:5,actions:['food','play','bath','sleep','chat','study','train']})
]);
const ROSTER=window.GANISASU_ROSTER;
const OFFICIAL=ROSTER?.names||Object.freeze(['ぶっち','たけっち']);
const ELIGIBLE=Object.freeze(ROSTER?ROSTER.entries.filter(e=>e.condition!==null).map(e=>e.name):['ぶっち','たけっち']);
const RATES={hunger:.12,happy:.04,energy:.05,clean:.025};
const clamp=(v)=>Math.min(100,Math.max(0,Number(v)||0));
const valid=(s)=>s.growth?.version===1&&s.growth.phase===s.stage&&s.growth.total===s.care&&Number.isFinite(s.growth.stageAt)&&Number.isFinite(s.growth.lastAt)&&s.growth.values&&s.growth.lastCare;
function create(s,stamp){
 if(s.stage!==0||s.care!==0)return null;
 s.growth={version:1,routeVersion:3,phase:0,total:0,stageCare:0,startedAt:stamp,stageAt:stamp,lastAt:stamp,decayAt:stamp,lastAction:null,lastCare:{},actionCounts:{},values:{...s.stats},egg:null,identity:null,result:null};
 return s.growth;
}
function adopt(s,stamp){if(valid(s))return s.growth;return s.stage===0&&s.care===0?create(s,stamp):null;}
function view(s,stamp){
 if(!valid(s))return null;
 const g=s.growth,rule=RULES[g.phase];if(!rule)return {finished:true,elapsed:Math.max(0,g.stageAt-g.startedAt),phase:g.phase};
 const now=stamp<g.lastAt?g.lastAt:stamp;
 const remaining=Math.max(0,rule.duration-(now-g.stageAt));
 return {phase:g.phase,elapsed:Math.max(0,now-g.startedAt),remaining,stageCare:g.stageCare,required:rule.care,timeProgress:1-remaining/rule.duration,careProgress:Math.min(1,g.stageCare/rule.care),actions:rule.actions,ready:remaining===0&&g.stageCare>=rule.care};
}
function clock(g,stamp){
 // A backwards wall-clock correction preserves already earned progress and
 // action history instead of freezing the egg until the old date returns.
 if(stamp<g.lastAt){
  const delta=stamp-g.lastAt;
  for(const key of ['startedAt','stageAt','decayAt'])g[key]+=delta;
  if(Number.isFinite(g.lastAction))g.lastAction+=delta;
  for(const k of Object.keys(g.lastCare))g.lastCare[k]+=delta;
 }
 g.lastAt=stamp;
}
function sync(s){
 const g=s.growth;
 for(const [k,v] of Object.entries(g.values))s.stats[k]=Math.round(clamp(v));
 s.last=g.lastAt;
 s.age=Math.floor(Math.max(0,(g.phase===3?g.stageAt:g.lastAt)-g.startedAt)/86_400_000);
}
// Existing hybrid saves recorded traits with fixed increments. Recover their
// exact action counts once, before the player takes the first Ver.45 action.
// Never overwrite discoveries, already revealed identities or resident data.
function counts(s){
 const g=s.growth;
 if(g.actionCounts&&typeof g.actionCounts==='object')return g.actionCounts;
 const n=(key,scale=1)=>Math.max(0,Math.floor((Number(s.traits?.[key])||0)/scale));
 const play=n('active',2);
 g.actionCounts={food:n('food',2),play,bath:n('clean',2),sleep:n('lazy'),chat:Math.max(0,Math.floor((n('social')-play)/3)),study:n('smart',2),train:0};
 return g.actionCounts;
}
function chooseRoster(s,list){
 const c=counts(s),n=k=>Math.max(0,Number(c[k])||0);
 // Fresh eggs can discover the two new pairs when both actions have been
 // cared for at least twice. Existing in-progress eggs retain their original
 // nine-route rule; weak new pairs never replace an old fallback route.
 const ranks=list.filter(e=>{
  const rule=ROSTER.get(e.name)?.condition;
  return !rule?.newRoute||(s.growth.routeVersion>=(rule.routeVersion||2)&&rule.actions.every(k=>n(k)>=2));
 }).map(e=>{
  const rule=ROSTER.get(e.name).condition,primary=rule.actions.map(n);
  const total=primary.reduce((a,b)=>a+b,0),min=Math.min(...primary);
  const pair=primary.length===2,bonus=rule.bonus?Math.min(2,n(rule.bonus)):0;
  // Strong combinations (2+2 or more) outrank single-action routes.
  // A single-action route must have at least 3 matching cares to qualify.
  // Otherwise use the closest supported combination without forcing extra care.
  const tier=pair&&min>=2?3:!pair&&total>=3?2:pair&&min>=1?1:0;
  const score=pair?(tier>=1?total+min*.5+bonus*.25:total*.5):total;
  return {e,tier,score,newRoute:!!rule.newRoute,unfound:!s.discovered.includes(e.name)};
 });
 ranks.sort((a,b)=>b.tier-a.tier||b.score-a.score||Number(a.newRoute)-Number(b.newRoute)||Number(b.unfound)-Number(a.unfound));
 return ranks[0]?.e||null;
}
function choose(s,catalog){
 const g=s.growth;
 const egg=ROSTER?.unlockedEggs?.(s.world?.unlockedEggs)?.find(e=>e.id===g.egg);
 const secretName=egg?.name||(g.egg==='tsumugon'&&s.world?.unlockedEggs?.includes('つむごん')?'つむごん':null);
 if(secretName){const special=catalog.find(e=>e.name===secretName);if(special)return special;}
 const list=ELIGIBLE.map(name=>catalog.find(e=>e.name===name)).filter(Boolean);
 if(ROSTER)return chooseRoster(s,list);
 // Compatibility with the standalone legacy model, which has no roster.
 const score=e=>{
  const weights=e.w||{};
  const bonus=e.name==='たけっち'?'passion':e.name==='ぶっち'?'friend':null;
  return Object.entries(weights).reduce((sum,[key,w])=>sum+(Number(s.traits[key])||0)*w,0)+(bonus&&s.events.includes(bonus)?8:0);
 };
 return list.sort((a,b)=>score(b)-score(a))[0]||null;
}
// Reveal only at final evolution. A v1 adolescence save keeps its already
// revealed identity, even if its later care would otherwise select another.
function reveal(s,catalog){
 const g=s.growth;
 const existing=catalog.find(e=>e.name===g.identity);
 const winner=existing||choose(s,catalog);
 if(!winner)return null;
 g.identity=winner.name;s.name=winner.name;return winner;
}
function finish(s,g,readyAt,catalog){
 const winner=reveal(s,catalog);if(!winner)return null;
 s.discovered=[...new Set([...s.discovered,winner.name])];g.result=winner.name;
 s.stage=g.phase=3;g.stageAt=readyAt;g.stageCare=0;
 return {phase:3,name:winner.name};
}
function tick(s,stamp,catalog){
 if(!valid(s))return {changed:false,transition:null};
 const g=s.growth,before=JSON.stringify(s.stats),beforeName=s.name,beforeIdentity=g.identity;
 if(g.phase===3){sync(s);return {changed:before!==JSON.stringify(s.stats),transition:null};}
 clock(g,stamp);
 // Existing v1 adolescence means the egg and child requirements were
 // already met. Preserve its identity, stats, history and elapsed time;
 // the removed adolescent stage must never require more care or waiting.
 if(g.phase===2){
  const transition=finish(s,g,stamp,catalog);
  sync(s);return {changed:!!transition,transition};
 }
 const mins=Math.max(0,stamp-g.decayAt)/60_000;
 if(g.phase>0)for(const [k,r] of Object.entries(RATES)){
  // No illness, death, negative trait or irreversible outcome from absence.
  // The same continuous decay applies whether the app is open or closed.
  const old=clamp(g.values[k]);g.values[k]=Math.max(Math.min(old,20),old-mins*r);
 }
 g.decayAt=stamp;
 const rule=RULES[g.phase];let transition=null;
 if(rule&&stamp-g.stageAt>=rule.duration&&g.stageCare>=rule.care){
  // If the app was closed after enough care, preserve the actual time at
  // which this stage became ready. The next stage still needs its own care.
  const readyAt=Math.max(g.stageAt+rule.duration,Number.isFinite(g.lastAction)?g.lastAction:g.stageAt);
  if(g.phase===1)transition=finish(s,g,readyAt,catalog);
  else{
   s.stage=++g.phase;g.stageAt=readyAt;g.stageCare=0;g.lastCare={};g.lastAction=null;
   transition={phase:s.stage};
  }
 }
 sync(s);return {changed:before!==JSON.stringify(s.stats)||beforeName!==s.name||beforeIdentity!==g.identity||!!transition,transition};
}
function wait(s,type,stamp){
 if(!valid(s)||!RULES[s.stage]?.actions.includes(type))return Infinity;
 // All stage-appropriate actions are immediately repeatable. Historical
 // lastAction/lastCare timestamps remain for save compatibility and growth timing.
 return 0;
}
const change=(g,k,v)=>{g.values[k]=clamp((Number(g.values[k])||0)+v);};
const trait=(s,k,v)=>{s.traits[k]=(Number(s.traits[k])||0)+v;};
function act(s,type,stamp,catalog){
 const before=tick(s,stamp,catalog);
 if(before.transition||!valid(s)||s.stage===3||wait(s,type,stamp)>0)return {accepted:false,transition:before.transition};
 const g=s.growth,events=s.events;
 if(s.stage===0&&g.total===0&&g.egg===null)g.routeVersion=3;
 if(s.stage===0&&g.egg===null)g.egg=ROSTER?.normalizeEgg?.(s.world?.selectedEgg,s.world?.unlockedEggs)??(s.world?.selectedEgg==='tsumugon'&&s.world?.unlockedEggs?.includes('つむごん')?'tsumugon':'normal');
 const actionCounts=s.stage===1?counts(s):null;
 let message;
 switch(type){
  case 'warm':change(g,'happy',6);message='たまごをそっとあたためたよ。';break;
  case 'voice':change(g,'happy',6);message='たまごに声をかけたら、少し揺れたよ。';break;
  case 'food':change(g,'hunger',28);change(g,'happy',7);trait(s,'food',2);message='おいしいごはんを食べた！';break;
  case 'play':change(g,'happy',20);change(g,'energy',-10);trait(s,'active',2);trait(s,'social',1);message='いっぱい遊んだ！';break;
  case 'bath':change(g,'clean',35);change(g,'happy',5);trait(s,'clean',2);message='おふろでさっぱりした！';break;
  case 'sleep':change(g,'energy',28);change(g,'hunger',-5);trait(s,'lazy',1);message='ぐっすり休んで元気になった。';break;
  case 'chat':change(g,'happy',12);trait(s,'social',3);message='おしゃべりして仲良くなった！';break;
  case 'study':change(g,'happy',5);change(g,'energy',-6);trait(s,'smart',2);message='新しいことを覚えた！';break;
  case 'train':change(g,'happy',8);change(g,'energy',-12);trait(s,'active',2);trait(s,'training',1);message='トレーニングで体をきたえた！';break;
  default:return {accepted:false};
 }
 if(actionCounts)actionCounts[type]=(Number(actionCounts[type])||0)+1;
 change(g,'love',5);
 if(type==='play'&&s.traits.active>=4&&!events.includes('passion')){events.push('passion');message='🔥 好きなことに夢中！ 熱中イベントが発生！';}
 if((type==='chat'||type==='play')&&s.traits.social>=4&&!events.includes('friend')){events.push('friend');message='🎉 仲間と過ごすのが大好き！ 交流イベントが発生！';}
 if(type==='study'&&s.traits.smart>=4&&!events.includes('curious')){events.push('curious');message='💡 好奇心いっぱい！ 発見イベントが発生！';}
 g.lastAction=stamp;g.lastCare[type]=stamp;g.stageCare++;s.care=++g.total;
 sync(s);const after=tick(s,stamp,catalog);
 return {accepted:true,message,transition:after.transition};
}
window.GANISASU_CARE_GROWTH={RULES,OFFICIAL,ELIGIBLE,valid,create,adopt,view,tick,act,wait,choose};
})();
