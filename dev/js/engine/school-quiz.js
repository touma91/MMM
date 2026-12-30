/* A local, repeatable school quiz. A round can be answered only once; the
   awarded points and answer are saved atomically alongside the existing game. */
(()=>{
'use strict';
const questions=[
 ['算数','12＋8 は？',['18','20','22'],1,'12に8をたすと20だよ。'],
 ['理科','植物が光合成に使う光は？',['太陽の光','月の光','星の光'],0,'植物は光のエネルギーを使って養分をつくるよ。'],
 ['国語','「大きい」の反対の言葉は？',['長い','高い','小さい'],2,'大きいの反対は小さいだね。'],
 ['算数','7×6 は？',['42','36','49'],0,'7を6回たすと42！'],
 ['地理','日本の首都はどこ？',['大阪','東京','名古屋'],1,'日本の首都は東京だよ。'],
 ['理科','水が凍ると何になる？',['水蒸気','雲','氷'],2,'水は冷えて固体になると氷になるよ。'],
 ['算数','100円の半分は？',['25円','50円','75円'],1,'100÷2＝50だね。'],
 ['生活','1時間は何分？',['30分','100分','60分'],2,'1時間は60分だよ。'],
 ['英語','「海」を表す英単語は？',['sea','sky','tree'],0,'海は英語で sea だよ。'],
 ['算数','36÷4 は？',['8','9','10'],1,'4×9＝36だね。'],
 ['理科','地球のまわりを回る天体は？',['月','太陽','火星'],0,'月は地球の衛星だよ。'],
 ['生活','春の次の季節は？',['冬','秋','夏'],2,'春、夏、秋、冬の順番だよ。'],
 ['算数','三角形の辺は何本？',['4本','3本','5本'],1,'三角形は3本の辺でできているよ。'],
 ['地理','愛知県の県庁所在地は？',['名古屋市','豊田市','岡崎市'],0,'愛知県庁は名古屋市にあるよ。'],
 ['理科','音を聞く器官は？',['鼻','目','耳'],2,'音は耳で聞くよ。'],
 ['算数','15−7 は？',['6','8','9'],1,'15から7をひくと8だね。'],
 ['国語','「明日」の読み方は？',['きのう','きょう','あした'],2,'明日は「あした」と読めるよ。'],
 ['生活','1週間は何日？',['7日','5日','10日'],0,'月曜から日曜までの7日間。'],
 ['理科','魚が水の中で呼吸するとき主に使うのは？',['肺','えら','鼻'],1,'多くの魚はえらで水中の酸素を取り込むよ。'],
 ['算数','正方形の角は何個？',['3個','6個','4個'],2,'正方形には4つの直角があるよ。'],
 ['英語','「犬」を表す英単語は？',['dog','cat','bird'],0,'犬は英語で dog だよ。'],
 ['地理','日本でいちばん高い山は？',['御嶽山','富士山','伊吹山'],1,'富士山は標高3,776mだよ。'],
 ['算数','2、4、6、8 の次は？',['9','12','10'],2,'2ずつ増えているから次は10！'],
 ['理科','磁石に引きつけられやすいものは？',['鉄','木','紙'],0,'鉄は磁石に引きつけられやすいよ。']
].map((a,id)=>Object.freeze({id,category:a[0],prompt:a[1],choices:Object.freeze(a[2]),correct:a[3],explanation:a[4]}));
const AWARD=5,MAX=999999;
let game=null,persist=()=>{},section=null,signature='';
const int=(n,max=MAX)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
function configure(g,save){game=g;persist=typeof save==='function'?save:()=>{};closeQuiz();}
function data(create=false){
 const d=game?.schoolQuiz;
 if(d?.version===1)return d;
 if(!game||!create)return null;
 // Visiting or viewing the panel alone does not grant points.
 return game.schoolQuiz={version:1,points:0,round:0,offset:Math.floor(Math.random()*questions.length),choice:null,correctCount:0,answeredCount:0};
}
function balance(){return int(data()?.points);}
function question(){
 const d=data(false);if(!d)return null;
 const round=int(d.round,Number.MAX_SAFE_INTEGER),idx=((round%questions.length)*7+int(d.offset)%questions.length)%questions.length;
 return {round,question:questions[idx],choice:Number.isInteger(d.choice)&&d.choice>=0&&d.choice<3?d.choice:null};
}
function start(){
 if(!game)return null;
 if(!data()){data(true);persist();}
 return question();
}
function answer(round,choice){
 const d=data(),q=question();
 if(!d||!q||q.round!==round||q.choice!==null||!Number.isInteger(choice)||choice<0||choice>2)return false;
 const correct=q.question.correct===choice;
 d.choice=choice;d.answeredCount=int(d.answeredCount)+1;
 if(correct){d.correctCount=int(d.correctCount)+1;d.points=Math.min(MAX,balance()+AWARD);}
 persist();signature='';return true;
}
function next(round){
 const d=data(),q=question();
 if(!d||!q||q.round!==round||q.choice===null)return false;
 d.round=q.round+1;d.choice=null;persist();signature='';return true;
}
// The grant is a synchronous, validated local purchase mutation; saving after
// both sides ensures no wallet deduction can be persisted without ownership.
function exchange(cost,grant){
 if(!game||!Number.isSafeInteger(cost)||cost<=0||balance()<cost||typeof grant!=='function')return false;
 const d=data(),before=balance();
 if(grant()!==true)return false;
 d.points=before-cost;persist();signature='';return true;
}
function initStyle(){
 if(document.getElementById('schoolQuizStyles60'))return;
 const s=document.createElement('style');s.id='schoolQuizStyles60';s.textContent=`
 .school60{margin:12px 0;padding:14px;border:1px solid #b7ad8b;border-radius:12px;background:#faf3df;color:#435540;font-size:13px}
 .school60 header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}
 .school60 h3{margin:0;font-size:17px;color:#36563e}.school60 p{margin:6px 0;line-height:1.5}
 .school60 .wallet{background:#ecd9a4;border:1px solid #c4aa6c;color:#694f26;border-radius:9px;padding:5px 9px;font-weight:bold}
 .school60 .board{background:#365943;color:#fff7df;border:4px solid #aa895a;padding:13px;border-radius:8px;box-shadow:inset 0 1px 6px #263e30}
 .school60 .board small{display:block;color:#d9e4b7;font-weight:bold;margin-bottom:5px}
 .school60 .prompt{font-size:18px;font-weight:bold;line-height:1.5;margin:0}
 .school60 .answers{display:grid;gap:7px;margin:10px 0}
 .school60 button{font:inherit;min-height:44px;padding:8px;border:1px solid #9daa82;background:#fffdf5;color:#3c4c38;border-radius:8px;font-size:15px;font-weight:bold}
 .school60 button.answer.correct{background:#d4ecc8;border-color:#7da468;color:#315c2b}.school60 button.answer.wrong{background:#f3d9cc;border-color:#ca967b;color:#864a36}
 .school60 button:disabled{opacity:.9;cursor:default}
 .school60 .next{width:100%;background:#648d58;color:#fff;border-color:#507746}
 `;document.head.appendChild(s);
}
function renderQuiz(host){
 if(!game||!host)return;
 initStyle();const current=start();if(!current)return;const {round,question:q,choice}=current,d=data();
 if(!section){section=document.createElement('section');section.id='schoolQuiz';section.className='school60';}
 if(!host.contains(section))host.appendChild(section);
 const key=JSON.stringify([round,choice,balance(),d.correctCount,d.answeredCount]);if(key===signature)return;signature=key;
 section.innerHTML='';
 const header=document.createElement('header'),title=document.createElement('h3'),wallet=document.createElement('span');
 title.textContent='おふうっちのクイズ教室';wallet.className='wallet';wallet.textContent='★ '+balance()+' pt';header.append(title,wallet);section.append(header);
 const hint=document.createElement('p');hint.textContent='正解すると5pt！ つむごんのお洋服屋さんで使えるよ。';section.append(hint);
 const board=document.createElement('div');board.className='board';const label=document.createElement('small');label.textContent='第'+(round+1)+'問 ・ '+q.category;const prompt=document.createElement('p');prompt.className='prompt';prompt.textContent=q.prompt;board.append(label,prompt);section.append(board);
 const answers=document.createElement('div');answers.className='answers';section.append(answers);
 q.choices.forEach((text,i)=>{const b=document.createElement('button');b.type='button';b.className='answer';b.dataset.choice=i;b.textContent=text;b.disabled=choice!==null;if(choice!==null&&i===q.correct)b.classList.add('correct');if(choice!==null&&i===choice&&choice!==q.correct)b.classList.add('wrong');b.addEventListener('click',()=>{if(answer(round,i))renderQuiz(host);});answers.append(b);});
 if(choice!==null){const result=document.createElement('p');result.setAttribute('role','status');result.textContent=(choice===q.correct?'正解！ +5pt 🎉 ':'おしい！ ')+q.explanation;section.append(result);const b=document.createElement('button');b.type='button';b.className='next';b.textContent='次の問題へ';b.addEventListener('click',()=>{if(next(round))renderQuiz(host);});section.append(b);}
 const score=document.createElement('p');score.textContent='これまでの正解 '+int(d.correctCount)+' / '+int(d.answeredCount)+'問';section.append(score);
}
function closeQuiz(){section?.remove();section=null;signature='';}
window.GANISASU_SCHOOL_QUIZ=Object.freeze({configure,balance,start,question,answer,next,exchange,renderQuiz,closeQuiz,questions:Object.freeze(questions),award:AWARD});
})();
