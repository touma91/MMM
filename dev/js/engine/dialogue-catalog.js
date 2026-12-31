/* Extensible original conversation catalogue. Universal lines are fictional
   game dialogue. Character and named-pair entries below are supplied by the owner;
   no additional personal catchphrases are inferred. */
(()=>{
'use strict';
const common=[
 {id:'how-are-you',topic:'近況',lines:[[0,'最近、調子どう？'],[1,'ぼちぼちだよ！'],[0,'それならよかった！']]},
 {id:'nice-day',topic:'日常',lines:[[0,'今日もいい感じだね！'],[1,'のんびりいこう！']]},
 {id:'what-doing',topic:'日常',lines:[[0,'何してたの？'],[1,'この辺をぶらぶら！']]},
 {id:'bump-into',topic:'挨拶',lines:[[0,'お、会ったね！'],[1,'やっほー！']]},
 {id:'slow-day',topic:'日常',lines:[[0,'たまにはのんびりもいいね'],[1,'ほんとだね〜']]},
 {id:'park',topic:'広場',lines:[[0,'広場、賑やかになってきたね'],[1,'みんなで過ごせるっていいね']]},
 {id:'see-you',topic:'日常',lines:[[0,'また会ったら話そうね'],[1,'もちろん！']]},
 {id:'feeling-good',topic:'近況',lines:[[0,'今日はどんな気分？'],[1,'なんだかごきげん！']]},
 {id:'relax',topic:'日常',lines:[[0,'いい息抜きになるね'],[1,'こういう時間も大事だね']]},
 {id:'friends',topic:'交流',lines:[[0,'話せてよかった！'],[1,'こちらこそ！']]},
 {id:'walk-more',topic:'お散歩',lines:[[0,'ちょっと散歩してみようかな'],[1,'いいね！気分転換しよう']]},
 {id:'small-joy',topic:'ちょっとした幸せ',lines:[[0,'今日も楽しいことあるといいね'],[1,'うん、楽しみ！']]},
 {id:'social-thanks',topic:'交流',lines:[[0,'話してると元気出るね'],[1,'ありがとう！また話そう']]},
 {id:'favorite-place',topic:'広場',lines:[[0,'お気に入りの場所は見つかった？'],[1,'まだまだ見て回りたいな']]}
];
const situational=[
 {id:'morning',topic:'朝の挨拶',period:'morning',oncePerDay:true,weight:7,lines:[[0,'おはよう！'],[1,'おはよう！よく眠れた？'],[0,'うん、いい一日にしよう！']]},
 {id:'daytime',topic:'昼の挨拶',period:'day',oncePerDay:true,weight:3,lines:[[0,'こんにちは！'],[1,'こんにちは！今日はどう？']]},
 {id:'evening',topic:'夕方の挨拶',period:'evening',oncePerDay:true,weight:6,lines:[[0,'今日もおつかれさま！'],[1,'もう夕方だね、ひと休みしよう！']]},
 {id:'night',topic:'夜の挨拶',period:'night',oncePerDay:true,weight:5,lines:[[0,'こんばんは！'],[1,'夜の広場もいいね！']]},
 {id:'late-night',topic:'おやすみの挨拶',period:'late-night',oncePerDay:true,weight:6,lines:[[0,'もうこんな時間だね！'],[1,'おやすみ！また明日ね〜']]},
 {id:'night-lights',topic:'夜のひと休み',period:'night',weight:3,lines:[[0,'ゆっくりできる時間だね'],[1,'夜はのんびりしよう！']]},
 {id:'hungry',topic:'食事の話',need:'hungry',weight:4,lines:[[0,'お腹すいてきたな〜'],[1,'何か食べたくなるね！']]},
 {id:'tired',topic:'休憩の話',need:'tired',weight:4,lines:[[0,'ちょっと疲れたなぁ'],[1,'無理せず休もうね']]},
 {id:'bench',topic:'ベンチで休憩',place:'rest',weight:6,lines:[[0,'ここ、落ち着くね'],[1,'座ってると楽だね〜']]},
 {id:'bench2',topic:'のんびり',place:'rest',weight:4,lines:[[0,'もう少し休憩しよう'],[1,'いいね、ゆっくりしよう']]},
 {id:'picnic',topic:'ピクニック',place:'picnic',weight:7,lines:[[0,'外で食べるとおいしいね！'],[1,'気持ちいいね〜']]},
 {id:'picnic2',topic:'テーブルで談笑',place:'picnic',weight:5,lines:[[0,'パラソルの下、快適だね'],[1,'のんびりできるね！']]},
 {id:'fountain',topic:'噴水のそば',place:'fountain',weight:6,lines:[[0,'噴水の音、いいね'],[1,'ずっと眺めていたくなるね']]},
 {id:'pond',topic:'滝の池',place:'pond',weight:6,lines:[[0,'滝が涼しそう！'],[1,'水の音って落ち着くね']]},
 {id:'wisteria',topic:'藤棚',place:'wisteria',weight:6,lines:[[0,'藤の花、きれいだね'],[1,'ここで休むの好きだな〜']]},
 {id:'meal',topic:'フードコートで食事',place:'meal',weight:7,lines:[[0,'これ、おいしいね！'],[1,'うん、幸せ〜！']]},
 {id:'meal2',topic:'同じテーブル',place:'meal',weight:5,lines:[[0,'一緒に食べると楽しいね'],[1,'また食べに来たいね！']]},
 {id:'bath',topic:'温泉',place:'bath',weight:7,lines:[[0,'いい湯だな〜'],[1,'すっかり温まったね']]},
 {id:'bath-rest',topic:'お風呂上がり',place:'bath-rest',weight:7,lines:[[0,'お風呂、気持ちよかった！'],[1,'ひと休みしようね']]},
 {id:'after-play',topic:'遊びの話',recent:'play',weight:4,lines:[[0,'遊具って楽しいね！'],[1,'また遊びに行きたいね']]},
 {id:'after-ride',topic:'乗り物の話',recent:'ride',weight:4,lines:[[0,'乗り物、楽しいね！'],[1,'広場を上から見るのもいいね']]},
 {id:'after-food',topic:'食事の話',recent:'food',weight:4,lines:[[0,'またご飯食べに行きたいね'],[1,'おいしいもの食べたい！']]},
 {id:'after-bath',topic:'温泉の話',recent:'bath',weight:4,lines:[[0,'たまに温泉もいいね'],[1,'気分転換になるよね！']]},
 {id:'tea-first',topic:'カフェでお茶',place:'tea',weight:8,lines:[[0,'お茶でも飲んでひと休み！'],[1,'あったかくて落ち着くね']]},
 {id:'tea-cup',topic:'カフェでお茶',place:'tea',weight:8,lines:[[0,'いい香りだね〜'],[1,'ゆっくり味わおう']]},
 {id:'tea-chat',topic:'カフェでおしゃべり',place:'tea',weight:8,lines:[[0,'最近何か楽しいことあった？'],[1,'こうして会えるのが楽しいよ'],[0,'またお茶しようね！']]},
 {id:'tea-break',topic:'カフェで休憩',place:'tea',weight:6,lines:[[0,'たまにはゆっくりお茶するのもいいね'],[1,'時間がたつのを忘れちゃうね']]},
 {id:'bath-chat',topic:'湯船でのんびり',place:'bath',weight:8,lines:[[0,'お風呂で話すと気楽だね'],[1,'湯気まで気持ちいい〜！']]},
 {id:'bath-today',topic:'湯船でおしゃべり',place:'bath',weight:8,lines:[[0,'今日はどんな一日だった？'],[1,'いろいろ楽しかったよ！'],[0,'明日ものんびりいこう']]},
 {id:'bath-soak',topic:'温泉',place:'bath',weight:8,lines:[[0,'もう少し入っていこうかな'],[1,'そうだね、ゆっくり温まろう']]},
 {id:'bath-rest-milk',topic:'湯上がりの休憩',place:'bath-rest',weight:8,lines:[[0,'温泉の後は休憩したくなるね'],[1,'飲み物でも飲んでのんびりしよ']]},
 {id:'bath-rest-friends',topic:'湯上がりの会話',place:'bath-rest',weight:6,lines:[[0,'一緒にお風呂入れて楽しかった！'],[1,'また来ようね']]},
 {id:'meal-favorite',topic:'カフェで食事',place:'meal',weight:7,lines:[[0,'何がおいしかった？'],[1,'どれもおいしくて迷うね！']]},
 {id:'rest-view',topic:'ベンチで談笑',place:'rest',weight:7,lines:[[0,'ここから広場がよく見えるね'],[1,'みんな楽しそうだね']]},
 {id:'rest-plans',topic:'休憩しながら',place:'rest',weight:6,lines:[[0,'次はどこに行こうか？'],[1,'休んだらまた遊びに行こう！']]},
 {id:'picnic-chat',topic:'ピクニック',place:'picnic',weight:7,lines:[[0,'こうして外で食べるの楽しいね'],[1,'お腹も気持ちも満たされるね']]},
 {id:'fountain-break',topic:'噴水のそば',place:'fountain',weight:7,lines:[[0,'しばらくここで眺めようか'],[1,'うん、涼しくていいね']]},
 {id:'wisteria-chat',topic:'藤棚で休憩',place:'wisteria',weight:6,lines:[[0,'お花、よく見ると色が違うね'],[1,'きれいだなあ']]},
 {id:'after-ride-look',topic:'遊んだあと',recent:'ride',weight:5,lines:[[0,'高いところから見た景色、よかったね'],[1,'また乗りたいな！']]}
];
// Add an entry later: {id, topic, character:'name', lines:[[0,text],[1,reply]]}
// Role 0 is the named character. For a pair, role 0/1 follow names order.
const character=[
 {id:'butchi-thanks',topic:'ぶっちの口癖',character:'ぶっち',weight:4,lines:[[1,'今日もおつかれさま！'],[0,'ありがとーま']]},
 {id:'butchi-work-done',topic:'ぶっちの口癖',character:'ぶっち',preferredPeriod:'evening',weight:4,lines:[[0,'おしごとおわったぞーい'],[1,'おつかれさま！']]},
 {id:'takecchi-noticed',topic:'たけっちの口癖',character:'たけっち',weight:4,lines:[[1,'あ、そういうことか！'],[0,'気づいたんや(笑)']]},
 {id:'takecchi-agrees',topic:'たけっちの口癖',character:'たけっち',weight:4,lines:[[1,'のんびりするのもいいね'],[0,'そんまほれな']]},
 // The quoted owner phrases retain their exact wording and speaker. Other
 // participants' lines are ordinary fictional conversation setup.
 {id:'ketsucchi-thanks',topic:'けつっちの返し',character:'けつっち',weight:6,lines:[[1,'ありがとう！'],[0,'ｼｭｯｼｭｯﾎﾟｯﾎﾟﾏﾃﾞｲｴﾖｰ‼︎']]},
 {id:'kazukicchi-enough',topic:'かずきっちの口癖',character:'かずきっち',weight:4,lines:[[1,'ちょっと調子に乗りすぎたかな？'],[0,'その辺にしとけ']]},
 {id:'kazukicchi-survived',topic:'かずきっちの口癖',character:'かずきっち',need:'tired',weight:6,lines:[[1,'大丈夫だった？'],[0,'ぎり耐えたー']]},
 {id:'kazukicchi-hot',topic:'うれしい出来事',character:'かずきっち',goodMoment:true,weight:8,lines:[[1,'いいことあったね！'],[0,'あっちぃー！']]},
 {id:'totocchi-work-done',topic:'ととっちの仕事終わり',character:'ととっち',preferredPeriod:'evening',weight:4,lines:[[0,'お仕事終わったぞーい'],[1,'おつかれさま！']]},
 {id:'totocchi-donmai',topic:'ととっちの口癖',character:'ととっち',weight:4,lines:[[1,'ちょっとうまくいかなかったな〜'],[0,'んまっ！どんまぁ〜い！']]},
 {id:'totocchi-face-shake',topic:'ととっちの無言の煽り',character:'ととっち',groundOnly:true,weight:6,lines:[[1,'ねえ、聞いてる？'],[0,'','head-shake'],[1,'ちょっと（笑）']]}
];
const pair=[
 {id:'takecchi-butchi-bath-invite',topic:'温泉に誘う',names:['たけっち','ぶっち'],action:'butchi_takecchi_sauna',weight:10,
  lines:[[0,'どうせ暇でしょ？'],[1,'風呂行こかー']]}
];
const banks={common,situational,character,pair};
const played=(arr,id)=>arr.some(e=>['playground','carousel','ferris'].includes(e)&&id==='play'||['carousel','ferris'].includes(e)&&id==='ride'||['picnic','cafe'].includes(e)&&id==='food'||e==='onsen'&&id==='bath');
function period(minutes){
 const m=((Number(minutes)||0)%1440+1440)%1440;
 return m>=330&&m<600?'morning':m>=600&&m<1020?'day':m>=1020&&m<1140?'evening':m>=1140&&m<1320?'night':'late-night';
}
// Unlike the sped-up plaza clock, greetings follow the device's local civil
// time. Read it on each interaction (no hardcoded JST, no cached startup hour).
function localTime(stamp=Date.now()){
 let d=new Date(stamp);if(!Number.isFinite(d.getTime()))d=new Date(Date.now());
 const minute=d.getHours()*60+d.getMinutes(),pad=n=>String(n).padStart(2,'0');
 return {date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),minute,period:period(minute)};
}
function greeting(stamp=Date.now()){
 return {morning:'おはよう！',day:'こんにちは！',evening:'今日もおつかれさま！',night:'こんばんは！','late-night':'おやすみ！ゆっくり休んでね。'}[localTime(stamp).period];
}
// New events carry their original local date. Legacy events from real games
// have epoch-ms timestamps; old fixtures with no such timestamp are retained
// in the log but cannot reliably count as a greeting on today's local date.
function greetingDate(e){return e.realDate||(Number.isFinite(e.at)&&e.at>=946684800000?localTime(e.at).date:null);}
// The visible event list is intentionally short; keep only today's small
// per-pair greeting record in save metadata so a busy ten-person plaza
// doesn't repeat the same greeting after earlier conversations scroll off.
function recordGreeting(world,event){
 if(!event?.pairKey||!event.realDate||!situational.some(x=>x.oncePerDay&&x.id===event.dialogueId))return;
 world.metadata=world.metadata||{};
 let daily=world.metadata.greetingDay;
 if(!daily||daily.date!==event.realDate||!daily.pairs||typeof daily.pairs!=='object')daily=world.metadata.greetingDay={date:event.realDate,pairs:{}};
 const list=Array.isArray(daily.pairs[event.pairKey])?daily.pairs[event.pairKey]:[];
 if(!list.includes(event.dialogueId))daily.pairs[event.pairKey]=[...list,event.dialogueId];
}
function pairKey(a,b){return [String(a.id),String(b.id)].sort().join('|');}
function context(a,b,world,place,stamp=Date.now(),wallStamp=Date.now()){
 const n=[a.ai?.needs||{},b.ai?.needs||{}],last=[a.ai?.lastFacility,b.ai?.lastFacility].filter(Boolean);
 // Positive activity contexts only: a shared enjoyable visit or having
 // finished one. No arbitrary boost from unrelated passing greetings.
 const goodMoment=['meal','tea','picnic','bath-rest','fountain','pond','wisteria'].includes(place)||[a,b].some(r=>r.name==='かずきっち'&&Number.isFinite(r.ai?.lastGoodAt)&&stamp>=r.ai.lastGoodAt&&stamp-r.ai.lastGoodAt<=30000);
 const local=localTime(wallStamp),key=pairKey(a,b),daily=world.metadata?.greetingDay;
 const greetedToday=daily?.date===local.date&&Array.isArray(daily.pairs?.[key])?daily.pairs[key]:[];
 return {day:world.clock?.day||1,minute:world.clock?.minutes??480,period:local.period,realDate:local.date,realMinute:local.minute,realPeriod:local.period,place:place||null,
  hungry:n.some(x=>Number.isFinite(x.satiety)&&x.satiety<56),tired:n.some(x=>Number.isFinite(x.energy)&&x.energy<50),
  recent:last,goodMoment,key,greetedToday};
}
function choose(a,b,ctx,history=[],random=Math.random){
 const recent=history.filter(e=>['conversation','pair-action'].includes(e.type)&&e.pairKey===ctx.key);
 const previous=recent.slice(-3).map(e=>e.dialogueId),today=recent.filter(e=>ctx.realDate&&greetingDate(e)===ctx.realDate);
 const candidates=[];
 for(const [kind,items] of Object.entries(banks))for(const t of items){
  if((t.action||null)!==(ctx.action||null))continue;
  if(!t?.id||!Array.isArray(t.lines)||t.lines.length<2||t.lines.some(l=>!Array.isArray(l)||![0,1].includes(l[0])||typeof l[1]!=='string'||(!l[1].trim()&&l[2]!=='head-shake')||l[2]&&l[2]!=='head-shake'))continue;
  if(t.period&&t.period!==ctx.period||t.place&&t.place!==ctx.place||t.need&&!ctx[t.need]||t.recent&&!played(ctx.recent,t.recent)||t.goodMoment&&!ctx.goodMoment||t.groundOnly&&ctx.place&&ctx.place!=='passing')continue;
  if(t.oncePerDay&&(ctx.greetedToday?.includes(t.id)||today.some(e=>e.dialogueId===t.id)))continue;
  let roles=[a,b];
  if(kind==='character'){if(t.character===b.name)roles=[b,a];else if(t.character!==a.name)continue;}
  else if(kind==='pair'){if(t.names?.length!==2)continue;if(t.names[0]===b.name&&t.names[1]===a.name)roles=[b,a];else if(t.names[0]!==a.name||t.names[1]!==b.name)continue;}
  let weight=Number(t.weight)|| (kind==='common'?2:kind==='situational'?4:5);if(t.preferredPeriod===ctx.period)weight*=1.8;
  if(ctx.place&&ctx.place!=='passing'&&!t.place)weight*=.20;
  if(previous.includes(t.id))weight*=.04;
  candidates.push({kind,t,roles,weight});
 }
 if(!candidates.length)return null;
 const greetings=(!ctx.place||ctx.place==='passing')&&!ctx.action?candidates.filter(c=>c.t.oncePerDay&&c.t.period===ctx.period):[];const pool=greetings.length?greetings:candidates;
 let score=random()*pool.reduce((s,c)=>s+c.weight,0),selected=pool.at(-1);
 for(const c of pool){score-=c.weight;if(score<=0){selected=c;break;}}
 const {t,kind}=selected;let roles=selected.roles;
 if(['common','situational'].includes(kind)&&random()<.5)roles=[roles[1],roles[0]];
 const turns=t.lines.map(([role,text,motion])=>({speakerId:String(roles[role].id),speaker:String(roles[role].name),text:text.trim().slice(0,48),...(motion?{motion}:{})}));
 return {id:t.id,category:kind,topic:t.topic||'日常会話',action:t.action||null,turns};
}
function build(selected,ctx,stamp,duration=6500){
 const turns=selected.turns,step=duration/turns.length;
 return {id:ctx.key+':'+stamp,dialogueId:selected.id,category:selected.category,topic:selected.topic,pairKey:ctx.key,day:ctx.day,minute:ctx.minute,
  realDate:ctx.realDate,realMinute:ctx.realMinute,realPeriod:ctx.realPeriod,place:ctx.place,action:selected.action||null,pairIds:[...new Set(turns.map(t=>t.speakerId))],startAt:stamp,until:stamp+duration,turns:turns.map((t,i)=>({...t,startAt:Math.round(stamp+step*i),until:Math.round(stamp+step*(i+1))}))};
}
// A late-arrival greeting is a standalone, timed spoken turn, not a
// fabricated two-resident chat. Group travel remains authoritative.
const LATE_COOLDOWN=180000,LATE_SPEECH_MS=3200;
function canLateArrival(world,r,stamp){
 const last=world?.metadata?.kazukicchiLateArrivalAt;
 return !!(world&&r?.name==='かずきっち'&&r.ai&&Number.isFinite(stamp)&&(!Number.isFinite(last)||stamp<last||stamp-last>=LATE_COOLDOWN));
}
function lateArrival(world,r,stamp,wallStamp=Date.now()){
 const a=r?.ai;
 if(!canLateArrival(world,r,stamp)||a.mode!=='group-arrived'||!a.groupToken||a.dialogue||a.personalSpeech?.groupToken===a.groupToken)return 0;
 const local=localTime(wallStamp),until=stamp+LATE_SPEECH_MS,turn={speakerId:String(r.id),speaker:r.name,text:'ぎり耐えた〜',startAt:stamp,until};
 a.personalSpeech={...turn,groupToken:a.groupToken};a.bubble='';a.bubbleUntil=0;
 world.metadata=world.metadata||{};world.metadata.kazukicchiLateArrivalAt=stamp;
 world.events=world.events||[];
 world.events.push({type:'conversation',ruleId:null,action:'late-arrival',category:'character',topic:'待ち合わせに遅刻',dialogueId:'kazukicchi-late-arrival',pairKey:'solo:'+String(r.id),residents:[String(r.id)],at:stamp,duration:LATE_SPEECH_MS,day:world.clock?.day||1,minute:world.clock?.minutes??480,realDate:local.date,realMinute:local.minute,realPeriod:local.period,turns:[turn]});
 if(world.events.length>100)world.events.splice(0,world.events.length-100);
 return LATE_SPEECH_MS;
}
function activeLine(r,stamp){
 const a=r.ai,d=a?.dialogue;
 if(d&&stamp>=d.startAt&&stamp<d.until)return d.turns?.find(t=>t.speakerId===String(r.id)&&stamp>=t.startAt&&stamp<t.until)||null;
 const t=a?.personalSpeech;
 if(!t||a.mode!=='group-arrived'||a.groupToken!==t.groupToken||stamp<t.startAt||stamp>=t.until)return null;
 return t;
}
function bubbleLayout(ctx,r,stamp){
 const t=activeLine(r,stamp);
 if(!t){if(r.ai?.dialogue&&stamp<r.ai.dialogue.until)return null;if(!r.ai?.bubble||stamp>=(r.ai.bubbleUntil||0)||r.visualPose)return null;return {lines:[String(r.ai.bubble)],w:32,h:27,font:'18px sans-serif',icon:true};}
 // A silent gestural turn is logged and timed exactly like a line, but
 // intentionally renders no bubble. Keep half-width kana marks joined.
 if(t.motion||!t.text)return null;
 const chars=Array.from(t.text).reduce((a,c)=>{if(a.length&&/[\uFF9E\uFF9F\uFE0E\uFE0F]/.test(c))a[a.length-1]+=c;else a.push(c);return a;},[]),lines=[];
 for(let i=0;i<chars.length;i+=12)lines.push(chars.slice(i,i+12).join(''));
 const font='bold 16px sans-serif';ctx.save();ctx.font=font;const w=Math.max(48,...lines.map(l=>Math.ceil(ctx.measureText(l).width+18)));ctx.restore();
 return {lines,w,h:lines.length*20+10,font,icon:false};
}
function activeMotion(r,stamp){const t=activeLine(r,stamp);return t?.motion?t:null;}
function drawSpeech(ctx,bubble,x,y){
 if(!bubble)return;
 const {w,h,lines,font,icon}=bubble;
 ctx.save();ctx.fillStyle='#fffcef';ctx.strokeStyle='#987752';ctx.lineWidth=1.4;
 ctx.beginPath();ctx.roundRect(x-w/2,y,w,h,7);ctx.fill();ctx.stroke();
 if(!icon){ctx.beginPath();ctx.moveTo(x-4,y+h-1);ctx.lineTo(x,y+h+5);ctx.lineTo(x+4,y+h-1);ctx.fill();ctx.stroke();}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=font;ctx.fillStyle='#514034';lines.forEach((line,i)=>ctx.fillText(line,x,y+(icon?h/2:15+i*20)));ctx.restore();
}
window.GANISASU_DIALOGUE={banks,context,choose,build,activeLine,activeMotion,bubbleLayout,drawSpeech,period,localTime,greeting,recordGreeting,pairKey,canLateArrival,lateArrival,LATE_COOLDOWN,LATE_SPEECH_MS};
})();
