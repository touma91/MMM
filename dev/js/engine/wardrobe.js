/* Clothing shop: original approved art remains the default. Palette outfits
   tint inspected fabric masks; the collection reward is a separate authored costume. */
(()=>{
'use strict';
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん','いおっち','とりごん','ひかりん','くろっち','ういっち'];
const styles=[
 {id:'original',label:'いつもの服',description:'最初から着ている服',price:0,rgb:null},
 {id:'moss',label:'若葉の色',description:'仲間を5人発見',price:10,rgb:[86,119,84]},
 {id:'brick',label:'夕焼けの色',description:'仲間を9人発見',price:20,rgb:[150,88,71]},
 {id:'indigo',label:'夜空の色',description:'みんなのイベントを1回完了、または施設利用100回',price:30,rgb:[70,104,143]},
 {id:'icePrincess',label:'エルサ風コスチューム',description:'図鑑コンプリート報酬',price:0,only:'つむごん',reward:'collection',rgb:null}
];
const light=new Set(['ぶっち','たけっち','ととっち','おふうっち','つむごん','ひかりん','ういっち']);
let game=null,getWorld=()=>null,persist=()=>{},chosenName='',section=null,signature='';
const cache=new WeakMap(),alphaCache=new WeakMap();
function configure(g,w,save){game=g;getWorld=typeof w==='function'?w:()=>null;persist=typeof save==='function'?save:()=>{};chosenName='';signature='';}
function members(){
 const raw=[...(Array.isArray(game?.discovered)?game.discovered:[]),...(Array.isArray(game?.residents)?game.residents.map(r=>r.name):[])];
 return names.filter(n=>raw.includes(n));
}
function stats(){
 const w=getWorld(),d=members().length,v=Math.max(0,Number(w?.totalVisits)||0);
 const group=w?.metadata?.groupOutings, e=(group?.history||[]).some(x=>x?.completed===true)||Object.values(group?.last||{}).some(x=>Number.isFinite(x)&&x>0);
 const discovered=new Set(Array.isArray(game?.discovered)?game.discovered:[]),bookCount=names.filter(n=>discovered.has(n)).length;
 return {d,v,e,bookCount,bookTotal:names.length};
}
function data(create=false){
 const s=game?.wardrobe;
 if(s?.version===1&&Array.isArray(s.unlocked)&&s.equipped&&typeof s.equipped==='object')return s;
 if(!create||!game)return null;
 return game.wardrobe={version:1,unlocked:[],equipped:{}};
}
function achieved(id,p=stats()){
 return id==='original'||id==='moss'&&p.d>=5||id==='brick'&&p.d>=9||id==='indigo'&&(p.e||p.v>=100);
}
const quiz=()=>window.GANISASU_SCHOOL_QUIZ;
const collectionComplete=p=>p.bookTotal>0&&p.bookCount>=p.bookTotal;
const permitted=(name,style)=>!!style&&(!style.only||style.only===name);
function unlocked(id,p=stats()){const style=styles.find(s=>s.id===id);return !!style&&(id==='original'||data()?.unlocked.includes(id)||(style.reward==='collection'?collectionComplete(p):!quiz()&&achieved(id,p)));}
function grantCompletion(p=stats()){
 if(!game||!collectionComplete(p))return false;
 const d=data(true);if(d.unlocked.includes('icePrincess'))return false;
 d.unlocked.push('icePrincess');signature='';return true;
}
function buy(id){
 const style=styles.find(s=>s.id===id);if(!game||!style?.price||unlocked(id)||!quiz())return false;
 const result=quiz().exchange(style.price,()=>{const d=data(true);if(d.unlocked.includes(id))return false;d.unlocked.push(id);return true;});
 if(result)signature='';return result;
}
function refresh(){
 const p=stats();let changed=grantCompletion(p); // collection reward never spends points
 const earned=quiz()?[]:styles.filter(s=>s.id!=='original'&&!s.reward&&achieved(s.id,p));
 for(const style of earned){const d=data(true);if(!d?.unlocked.includes(style.id)){d.unlocked.push(style.id);changed=true;}}
 if(changed)persist();return changed;
}
function selected(name){
 if(!names.includes(name))return 'original';
 const d=data(),id=d?.equipped[name];
 return d?.unlocked.includes(id)&&permitted(name,styles.find(s=>s.id===id))?id:'original';
}
function equip(name,id){
 if(!game||!members().includes(name)||!permitted(name,styles.find(s=>s.id===id))||!unlocked(id))return false;
 const d=data(true);if(id!=='original'&&!d.unlocked.includes(id))d.unlocked.push(id);
 if(selected(name)===id)return true;
 if(id==='original')delete d.equipped[name];else d.equipped[name]=id;
 persist();signature='';return true;
}
function art(name,f,override){
 const id=override??selected(name),style=styles.find(s=>s.id===id);
 if(!permitted(name,style)||!f?.art||!f.wardrobeGroup)return f?.art;
 if(style.reward==='collection'){
  const delta=window.GANISASU_ICE_COSTUME?.[f.wardrobeGroup]?.[f.wardrobeIndex];
  if(!delta||delta.w!==f.art.width||delta.h!==f.art.height)return f.art;
  let variants=cache.get(f.art);if(!variants){variants=new Map();cache.set(f.art,variants);}
  if(variants.has(id))return variants.get(id);
  const c=document.createElement('canvas');c.width=f.art.width;c.height=f.art.height;
  const g=c.getContext('2d');g.drawImage(f.art,0,0);const img=g.getImageData(0,0,c.width,c.height);
  for(const [i,v] of delta.pixels){const p=i*4;img.data[p]=v>>>24;img.data[p+1]=(v>>>16)&255;img.data[p+2]=(v>>>8)&255;img.data[p+3]=v&255;}
  g.putImageData(img,0,0);variants.set(id,c);return c;
 }
 if(!style.rgb)return f.art;
 const runs=window.GANISASU_WARDROBE_MASKS?.[f.wardrobeGroup]?.[name]?.[f.wardrobeIndex];
 if(!runs?.length)return f.art;
 let variants=cache.get(f.art);if(!variants){variants=new Map();cache.set(f.art,variants);}
 if(variants.has(id))return variants.get(id);
 const c=document.createElement('canvas');c.width=f.art.width;c.height=f.art.height;
 const g=c.getContext('2d');g.drawImage(f.art,0,0);
 const img=g.getImageData(0,0,c.width,c.height),a=img.data;
 const base=name==='いおっち'?115:light.has(name)?180:53,blend=light.has(name)?.85:.72;
 for(let i=0;i<runs.length;i+=2)for(let j=runs[i];j<runs[i]+runs[i+1];j++){
  const p=j*4,L=a[p]*.299+a[p+1]*.587+a[p+2]*.114,k=(L-base)*.67;
  for(let n=0;n<3;n++)a[p+n]=Math.round(a[p+n]*(1-blend)+(style.rgb[n]+k)*blend);
 }
 g.putImageData(img,0,0);variants.set(id,c);return c;
}
// Other outfits never alter alpha. A cape does, so plate placement uses
// its actual selected silhouette instead of the original dress geometry.
function alpha(name,f){
 if(selected(name)!=='icePrincess')return f.alpha;
 const c=art(name,f);if(c===f.art)return f.alpha;
 if(!alphaCache.has(c)){const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data,mask=new Uint8ClampedArray(pixels);alphaCache.set(c,mask);}
 return alphaCache.get(c);
}
function progress(id,p){
 return id==='icePrincess'?p.bookCount+'/'+p.bookTotal+'人 発見':id==='moss'?Math.min(p.d,5)+'/5人':id==='brick'?Math.min(p.d,9)+'/9人':id==='indigo'?(p.e?'イベント達成！':'イベント 0/1 ・施設 '+Math.min(p.v,100)+'/100回'):'自由に着替え';
}
function initStyle(){
 if(document.getElementById('wardrobeStyles59'))return;
 const css=document.createElement('style');css.id='wardrobeStyles59';css.textContent=`
 .wardrobe59{margin:12px 0;padding:13px;border:1px solid #c7b797;background:#fcf6e7;color:#4b503c;border-radius:12px;font-size:12px}
 .wardrobe59 h3{font-size:15px;margin:0 0 5px;color:#405d42}.wardrobe59 p{margin:4px 0 8px;line-height:1.5}
 .wardrobe59 select{width:100%;padding:8px;border-radius:7px;border:1px solid #b7b092;background:#fffdf3;color:#3f503b;font-size:16px}
 .wardrobe59-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}
 .wardrobe59-card{border:1px solid #cabd9e;background:#fffdf5;border-radius:9px;text-align:center;padding:6px;min-width:0}
 .wardrobe59-card.current{border:2px solid #68895a;padding:5px;background:#eef3e4}
 .wardrobe59-card.reward{grid-column:1/-1;border-color:#82bfd5;background:linear-gradient(135deg,#e9f7fb,#f5fbff);box-shadow:inset 0 0 0 2px #c9e8f1}
 .wardrobe59-card.reward.current{border-color:#428eae;background:#e1f3f9}
 .wardrobe59-card.reward canvas{width:104px;height:142px;background:#eaf6fa!important;border-radius:9px}
 .wardrobe59-card.reward strong{color:#24658b;font-size:15px}
 .wardrobe59-card.reward button:not(:disabled){background:#3286b1;border-color:#27799e}
 .wardrobe59-card canvas{display:block;max-width:100%;image-rendering:pixelated;margin:0 auto;width:78px;height:107px}
 .wardrobe59-card strong,.wardrobe59-card small{display:block;margin:3px 0;line-height:1.35}
 .wardrobe59-card small{font-size:10px;color:#665e4c;min-height:26px}
 .wardrobe59 button{width:100%;min-height:44px;border:1px solid #88a16c;border-radius:6px;background:#6f8c5d;color:white;font-size:12px;font-weight:700}
 .wardrobe59 button:disabled{color:#665f52;background:#e3decd;border-color:#c6c0ad}
 `;document.head.appendChild(css);
}
function renderShop(panel){
 if(!panel||!game)return;
 initStyle();refresh();
 const roster=members();if(!roster.includes(chosenName))chosenName=roster[0]||'';
 if(!section){section=document.createElement('section');section.className='wardrobe59';section.id='wardrobeShop';}
 // Preserve the actual DOM nodes (including focus and selected character) if
 // the caller replaces its status text on a simulation tick.
 if(!panel.contains(section))panel.appendChild(section);
 const p=stats(),key=JSON.stringify([roster,chosenName,selected(chosenName),quiz()?.balance()??p,p.bookCount,styles.map(s=>unlocked(s.id,p)),window.GANISASU_CHARACTER_POSES?.ready(chosenName)]);
 if(key===signature)return;signature=key;
 section.innerHTML=quiz()?'<h3>つむごんの着せ替え</h3><p>学校のクイズで集めたポイントで服を買えるよ。購入した色は仲間みんなに着せられるよ！ 特別な衣装は図鑑のご褒美。</p><p><b>★ '+quiz().balance()+' pt</b></p>':'<h3>つむごんの着せ替え</h3><p>実績で服の色が増えるよ。好きな仲間を選んでね！</p>';
 if(!roster.length){section.innerHTML+='<p>仲間が増えると着せ替えができるよ。</p>';return;}
 const sel=document.createElement('select');sel.id='wardrobeCharacter';sel.setAttribute('aria-label','着せ替える仲間');
 roster.forEach(n=>{const opt=document.createElement('option');opt.value=n;opt.textContent=n;sel.appendChild(opt);});sel.value=chosenName;
 sel.addEventListener('change',()=>{chosenName=sel.value;signature='';renderShop(panel);});section.appendChild(sel);
 const grid=document.createElement('div');grid.className='wardrobe59-grid';section.appendChild(grid);
 for(const style of styles.filter(s=>permitted(chosenName,s))){
  const isCurrent=style.id===selected(chosenName),isUnlocked=unlocked(style.id,p);
  const card=document.createElement('article');card.className='wardrobe59-card'+(style.reward?' reward':'')+(isCurrent?' current':'');
  const canvas=document.createElement('canvas');canvas.width=100;canvas.height=137;canvas.setAttribute('aria-label',chosenName+' '+style.label);
  const g=canvas.getContext('2d');window.GANISASU_CHARACTER_POSES?.draw(g,{name:chosenName,id:'wardrobe'},'idle',50,127,{scale:1.9,direction:'south',stamp:1,outfit:style.id});
  card.appendChild(canvas);
  const title=document.createElement('strong');title.textContent=style.label;card.appendChild(title);
  const detail=document.createElement('small');detail.textContent=style.reward?(isUnlocked?'図鑑コンプリート！ 無料・つむごん専用':'全員発見で解放 ・ '+progress(style.id,p)):quiz()?(style.id==='original'?'無料・自由に着せ替え':isUnlocked?'購入済み・自由に着せ替え':style.price+' pt'):style.description+' ・ '+progress(style.id,p);card.appendChild(detail);
  const btn=document.createElement('button');btn.type='button';btn.dataset.outfitId=style.id;btn.disabled=isCurrent||(!isUnlocked&&(style.reward||!quiz()||quiz().balance()<style.price));
  btn.textContent=isCurrent?'着用中':isUnlocked?'着替える':style.reward?'あと'+Math.max(0,p.bookTotal-p.bookCount)+'人発見':quiz()?(quiz().balance()>=style.price?style.price+'ptで買う':'あと'+(style.price-quiz().balance())+'pt'):'未解放';
  btn.addEventListener('click',()=>{if((isUnlocked?equip(chosenName,style.id):!style.reward&&buy(style.id)))renderShop(panel);});card.appendChild(btn);grid.appendChild(card);
 }
}
function closeShop(){section?.remove();section=null;signature='';}
window.GANISASU_WARDROBE={configure,art,alpha,renderShop,closeShop,selected,equip,buy,stats,unlocked,refresh,grantCompletion,styles};
})();
