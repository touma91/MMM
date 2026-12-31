/* Original pixel-art workplaces. Interior feet, wall art, counters and
 * front edges are separate; the actor/furniture painter uses the same
 * ground-contact depth convention as the plaza and cafe. All dimensions
 * derive from a 480x320 art grid, displayed as crisp 960x640 pixels. */
(()=>{
'use strict';
const W=960,H=640,S=2;
const aliases={office:'office',architectOffice:'office',sports:'sports',sportsClub:'sports',library:'school',school:'school',shop:'shop',flowerShop:'shop',game:'pizza',gameCorner:'pizza',pizza:'pizza',pizzaShop:'pizza'};
const rooms=Object.freeze({
 office:{name:'ぶっちの建築士事務所',work:'図面を描いている',request:'建築の相談中',tags:['製図机','住宅模型','設計資料']},
 sports:{name:'けつっちスポーツクラブ',work:'トレーニングを指導中',request:'運動の相談中',tags:['トレーニングマシン','ダンベル','メニュー表']},
 school:{name:'おふうっちの小さな学校',work:'授業の準備・指導中',request:'勉強の質問中',tags:['黒板','教科書','学習机']},
 shop:{name:'つむごんのお洋服屋さん',work:'お洋服を並べている',request:'お洋服を選んでいる',tags:['洋服のラック','帽子と小物','接客カウンター']},
 pizza:{name:'だいっちのピザ屋さん',work:'ピザを焼いている',request:'ピザを注文中',tags:['石窯','調理台','焼きたてピザ']}
});
const key=type=>aliases[type]||null;
const room=type=>rooms[key(type)]||null;
const has=type=>!!room(type);
const palette=Object.freeze({
 office:{wall:'#eddfc7',stripe:'#e6d0ad',wood:'#a7704a',edge:'#75513c',floor:['#d6ad7a','#dbb683','#dcb784','#d0a573'],base:'#9f704f',trim:'#c38f60',accent:'#578c83',rug:'#6c9e8b'},
 sports:{wall:'#e0e6d9',stripe:'#cbd9cb',wood:'#65847a',edge:'#45615c',floor:['#cfb998','#d7c4a0','#dcbfa1','#cbb496'],base:'#82927b',trim:'#a2ad95',accent:'#688f86',rug:'#89a48b'},
 school:{wall:'#f1dfbd',stripe:'#ead0a0',wood:'#ad7e4d',edge:'#775135',floor:['#d9a968','#dfb579','#e0b078','#d3a167'],base:'#ab784b',trim:'#c79d61',accent:'#698e73',rug:'#9aaf85'},
 shop:{wall:'#eee5cd',stripe:'#e2e2bf',wood:'#ad8c62',edge:'#785d43',floor:['#e4c7a1','#dfc29a','#e9cda8','#dec5a7'],base:'#849b6c',trim:'#a6b58b',accent:'#749c7a',rug:'#a2b78a'},
 pizza:{wall:'#f5dfbc',stripe:'#eed0a8',wood:'#a66c42',edge:'#784a32',floor:['#d9b490','#e8c7a3','#dab995','#e4c29c'],base:'#aa7552',trim:'#d69a70',accent:'#ba7458',rug:'#bf8c6d'}
});
const C={outline:'#6d4b35',shadow:'#a78563',dark:'#563d2e',white:'#fff6df',glint:'#fffaf0'};
const cache=new Map();
const wrap=(n,m)=>((n%m)+m)%m;
const clean=(v)=>Math.max(0,Math.min(1,Number(v)||0));
const r=(g,x,y,w,h,c)=>{if(w>0&&h>0){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}};
const box=(g,x,y,w,h,fill,border=C.outline)=>{r(g,x,y,w,h,border);r(g,x+1,y+1,w-2,h-2,fill);};
function line(g,x1,y1,x2,y2,c){let x=Math.round(x1),y=Math.round(y1),dx=Math.abs(x2-x),sx=x<x2?1:-1,dy=-Math.abs(y2-y),sy=y<y2?1:-1,e=dx+dy;for(let i=0;i<1000;i++){r(g,x,y,1,1,c);if(x===x2&&y===y2)break;let z=e*2;if(z>=dy){e+=dy;x+=sx;}if(z<=dx){e+=dx;y+=sy;}}}
function polygon(g,points,c){let min=Math.min(...points.map(p=>p[1])),max=Math.max(...points.map(p=>p[1]));for(let y=min;y<=max;y++){let cross=[];for(let i=0;i<points.length;i++){const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];if(ay<=y&&by>y||by<=y&&ay>y)cross.push(ax+(y-ay)*(bx-ax)/(by-ay));}cross.sort((a,b)=>a-b);for(let i=0;i<cross.length;i+=2)r(g,Math.ceil(cross[i]),y,Math.floor(cross[i+1])-Math.ceil(cross[i])+1,1,c);}}
function oval(g,x,y,rx,ry,c){for(let i=-ry;i<=ry;i++){const q=Math.floor(rx*Math.sqrt(1-i*i/(ry*ry||1)));r(g,x-q,y+i,q*2+1,1,c);}}
const seeded=(i)=>{const a=Math.sin(i*127.17+3.43)*43758.52;return a-Math.floor(a);};
function grain(g,x,y,w,h,light,dark,seed=1){for(let i=0;i<Math.floor(w*h/210);i++){const u=x+1+Math.floor(seeded(i+seed)*Math.max(1,w-7)),v=y+1+Math.floor(seeded(i+seed+319)*Math.max(1,h-3));r(g,u,v,2+Math.floor(seeded(i+seed+551)*5),1,i%3===0?dark:light);}}
function planks(g,p,t){
 r(g,0,0,480,320,p.floor[0]);
 for(let y=82,row=0;y<318;y+=13,row++){
  for(let x=-36*(row%2),col=0;x<480;x+=72,col++){
   const f=p.floor[wrap(row*17+col*7,4)];
   r(g,x,y,72,12,f);r(g,x,y+12,72,1,p.trim);
   r(g,x,y,1,12,p.trim);r(g,x+1,y+1,70,1,'#ecd4b2');
   grain(g,x+3,y+3,66,8,'#e5c6a1','#c59e74',row*89+col*31);
   for(let z=0;z<3;z++){const xx=x+4+Math.floor(seeded(row*93+col*7+z*25)*60);const yy=y+3+Math.floor(seeded(row*17+col*31+z)*7);
    line(g,xx,yy,xx+5,yy,p.floor[(row+col+1)%4]);}

  }
 }
 // Room-specific materials: café-like terracotta tiles in the pizzeria,
 // pale grouted stone in the flower shop, varnished gym parquet elsewhere.
 if(t==='pizza'||t==='shop'){
  const tones=t==='pizza'?['#d7a780','#e3b78d','#e9c198','#d9af8b']:['#e3d8b5','#dcd4ac','#e6ddbd','#d5cead'];
  for(let row=0,y=83;y<318;row++,y+=23)for(let col=0,x=0;x<480;col++,x+=28){
   const f=tones[wrap(row*11+col*5+Math.floor(seeded(row*7+col*13)*4),4)];
   r(g,x,y,28,23,t==='pizza'?'#b98b6a':'#b9b69b');r(g,x+1,y+1,26,21,f);r(g,x+2,y+1,23,1,t==='pizza'?'#efd7b4':'#f7ecd1');
   if((row+col)%5===0){line(g,x+3,y+17,x+11,y+18,t==='pizza'?'#c99772':'#c5baa1');line(g,x+11,y+18,x+18,y+17,t==='pizza'?'#c99772':'#c5baa1');}
  }
 }
 if(t==='sports')for(const [x,y,w,h] of [[29,159,139,102],[312,159,139,102]]){box(g,x,y,w,h,'#8da88b','#65836e');r(g,x+3,y+3,w-6,h-6,'#a6bb9c');for(let i=1;i<4;i++){r(g,x+3,y+i*Math.floor(h/4),w-6,1,'#8aa487');}for(let i=0;i<3;i++)r(g,x+6,y+6+i*10,5,1,'#c1d0af');}
 // Back and side wall in shallow cutaway perspective.
 r(g,0,0,480,90,p.wall);r(g,0,0,480,8,p.base);r(g,0,8,480,3,p.trim);
 for(let i=0;i<480;i+=12){const y=19+Math.floor(seeded(i+19)*39);r(g,i,y,3,1,p.stripe);}
 r(g,0,12,480,2,p.stripe);r(g,0,63,480,2,p.stripe);
 r(g,0,67,480,11,p.stripe);r(g,0,78,480,4,p.trim);r(g,0,82,480,5,p.edge);r(g,0,87,480,2,p.base);
 for(let i=0;i<480;i+=34)r(g,i,68,1,9,p.trim);
 polygon(g,[[0,4],[22,28],[22,290],[0,312]],p.stripe);
 polygon(g,[[480,4],[458,28],[458,290],[480,312]],p.stripe);
 r(g,20,87,3,207,p.base);r(g,457,87,3,207,p.base);
 for(let y=95;y<290;y+=19){r(g,2,y,18,1,p.trim);r(g,460,y,18,1,p.trim);}
 r(g,2,29,2,263,p.wall);r(g,476,29,2,263,p.wall);
 // Structural trim and small floor contact shadow.
 r(g,23,91,2,200,'#b29775');r(g,455,91,2,200,'#b29775');
}
function rug(g,p){let x=178,y=265,w=124,h=41;box(g,x,y,w,h,p.rug,p.edge);box(g,x+3,y+3,w-6,h-6,p.rug,'#d8cbaa');for(let i=0;i<13;i++){r(g,x+7+i*8,y+7,4,1,'#e0d4b2');r(g,x+7+i*8,y+h-8,4,1,'#e0d4b2');}for(let i=0;i<4;i++){r(g,x+8,y+11+i*6,3,2,p.accent);r(g,x+w-11,y+11+i*6,3,2,p.accent);}r(g,235,279,10,1,p.edge);r(g,232,282,16,1,p.edge);r(g,229,285,22,1,p.edge);r(g,232,288,16,1,p.edge);r(g,235,291,10,1,p.edge);}
function windowView(g,x,y,w=67,h=50){
 box(g,x-2,y-2,w+4,h+6,'#b98b59','#866144');box(g,x,y,w,h,'#b3d2d0','#5c6558');
 r(g,x+3,y+3,w-6,h-6,'#b0ced5');r(g,x+4,y+5,w-8,9,'#cde1df');r(g,x+8,y+5,17,4,'#e8eece');
 polygon(g,[[x+3,y+h-7],[x+3,y+h-15],[x+15,y+h-23],[x+27,y+h-13],[x+43,y+h-27],[x+w-3,y+h-9],[x+w-3,y+h-7]],'#91b28a');
 polygon(g,[[x+4,y+h-3],[x+4,y+h-10],[x+19,y+h-14],[x+30,y+h-7],[x+52,y+h-15],[x+w-3,y+h-7],[x+w-3,y+h-3]],'#6e956f');
 r(g,x+w/2-1,y+1,3,h-2,'#765b46');r(g,x+1,y+h/2-1,w-2,3,'#765b46');r(g,x+w/2,y+2,1,h-4,'#dfbf8f');r(g,x+2,y+h/2,w-4,1,'#dfbf8f');
 r(g,x-5,y+h+1,w+10,4,'#755135');r(g,x-3,y+h,w+6,2,'#dab582');
}
function poster(g,x,y,w,h,mode,p){box(g,x,y,w,h,'#7e563f');box(g,x+3,y+3,w-6,h-6,'#f9efd8','#cfa87c');
 if(mode==='plans'){const xx=x+8,yy=y+10;for(let a=0;a<5;a++)r(g,xx,yy+a*7,w-16,1,'#d4dcd3');for(let a=0;a<6;a++)r(g,xx+a*8,yy,1,h-19,'#d4dcd3');box(g,xx+5,yy+4,w-28,20,'#e4efda','#607d74');r(g,xx+5,yy+13,w-28,1,'#607d74');r(g,xx+18,yy+5,1,9,'#607d74');r(g,xx+25,yy+14,1,9,'#607d74');line(g,x+w-20,y+8,x+w-20,y+26,p.accent);}
 else if(mode==='sport'){
  for(let i=0;i<3;i++){r(g,x+7,y+8+i*11,4,4,p.accent);r(g,x+15,y+8+i*11,w-23,1,'#9b987d');r(g,x+15,y+11+i*11,w-29,1,'#bbaf93');}
 }else if(mode==='pizza'){oval(g,x+w/2,y+22,20,15,'#a76440');oval(g,x+w/2,y+20,18,13,'#e8af60');oval(g,x+w/2,y+20,15,10,'#f3cf7a');for(const [a,b] of [[-8,-4],[0,-7],[7,2],[-4,5],[8,-5]])oval(g,x+w/2+a,y+20+b,2,2,'#b75b46');for(let i=0;i<2;i++)r(g,x+11,y+h-8-i*3,w-22,1,'#a68460');}
 else{for(let i=0;i<3;i++){r(g,x+8,y+9+i*10,w-16,2,p.accent);r(g,x+10,y+13+i*10,w-22,1,'#b7aa88');}}
}
function shelf(g,x,y,w=67,h=47,mode='books',p){
 r(g,x-2,y+h+1,w+4,4,'#b08a68');box(g,x,y,w,h,p.edge);r(g,x+2,y+3,w-4,h-7,p.wood);
 for(let row=0;row<2;row++){let yy=y+5+row*(h/2-1);
  r(g,x+3,yy+w*0, w-6,1,p.trim);
  r(g,x+4,yy+2,w-8,Math.floor(h/2)-5,'#8c684c');
  if(mode==='books')for(let i=0;i<Math.floor((w-10)/5);i++){
   const bx=x+5+i*5,bh=7+Math.floor(seeded(i+row*41)*8),colors=['#b6b28b','#778a78','#d6b57b','#be8874','#6d8490','#e3d7bb'];
   r(g,bx,yy+18-bh,4,bh,colors[(row+i)%colors.length]);r(g,bx,yy+22-bh,3,1,'#e6d5b1');
  }
  if(mode==='pots')for(let i=0;i<4;i++)tinyPot(g,x+9+i*14,yy+19,i+row);
  if(mode==='weights')for(let i=0;i<4;i++){let bx=x+9+i*14;box(g,bx-3,yy+9,6,7,i%2===0?'#698782':'#aa927b','#495751');r(g,bx+3,yy+11,5,2,'#c1b6a9');box(g,bx+8,yy+9,5,7,'#a49c82','#495751');}
  if(mode==='kitchen')for(let i=0;i<4;i++){const xx=x+8+i*13;box(g,xx,yy+8,10,10,['#deceaf','#b69b76','#a9b69b','#dda979'][i],'#8e6849');r(g,xx+2,yy+6,6,2,'#b4946a');r(g,xx+3,yy+10,4,2,'#efe1c1');}
  if(mode==='plans'){for(let i=0;i<3;i++){box(g,x+6+i*18,yy+9,15,9,'#d5cfb4','#695a43');r(g,x+8+i*18,yy+9,4,8,'#c6d3bd');}}
  r(g,x+2,yy+19,w-4,3,p.trim);r(g,x+2,yy+22,w-4,1,p.edge);
 }
 r(g,x+2,y+h-3,w-4,2,p.trim);r(g,x+3,y+2,2,h-4,'#d2aa75');
}
function tinyPot(g,x,y,i){const stems=['#688956','#78965f','#9bb275'],blossom=['#d7847e','#ddaebc','#edc674','#cf9bcb','#e5ded4'];r(g,x-1,y-10,2,7,stems[i%3]);r(g,x-3,y-7,3,2,stems[(i+1)%3]);r(g,x+1,y-8,3,2,stems[(i+2)%3]);oval(g,x-1,y-11,3,2,blossom[i%5]);r(g,x-1,y-12,2,2,'#eecf8f');r(g,x-4,y-4,8,2,'#a56a4a');r(g,x-3,y-2,6,3,'#bd8259');r(g,x-3,y+1,6,1,'#795740');}
function plant(g,x,y,i=0,bloom=false){
 oval(g,x+1,y+1,12,4,'#b69570');r(g,x-9,y-11,18,5,'#9a6848');r(g,x-8,y-6,16,7,'#b67b54');r(g,x-7,y-4,2,4,'#d49e70');r(g,x-8,y+1,16,1,'#78503c');
 r(g,x-1,y-29,2,18,'#716243');for(let j=0;j<12;j++){const xx=x+Math.floor(seeded(i*11+j)*23)-11,yy=y-11-Math.floor(seeded(i*17+j+77)*22);line(g,x,y-11,xx,yy,'#819b5b');oval(g,xx,yy,3+j%3,2+j%2,['#648451','#7f9859','#a0b36b','#b5c381'][j%4]);r(g,xx-2,yy-1,2,1,'#bac78c');
  if(bloom&&j%2===0){const colors=['#c9646d','#e39593','#dfc46c','#b58ec3','#e5b9a7','#d6c6ab'];const c=colors[(i+j)%colors.length];oval(g,xx,yy-2,3,2,c);r(g,xx-1,yy-3,2,1,'#f5d2aa');r(g,xx,yy-2,1,1,'#edcc83');}
 }
}
function cabinet(g,x,y,w,h,p){r(g,x-2,y+h,w+5,4,'#b08c69');box(g,x,y,w,h,p.wood,p.edge);r(g,x+2,y+2,w-4,6,p.trim);
 for(let i=0;i<2;i++){const bx=x+3+i*(w-5)/2;box(g,bx,y+10,(w-7)/2,h-14,p.trim,p.edge);r(g,bx+3,y+12,Math.floor((w-13)/2),1,'#e0b78f');r(g,bx+4,y+15,2,3,'#6d5841');}
 r(g,x+2,y+h-3,w-4,2,p.edge);
}
function house(g,x,y){ // architectural wooden model 
 box(g,x-4,y+18,44,8,'#887f61','#70624a');r(g,x-2,y+18,40,4,'#b7bc8f');box(g,x+3,y+2,31,18,'#e4ce9d','#876548');polygon(g,[[x,y+3],[x+17,y-9],[x+37,y+3]],'#936648');polygon(g,[[x+2,y+3],[x+17,y-6],[x+34,y+3]],'#ba835b');box(g,x+7,y+7,8,7,'#9db6b3','#76624e');box(g,x+21,y+7,8,7,'#8fa8a4','#76624e');r(g,x+17,y+12,5,8,'#8c6a4b');}
// Wood tables are built from a top face, apron, legs, and cast shadow.
// Each scene composes a different set rather than re-coloring the same counter.
function furnitureTable(g,x,y,w,d,p,m={}) {
 const edge=m.edge||p.edge, wood=m.wood||p.wood,top=m.top||'#d9b688', apron=m.apron||p.trim;
 r(g,x-1,y+d+12,w+4,2,'#aa9376');r(g,x-3,y+d+14,w+7,2,'#bfa489');
 r(g,x+3,y+d+8,4,10,edge);r(g,x+w-7,y+d+8,4,10,edge);r(g,x+4,y+d+9,1,7,apron);r(g,x+w-6,y+d+9,1,7,apron);
 box(g,x+1,y+d-1,w-2,12,wood,edge);r(g,x+3,y+d+1,w-6,8,apron);
 if(m.closed){for(let i=0;i<Math.floor(w/35);i++){const bx=x+5+i*35;if(bx+30>x+w-4)break;box(g,bx,y+d+2,30,8,wood,edge);r(g,bx+3,y+d+3,22,1,'#d7b98f');r(g,bx+25,y+d+5,2,2,edge);}}
 polygon(g,[[x,y],[x+w,y],[x+w+3,y+d],[x-3,y+d]],edge);
 polygon(g,[[x+1,y+1],[x+w-1,y+1],[x+w+1,y+d-2],[x-1,y+d-2]],top);
 r(g,x+1,y+2,w-2,1,'#f1d9b5');r(g,x-1,y+d-3,w+2,1,'#c9a478');grain(g,x+4,y+3,w-8,Math.max(2,d-5),'#e5c6a1','#be966d',w+x);
}
function chair(g,x,y,p){
 r(g,x-10,y+12,21,3,'#b09171');r(g,x-8,y+6,3,7,p.edge);r(g,x+6,y+6,3,7,p.edge);
 box(g,x-9,y-7,18,12,p.wood,p.edge);r(g,x-7,y-5,14,3,p.trim);r(g,x-7,y-4,14,1,'#e7c395');
 box(g,x-10,y+1,20,8,p.accent,p.edge);r(g,x-8,y+2,16,2,'#c6c9a0');
}
function book(g,x,y,c){box(g,x,y,14,8,c,'#77634c');r(g,x+2,y+1,10,4,'#e9dab9');r(g,x+7,y+1,1,5,'#b5a281');r(g,x+2,y+5,10,1,'#f2e4c4');}
function desk(g,p,t){
 const y=155;
 if(t==='office'){
  furnitureTable(g,192,y,96,15,p,{closed:true});
  // drafting tools, architectural model and two actual consultation stations
  box(g,193,y-4,14,14,'#d9e2cf','#819386');r(g,196,y-3,8,10,'#e9ecd9');
  box(g,274,y-10,13,12,'#59665c','#5d5343');r(g,276,y-8,9,7,'#bdcec0');r(g,279,y+2,3,2,'#806b51');
  furnitureTable(g,115,189,62,13,p,{top:'#be976c'});furnitureTable(g,303,189,62,13,p,{top:'#be976c'});
  book(g,126,192,'#9eab88');book(g,337,192,'#9eab88');r(g,158,194,11,1,'#847654');r(g,314,194,11,1,'#847654');
  house(g,135,164);house(g,318,164);
 }else if(t==='sports'){
  // Open gym: no reception wall between coach and customers.
  // Trainer works at a compact coaching stand, with bench equipment flanking.
  furnitureTable(g,224,y+1,32,14,p,{top:'#bed0b2'});
  box(g,225,y+2,13,11,'#8e9985','#66725c');r(g,228,y+5,7,2,'#e4dcc0');
  r(g,244,y+6,9,1,'#7e8b6f');
 }else if(t==='school'){
  furnitureTable(g,198,y,84,13,p);book(g,203,y+3,'#a9b7a0');book(g,268,y+2,'#c9896c');
  for(const x of [139,219,299]){
   furnitureTable(g,x,190,40,12,p,{top:'#d7b487'});book(g,x+3,193,'#8da491');r(g,x+22,199,12,1,'#a88756');
   // backless stool beneath the near edge; foot contact stays in aisle.
   chair(g,x+20,210,p);
  }
 }else if(t==='shop'){
  furnitureTable(g,195,y,90,16,p,{closed:true,top:'#e5d3aa'});
  for(let i=0;i<2;i++)foldedClothes(g,203+i*17,y+9,i+4);
  box(g,271,y+4,12,7,'#d9c49f','#9b805d');r(g,273,y+6,8,2,'#f3dfb8');
  for(const x of [120,310]){
   furnitureTable(g,x,184,52,15,p,{top:'#cbba8c'});
   for(let i=0;i<3;i++)foldedClothes(g,x+8+i*15,194,i+(x===120?0:6));
  }
 }else{
  furnitureTable(g,170,y+2,140,14,p,{closed:true,top:'#dbd4b8',apron:'#b77e55'});
  box(g,177,y+3,30,11,'#d6b387','#986741');for(let i=0;i<3;i++)oval(g,183+i*9,y+8,3,2,['#c57a53','#e1ad67','#8ba06d'][i]);
  box(g,284,y+4,21,10,'#b9c0ae','#827a64');r(g,286,y+6,16,2,'#e1e1c8');
 }
}
function workPaper(g,x,y,stage,school=false){ // active content confined to the countertop
 box(g,x-19,y-2,38,14,'#f4ead4','#a98d62');r(g,x-16,y,32,1,'#d6ccb4');
 if(school){for(let i=0;i<4;i++){r(g,x-15,y+3+i*2,8+i*3,1,'#9d976e');r(g,x+3,y+3+i*2,8,1,i<stage?'#769d79':'#ccc4a9');}}
 else {const ink='#648b87';r(g,x-13,y+3,20,1,ink);r(g,x-13,y+3,1,6,ink);r(g,x-13,y+8,20,1,ink);r(g,x+7,y+3,1,6,ink);r(g,x-3,y+3,1,6,ink);if(stage>0)r(g,x-12,y+5,20,1,ink);if(stage>1)r(g,x+2,y+5,1,4,ink);}
}
function pizza(g,x,y,stage){oval(g,x,y+3,20,7,'#a27a56');oval(g,x,y,18,7,'#b77c43');oval(g,x,y-1,16,6,'#edbe66');oval(g,x,y-1,14,5,'#e7a755');
 for(let i=0;i<stage*3;i++){const pos=[[-10,-2],[-5,2],[0,-4],[8,0],[4,3],[-7,-4],[10,-4],[0,1],[5,-2]][i];if(pos)oval(g,x+pos[0],y+pos[1],2,1,i%3===0?'#7c9a54':'#ad5849');}}
function flowers(g,x,y,stage){polygon(g,[[x-16,y-6],[x+16,y-6],[x+7,y+10],[x-7,y+10]],'#d1bb8c');line(g,x-5,y+10,x+10,y-5,'#997a56');for(let i=0;i<stage+4;i++){const xx=x+Math.floor(seeded(i+10)*26)-13,yy=y-2-Math.floor(seeded(i+34)*6);line(g,x,y+9,xx,yy,'#789159');oval(g,xx,yy,3,2,['#d8a2b3','#e9bc7b','#d68d83','#b99bc7'][i%4]);r(g,xx,yy,1,1,'#f4d28e');}r(g,x-4,y+5,8,2,'#ce887d');}
function worktop(g,t,stage,p){const x=240,y=157;
 if(t==='pizza'){pizza(g,x,y+3,stage);}
 else if(t==='shop'){foldedClothes(g,x,y+3,stage+1);foldedClothes(g,x+14,y+4,stage+3);}
 else if(t==='sports'){box(g,x-13,y,26,11,'#c99b73','#785d46');box(g,x-10,y+1,20,8,'#e8dfbb','#a98d66');for(let i=0;i<3;i++){r(g,x-8,y+2+i*2,4,1,i<stage?'#77966d':'#c1b49b');r(g,x-2,y+2+i*2,8,1,'#9e9476');}r(g,x+14,y+1,2,9,'#777e68');}
 else workPaper(g,x,y,stage,t==='school');
}
function schoolBoard(g,x,y){box(g,x,y,170,53,'#9e714a','#815d43');box(g,x+4,y+3,162,43,'#416d60','#355346');r(g,x+6,y+5,158,2,'#658c73');r(g,x+4,y+47,162,4,'#b18b58');r(g,x+13,y+48,17,2,'#ded3ab');r(g,x+135,y+46,9,2,'#eee0c0');
 for(let i=0;i<4;i++)r(g,x+18,y+12+i*6,36-i*5,1,'#b3c0a4');box(g,x+77,y+11,20,14,'#537e6c','#c2cda0');line(g,x+77,y+11,x+96,y+24,'#c2cda0');for(let i=0;i<3;i++)r(g,x+115,y+13+i*8,32-i*5,1,'#c2cda0');
}
function oven(g,x,y){ // authentic masonry arch and pizza oven
 r(g,x-2,y+53,96,7,'#b39475');box(g,x,y+12,92,45,'#a86d51','#784c36');
 for(let j=0;j<4;j++){for(let i=0;i<6;i++){r(g,x+2+i*15-(j%2)*6,y+14+j*11,13,9,['#cb936d','#bc815f','#d8a27a'][(i+j)%3]);r(g,x+3+i*15-(j%2)*6,y+15+j*11,11,1,'#e0ab82');}}
 oval(g,x+46,y+20,42,19,'#804934');oval(g,x+46,y+20,39,17,'#c38a60');r(g,x+7,y+20,79,27,'#c38a60');oval(g,x+46,y+28,25,16,'#86543b');r(g,x+21,y+28,51,20,'#86543b');oval(g,x+46,y+30,20,13,'#533a31');r(g,x+26,y+30,41,15,'#533a31');r(g,x+26,y+42,41,3,'#dd974e');
 for(let i=0;i<4;i++){polygon(g,[[x+32+i*9,y+41],[x+32+i*9,y+31-i%2*4],[x+37+i*9,y+35],[x+40+i*9,y+41]],i%2?'#eeae60':'#e38b47');}
 r(g,x+13,y+48,66,5,'#dac29f');r(g,x+13,y+51,66,2,'#8e6e50');
}
function gymRack(g,x,y,p){r(g,x+2,y+29,64,5,'#b29576');box(g,x,y,68,30,'#8a9381','#55675b');
 for(let i=0;i<4;i++){const xx=x+6+i*16;r(g,xx,y+14,12,3,'#c5c8b5');box(g,xx-2,y+6,6,17,'#526b63','#46554e');r(g,xx-1,y+8,2,11,'#869b8d');box(g,xx+10,y+6,6,17,'#71887a','#46554e');r(g,xx+11,y+8,2,11,'#9bae9a');}
 r(g,x+2,y+26,64,2,'#c5b79c');
}
function treadmill(g,x,y){r(g,x,y+50,48,6,'#ab977a');box(g,x,y+21,46,32,'#838b85','#58645d');box(g,x+6,y+24,34,25,'#777f78','#535f56');for(let i=0;i<4;i++)r(g,x+8,y+28+i*6,30,1,'#949b8c');r(g,x+7,y+3,3,18,'#64736b');r(g,x+36,y+3,3,18,'#64736b');box(g,x+2,y,42,13,'#748a7f','#53665c');r(g,x+6,y+2,34,7,'#cad3ba');r(g,x+14,y+4,15,1,'#789181');}
function stool(g,x,y,p){r(g,x-10,y+5,20,3,'#b29270');r(g,x-8,y-2,2,10,p.edge);r(g,x+6,y-2,2,10,p.edge);oval(g,x,y-2,11,5,p.edge);oval(g,x,y-3,9,4,p.accent);r(g,x-5,y-4,10,1,'#c5c9a3');}
function cornerTable(g,x,y,p,mode='wood'){r(g,x-18,y+7,36,5,'#b0926e');r(g,x-14,y,3,12,p.edge);r(g,x+11,y,3,12,p.edge);
 oval(g,x,y-5,21,10,p.edge);oval(g,x,y-6,19,9,mode==='table'?'#e7c6a3':p.trim);r(g,x-10,y-10,20,1,'#f0d7b0');}
function rear(g,t,p){
 if(t==='office'){windowView(g,55,17,79,48);poster(g,164,13,77,55,'plans',p);poster(g,254,20,65,48,'plans',p);windowView(g,351,17,72,48);shelf(g,43,88,73,48,'plans',p);shelf(g,366,88,69,48,'books',p);cabinet(g,143,90,65,31,p);house(g,153,72);cabinet(g,273,91,65,31,p);plant(g,326,93);}
 if(t==='sports'){windowView(g,43,16,69,48);box(g,146,15,187,50,'#b6d0c7','#68887e');for(let i=0;i<3;i++){const xx=151+i*60;r(g,xx,18,55,43,'#b8d0c8');polygon(g,[[xx+2,20],[xx+14,20],[xx+37,61],[xx+28,61]],'#d3e2d7');r(g,xx+55,18,2,43,'#7b9588');}poster(g,355,16,73,50,'sport',p);gymRack(g,45,100,p);shelf(g,370,87,65,49,'weights',p);r(g,153,91,174,8,'#b0a896');r(g,153,99,174,2,'#708276');}
 if(t==='school'){windowView(g,44,17,73,49);schoolBoard(g,155,12);windowView(g,362,17,71,49);shelf(g,37,87,79,49,'books',p);shelf(g,365,87,77,49,'books',p);cabinet(g,134,94,62,30,p);cabinet(g,284,94,62,30,p);for(let i=0;i<3;i++){box(g,145+i*15,90,13,6,['#b77867','#a0ad79','#95aab1'][i],'#786949');}}
 if(t==='shop'){windowView(g,56,15,76,51);windowView(g,162,15,65,51);windowView(g,253,15,65,51);windowView(g,347,15,76,51);
  cabinet(g,40,87,78,49,p);cabinet(g,362,87,78,49,p);for(const x of [40,362])for(let j=0;j<3;j++){foldedClothes(g,x+12+j*23,91,j);foldedClothes(g,x+12+j*23,113,j+2);}
  clothingRack(g,133,93,p);clothingRack(g,211,93,p);clothingRack(g,286,93,p);
 }
 if(t==='pizza'){windowView(g,42,17,74,49);poster(g,151,16,73,50,'pizza',p);poster(g,256,16,72,50,'list',p);windowView(g,362,17,74,49);shelf(g,39,87,74,48,'kitchen',p);oven(g,194,73);shelf(g,366,87,75,48,'kitchen',p);}
}
function benchPress(g,x,y,p){ // bench, uprights, weights and actual bar
 r(g,x-2,y+48,54,6,'#879b80');r(g,x+5,y+17,4,34,'#53675e');r(g,x+45,y+17,4,34,'#53675e');
 box(g,x+14,y+17,22,31,'#879583','#56685e');box(g,x+17,y+19,16,23,'#667d72','#52645b');r(g,x+18,y+20,13,2,'#96a995');
 box(g,x+14,y+47,22,3,'#5c7265','#52645b');r(g,x+7,y+14,40,3,'#c5c0a3');r(g,x+8,y+13,38,1,'#f0d6ae');
 for(const xx of [x+2,x+43]){box(g,xx,y+6,7,18,'#5c7269','#3f584e');box(g,xx+1,y+9,3,12,'#96a995','#5a7267');r(g,xx+2,y+8,2,1,'#b7c0a4');}
 r(g,x+14,y+16,22,2,'#52685a');r(g,x+16,y+23,18,2,'#a1b29b');r(g,x+16,y+34,18,2,'#52685a');r(g,x+19,y+36,12,3,'#7c9281');

}
const fabrics=['#c8898d','#7d9e9a','#ceb581','#947f9c','#728bab','#e8d7b8'];
function foldedClothes(g,x,y,i){const f=fabrics[i%fabrics.length];box(g,x-6,y-2,13,8,f,'#796551');r(g,x-4,y-1,9,1,'#ead9bb');r(g,x+1,y+1,2,3,'#a48a75');}
function clothingRack(g,x,y,p){
 r(g,x+1,y+28,60,4,'#aa936f');r(g,x,y,3,30,p.edge);r(g,x+61,y,3,30,p.edge);r(g,x,y,64,3,p.edge);
 for(let i=0;i<4;i++){const xx=x+8+i*15,yy=y+5;line(g,xx+4,yy-4,xx+4,yy,'#685b4b');
  polygon(g,[[xx+3,yy],[xx+6,yy+2],[xx+9,yy],[xx+14,yy+4],[xx+12,yy+9],[xx+10,yy+7],[xx+10,yy+20],[xx+2,yy+20],[xx+2,yy+7],[xx,yy+9],[xx-2,yy+4]],'#715f55');
  polygon(g,[[xx+3,yy+1],[xx+6,yy+3],[xx+9,yy+1],[xx+12,yy+4],[xx+10,yy+6],[xx+9,yy+5],[xx+9,yy+19],[xx+3,yy+19],[xx+3,yy+5],[xx+2,yy+6],[xx,yy+4]],fabrics[(i+Math.floor(x/40))%6]);
  r(g,xx+4,yy+12,1,6,'#dfc5aa');}
}
function studyTable(g,x,y,p){furnitureTable(g,x,y,44,13,p,{top:'#c9a678'});book(g,x+4,y+4,'#a1ae90');book(g,x+23,y+4,'#b88769');chair(g,x+22,y+20,p);}
function sideDecor(g,t,p){
 // All floor furnishings respect the guest paths from south and the
 // separate east staff aisle. The occupied foreground is deliberately
 // different in each building and leaves the centre navigable.
 if(t==='office'){
  cabinet(g,31,167,45,40,p);plant(g,55,169,4);
  furnitureTable(g,38,217,81,17,p,{top:'#bda785'});house(g,63,197);book(g,96,221,'#b1b895');chair(g,53,244,p);chair(g,105,244,p);
  cabinet(g,410,160,37,34,p);for(let i=0;i<3;i++)box(g,413,161+i*10,31,8,'#d6bd9d',p.edge);plant(g,421,254,2);
  // plan rolls and the waiting seat beside the entrance.
  box(g,53,273,62,14,'#a2b293','#63816d');r(g,56,276,56,8,'#b6c49b');r(g,62,284,3,4,'#755b43');r(g,105,284,3,4,'#755b43');
 }else if(t==='sports'){
  treadmill(g,37,165);benchPress(g,95,179,p);gymRack(g,37,244,p);
  treadmill(g,408,173);benchPress(g,326,177,p);r(g,323,249,55,21,'#829b89');r(g,327,252,47,15,'#b1c2a3');for(let j=0;j<3;j++)r(g,334,255+j*4,33,1,'#92ac8c');
  plant(g,426,271,2);
 }else if(t==='school'){
  studyTable(g,38,183,p);studyTable(g,38,233,p);studyTable(g,102,233,p);
  studyTable(g,409,183,p);studyTable(g,409,233,p);studyTable(g,332,233,p);
  plant(g,45,279,3);plant(g,430,284,4);
  // Small cubbies instead of decorative dining tables.
  cabinet(g,91,266,44,19,p);for(let j=0;j<4;j++)book(g,95+j*8,266,['#a29179','#d5bd8e','#9fae82','#b9887c'][j]);
 }else if(t==='shop'){
  clothingRack(g,34,170,p);clothingRack(g,34,231,p);
  plant(g,52,268,9);cabinet(g,79,269,32,20,p);
  clothingRack(g,400,164,p);clothingRack(g,400,228,p);
  plant(g,425,279,4);
  box(g,130,271,37,16,'#adbc85','#788b63');for(let i=0;i<3;i++)foldedClothes(g,137+i*12,274,i);
 }else{
  for(const [x,y] of [[66,187],[424,187],[66,246],[424,246]]){cornerTable(g,x,y,p,'table');stool(g,x,y+15,p);stool(g,x-18,y-8,p);oval(g,x,y-5,7,4,'#f7e9cd');oval(g,x,y-5,5,3,'#c2ad8b');r(g,x+7,y-7,2,6,'#8b7a67');r(g,x-10,y-7,2,6,'#8b7a67');}
  // Stacked takeaway cartons, oven-wood side baskets.
  cabinet(g,109,271,53,18,p);for(let i=0;i<3;i++)box(g,116,268+i*4,38,4,'#e8c69a','#ab875f');plant(g,425,278,3);
 }
}
function front(g,t,p){ // cutaway foreground low wall and physical threshold
 for(const [x,w] of [[0,205],[275,205]]){r(g,x,305,w,15,p.edge);r(g,x,305,w,3,p.trim);r(g,x,309,w,8,p.base);for(let j=x+5;j<x+w-3;j+=17)r(g,j,310,1,6,p.trim);}
 r(g,205,305,70,3,'#c8b391');r(g,205,308,70,5,'#b89c76');r(g,205,313,70,7,'#e1c7a1');r(g,205,314,70,1,'#f2dec0');r(g,204,303,2,10,p.edge);r(g,274,303,2,10,p.edge);
}
function freshCanvas(){const c=document.createElement('canvas');c.width=480;c.height=320;return c;}
function layer(draw){const im=freshCanvas();const g=im.getContext('2d');g.imageSmoothingEnabled=false;draw(g);return im;}
function template(type){
 const t=key(type);if(!t)return null;if(cache.has(t))return cache.get(t);const p=palette[t];
 const base=layer(g=>{planks(g,p,t);rug(g,p);rear(g,t,p);sideDecor(g,t,p);});
 const pieces=[
  {id:'counter',depth:188*S,image:layer(g=>desk(g,p,t))},
  {id:'front',depth:315*S,image:layer(g=>front(g,t,p))}
 ];
 const entry={base,pieces};cache.set(t,entry);return entry;
}
const ENTRY=[480,612];
const ownerByRoom={office:[480,330],sports:[423,323],school:[480,330],shop:[480,328],pizza:[480,330]};
const aisleByRoom={office:784,sports:792,school:784,shop:755,pizza:764};
const slotsByRoom={
 office:[[348,444],[480,457],[612,444]],
 sports:[[360,416],[480,442],[600,416]],
 school:[[318,447],[478,447],[638,447]],
 shop:[[368,436],[480,450],[592,436]],
 pizza:[[368,433],[480,452],[592,433]]
};
function pathAt(points,n){
 const spans=[];let length=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);spans.push({a,b,l});length+=l;}
 let at=clean(n)*length;
 for(let i=0;i<spans.length;i++){const s=spans[i];if(at<=s.l||i===spans.length-1){const t=clean(at/(s.l||1)),dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1];return {x:s.a[0]+dx*t,y:s.a[1]+dy*t,pose:'walk',direction:Math.abs(dx)>Math.abs(dy)?dx<0?'west':'east':dy<0?'north':'south',stepDistance:length*clean(n)};}at-=s.l;}
 return {x:points[0][0],y:points[0][1],pose:'idle',direction:'south',stepDistance:0};
}
function position(type,ai={},isOwner){
 if(!has(type))return null;
 const owner=isOwner??ai.workplaceRole==='owner',phase=String(ai.roomPhase||'enter'),progress=clean(ai.workplaceProgress??ai.roomProgress);
 const slot=Math.max(1,Math.min(3,Math.floor(Number(ai.slotIndex)||1))),t=key(type),target=owner?ownerByRoom[t]:slotsByRoom[t][slot-1];
 if(phase==='work'||phase==='request'){
  const seated=t==='school'&&!owner;
  return {x:target[0],y:target[1],depth:target[1],pose:seated?'seat':'idle',hip:seated?{x:target[0],y:428}:null,
   facing:slot===3?-1:1,direction:owner?'south':seated?'east':'north',role:owner?'owner':'guest',alpha:1,contactSpacing:46};
 }
 const aisle=aisleByRoom[t],path=owner?[ENTRY,[480,580],[aisle,580],[aisle,286],[target[0],286],target]:[ENTRY,[480,500],[target[0],500],target];
 const leaving=phase==='leave',p=pathAt(leaving?[...path].reverse():path,progress);
 p.alpha=Math.min(1,(leaving?1-progress:progress)*8);p.depth=p.y;p.role=owner?'owner':'guest';p.contactSpacing=46;return p;
}
// Versioned high-density room imagery. The layout and resident coordinates
// remain part of the engine, not baked into the new room art. Every occluding
// furniture polygon copies the exact same backdrop pixels from its image.
const HD_ASSETS={office:'office',sports:'sports',school:'school',shop:'shop',pizza:'pizza'};
const hdImages=new Map(),hdState=new Map();
let hdPreparation=null;
function prepareHD(){
 if(hdPreparation)return hdPreparation;
 hdPreparation=Promise.all(Object.entries(HD_ASSETS).map(([t,file])=>new Promise(resolve=>{
  if(typeof Image==='undefined'){hdState.set(t,'error');resolve(false);return;}
  const im=new Image();hdState.set(t,'pending');
  im.onload=()=>{hdImages.set(t,im);hdState.set(t,'ready');resolve(true);};
  im.onerror=()=>{hdState.set(t,'error');resolve(false);};
  im.src='./js/assets/workplaces-59/'+file+'.webp'+(typeof location!=='undefined'?'?v=workplace-hd-59':'');
 })));
 return hdPreparation;
}
prepareHD();
const mask=(depth,poly,id='furniture')=>({depth,poly,id});
const rectMask=(depth,x,y,w,h,id)=>mask(depth,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],id);
const hdPieces={
 office:[
  mask(382,[[375,314],[380,306],[586,306],[589,316],[589,343],[579,343],[579,382],[566,382],[566,366],[394,366],[394,382],[381,382],[381,343],[375,343]],'counter'),
  rectMask(443,230,365,130,79),rectMask(443,603,365,138,79),
 ],
 sports:[mask(378,[[439,317],[444,303],[512,303],[517,315],[517,340],[510,340],[510,378],[500,378],[500,360],[456,360],[456,378],[444,378],[444,340],[439,340]],'counter'),rectMask(543,648,498,112,45)],
 school:[mask(367,[[389,313],[396,299],[565,299],[571,314],[571,335],[565,336],[565,368],[554,368],[554,352],[406,352],[406,368],[394,368],[394,336],[389,334]],'counter'),rectMask(440,271,378,93,62),rectMask(440,431,378,98,62),rectMask(440,593,378,96,62)],
 shop:[mask(380,[[373,321],[380,306],[584,306],[588,321],[588,342],[581,342],[581,380],[566,380],[566,367],[392,367],[392,380],[378,380],[378,342],[373,341]],'counter'),rectMask(435,228,370,121,65),rectMask(435,614,370,120,65),rectMask(555,778,444,132,111),rectMask(399,789,310,122,89)],
 pizza:[mask(384,[[330,319],[338,300],[621,300],[629,319],[629,340],[622,340],[622,384],[610,384],[610,364],[350,364],[350,384],[337,384],[337,340],[330,340]],'counter')]
};
const frontMask=rectMask(630,0,611,W,29,'front');
function renderImage(ctx,im){ctx.drawImage(im,0,0,W,H);}
function drawHDPiece(ctx,im,p){
 ctx.save();ctx.beginPath();p.poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();renderImage(ctx,im);ctx.restore();
}
// Keep original action timing while making only tiny, material-matched
// changes to the real high-density work surface, rather than painting a
// large flat procedural prop over the authored scene.
function hdActivity(ctx,t,stage,working){
 if(!working)return;
 if(t==='office'){ctx.save();ctx.strokeStyle='#795d43';ctx.lineWidth=1;for(let j=0;j<stage;j++){ctx.beginPath();ctx.moveTo(450+j*13,316);ctx.lineTo(450+j*13,321);ctx.stroke();}ctx.restore();}
 if(t==='sports'){ctx.save();ctx.fillStyle='#8d7855';for(let i=0;i<stage;i++)ctx.fillRect(461,312+i*4,8,1);ctx.restore();}
 if(t==='school'){ctx.save();ctx.fillStyle='#91724e';for(let i=0;i<stage;i++)ctx.fillRect(459+i*8,317,5,1);ctx.restore();}
 if(t==='shop'){ctx.save();ctx.fillStyle='#cb9570';for(let i=0;i<stage;i++)ctx.fillRect(542+i*6,318,4,1);ctx.restore();}
 if(t==='pizza'){ctx.save();const toppings=[[467,310],[482,306],[494,313],[477,318],[500,319],[458,317],[488,322],[469,323],[493,305]];
  for(let i=0;i<stage*3;i++){const [x,y]=toppings[i];ctx.fillStyle='#9c4b31';ctx.fillRect(x-2,y-1,5,3);ctx.fillStyle='#dc9860';ctx.fillRect(x-1,y-1,2,1);ctx.fillStyle='#61814d';ctx.fillRect(x+3,y+1,2,2);}ctx.restore();}
}
let nameplates;
function draw(ctx,type,actors=[],opts={}){
 const t=key(type),m=template(type);if(!m)return false;const poses=opts.poses||window.GANISASU_CHARACTER_POSES,stamp=opts.stamp??Date.now(),hd=hdImages.get(t);
 ctx.save();ctx.imageSmoothingEnabled=false;renderImage(ctx,hd||m.base);
 const actual=actors.map(a=>a?.r?{r:a.r,p:a.p||position(t,a.r.ai)}:{r:a,p:position(t,a?.ai)}).filter(a=>a.r&&a.p);
 const working=actual.some(a=>a.p.role==='owner'&&a.r.ai?.roomPhase==='work');
 const stage=working?Math.floor(stamp/650)%4:0;
 if(hd&&t==='pizza'&&working){ctx.save();ctx.globalAlpha=.2+stage*.06;
  for(let i=0;i<4;i++){const xx=451+i*14,yy=225-((stage+i*3)%5)*2;ctx.fillStyle=i%2?'#fff2b5':'#f7b461';ctx.fillRect(xx,yy,3,7);}
  ctx.restore();}

 // Subtle masonry-oven flame progression is behind the people and furniture.
 if(!hd&&t==='pizza'&&working){ctx.save();ctx.scale(S,S);const gx=240,gy=113;for(let i=0;i<4;i++){
  const x=gx-15+i*9,top=gy-5-((stage+i*3)%6);polygon(ctx,[[x,gy],[x+1,top],[x+5,gy-4],[x+7,gy]],i%2?'#efbc70':'#eaa154');r(ctx,x+2,gy-2,3,2,'#f4ca80');
 }ctx.restore();}

 const pieces=hd?[...hdPieces[t],frontMask]:m.pieces;
 const scene=[...pieces.map(piece=>({piece,depth:piece.depth})),...actual.map(a=>({...a,depth:a.p.depth??a.p.y}))];
 scene.sort((a,b)=>a.depth-b.depth).forEach(item=>{
  if(item.piece){
   if(hd){drawHDPiece(ctx,hd,item.piece);if(item.piece.id==='counter')hdActivity(ctx,t,stage,working);}
   else{renderImage(ctx,item.piece.image);if(item.piece.id==='counter'){ctx.save();ctx.scale(S,S);worktop(ctx,t,stage,palette[t]);ctx.restore();}}
   return;
  }
  const {r:person,p}=item;if(p.alpha<.001)return;ctx.save();ctx.globalAlpha=p.alpha??1;
  let dir=p.direction;
  // Work naturally faces the visitors, periodically looking at the surface
  // and side materials; no disconnected limbs or arbitrary composited hands.
  if(p.role==='owner'&&person.ai?.roomPhase==='work'){dir=['south','south','east','south','west'][Math.floor(stamp/800)%5];}
  if(!poses?.draw(ctx,person,p.pose,p.x,p.y,{scale:(['つむごん','いおっち','ういっち'].includes(person.name))?1.55:1.53,stamp,direction:dir,facing:p.facing,hipX:p.hip?.x,hipY:p.hip?.y,roomSeat:p.pose==='seat',stepDistance:p.stepDistance,tone:'day'})){
   if(opts.drawFallback)opts.drawFallback(ctx,person,p);
  }
  ctx.restore();
 });
 // Names use the same calm and delayed positioning as the existing rooms.
 if(opts.names!==false){
  nameplates??=window.GANISASU_INTERIOR_ART?.createNameplates();
  nameplates?.draw(ctx,actual.map(a=>a.r.ai?.roomPhase==='work'?{...a,p:{...a.p,y:a.p.y-(a.r.name==='ういっち'?63:(a.r.name==='つむごん'||a.r.name==='いおっち')?79:106)}}:a),{room:opts.roomId||type,type,width:W,height:H,stamp});
 }
 ctx.restore();return actual;
}
// A six-person pizza night in the real workplace. The room remains exactly
// the same authored background; the two rolling work stations are brought
// out for this event only. Sprite hands/hips come from the actual character
// atlas (including equipped outfits), never improvised floating limbs.
const PIZZA_CAST=Object.freeze(['まゆっち','だいっち','けつっち','たけっち','かずきっち','おふうっち']);
const PIZZA_ROLES=Object.freeze(['ソースを塗る','石窯で焼く','生地をこねる','具材をのせる','チーズをかける','生地を広げる']);
const pizzaClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const pizzaEase=t=>{t=clean(t);return t*t*(3-2*t);};
function pizzaTray(g,x,y,stage=0,scale=1){
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);
 oval(g,1,5,28,10,'#936a46');oval(g,0,3,26,10,'#674d36');oval(g,0,1,24,9,'#b69d77');
 oval(g,0,0,22,8,'#98603b');oval(g,0,-2,20,7,'#e4aa5f');oval(g,0,-3,18,6,stage>0?'#cc7750':'#f4d69b');
 oval(g,-7,-4,7,1,stage>0?'#eaa25f':'#fff0be');if(stage>1){
  const toppings=[[-11,-3],[8,-2],[1,-6],[-3,1],[12,1],[-7,-6],[4,2]];
  for(let i=0;i<Math.min(7,stage*2);i++){const [xx,yy]=toppings[i];oval(g,xx,yy,3,2,'#a64d37');r(g,xx-1,yy-1,2,1,'#e18a65');r(g,xx+2,yy+1,2,1,'#63844e');}
  for(let i=0;i<8;i++)r(g,-13+i*4,((i*7)%7)-3,2,1,'#f3d58b');
 }
 g.restore();
}
function pizzaIngredients(g,x,y,type){
 // Small shallow metal tins, seated properly on the worktop.
 box(g,x-20,y-8,40,16,'#9da297','#6f6853');box(g,x-17,y-6,34,11,type==='herbs'?'#5e874f':type==='cheese'?'#efd693':'#b75c40','#d1c7a7');
 for(let i=0;i<12;i++)r(g,x-14+(i*7)%29,y-4+(i*5)%8,2+i%2,1,type==='herbs'?(i%2?'#b4c477':'#688457'):type==='cheese'?(i%2?'#f8e9b1':'#d8b971'):(i%2?'#de9061':'#963e31'));
}
function rollPin(g,x,y){
 r(g,x-21,y-2,42,4,'#805435');r(g,x-15,y-4,30,8,'#a86e3b');r(g,x-14,y-4,28,2,'#edbd7d');r(g,x-14,y+2,28,1,'#704b32');r(g,x-21,y-2,6,2,'#b17f4e');r(g,x+15,y-2,6,2,'#b17f4e');
}
function rollingTable(g,x,y,w,front=false){
 // Keep the top and apron separable: the actor's hand stays over the top,
 // while the panel masks only their hips/legs at the correct depth.
 if(!front){
  oval(g,x+w/2,y+49,w/2+8,7,'rgba(89,53,32,.18)');
  r(g,x+5,y+23,7,26,'#754a36');r(g,x+w-12,y+23,7,26,'#754a36');r(g,x+7,y+25,2,21,'#b98859');r(g,x+w-10,y+25,2,21,'#b98859');
  polygon(g,[[x+3,y],[x+w-3,y],[x+w+3,y+24],[x-3,y+24]],'#624832');
  polygon(g,[[x+4,y+2],[x+w-4,y+2],[x+w+1,y+21],[x-1,y+21]],'#dbb989');
  r(g,x+5,y+3,w-10,2,'#f2dcb1');r(g,x+2,y+19,w-4,2,'#a18668');grain(g,x+6,y+5,w-12,13,'#f2d2a8','#b08760',x);
  for(let j=0;j<4;j++)r(g,x+7+(j%2)*4,y+6+j*4,w-15-(j%2)*8,1,j%2?'#dab48a':'#e8c39b');
 }else{
  r(g,x-3,y+23,w+6,15,'#774c34');r(g,x,y+24,w,2,'#daad76');r(g,x,y+27,w,8,'#b98050');
  for(let dx=6;dx<w-5;dx+=31){r(g,x+dx,y+28,24,6,'#986440');r(g,x+dx+3,y+28,20,1,'#d29c65');r(g,x+dx+11,y+30,5,1,'#e5bf82');}
  for(const xx of [x+8,x+w-8]){oval(g,xx,y+48,5,4,'#4d4a42');r(g,xx-2,y+45,4,3,'#b3aaa0');}
 }
}
function pizzaPartyPositions(event,residents,stamp){
 if(!event||event.ruleId!=='pizzaParty'||!Array.isArray(residents))return [];
 const people=new Map(residents.map(r=>[String(r?.id),r]));
 const ordered=event.residents?.map(id=>people.get(String(id)))||[];
 if(ordered.length!==6||ordered.some((v,i)=>!v||v.name!==PIZZA_CAST[i]))return [];
 const age=Math.max(0,Math.min(Number(event.duration)||32000,Number(stamp)-(Number(event.at)||0)));
 const phase=(i,period=1800)=>wrap(age+i*385,period)/period;
 // Existing countertop (two facing workers) and two mobile prep stations.
 // The oven chef uses the path along the clear rear aisle.
 const stations=[{x:400,hipY:311,facing:1},{x:610,y:278,facing:-1},{x:289,hipY:462,facing:1},{x:551,hipY:462,facing:1},{x:700,hipY:462,facing:-1},{x:523,hipY:311,facing:-1}];
 return ordered.map((person,i)=>{
  const st=stations[i],s=phase(i),reach=s>.20&&s<.68?2:s>.10&&s<.82?1:0;
  if(i===1){
   // Approach the masonry oven with the peel, then step back; all feet
   // remain in the clear strip behind the existing kitchen counter.
   const f=wrap(age,8000)/8000,shift=34*(pizzaEase((f-.14)/.20)-pizzaEase((f-.56)/.20));
   const moving=f>.14&&f<.34||f>.56&&f<.76;
   const x=610-shift;
   return {r:person,p:{x,y:278,depth:278,pose:moving?'walk':'idle',direction:moving&&f>.56?'east':'west',facing:-1,alpha:1,renderScale:1.43,stepDistance:shift,role:PIZZA_ROLES[i],labelY:205,age}};
  }
  return {r:person,p:{x:st.x,y:st.hipY+32,depth:st.hipY+32,pose:'eat',direction:st.facing===1?'east':'west',facing:st.facing,hip:{x:st.x,y:st.hipY},alpha:1,renderScale:1.43,mealPhase:reach,role:PIZZA_ROLES[i],age}};
 });
}
function drawPizzaParty(ctx,event,residents,opts={}){
 const stamp=opts.stamp??Date.now(),actual=pizzaPartyPositions(event,residents,stamp),m=template('pizza'),hd=hdImages.get('pizza'),P=opts.poses||window.GANISASU_CHARACTER_POSES;
 if(actual.length!==6)return false;
 const age=actual[0].p.age,stage=Math.floor(age/1900)%4;
 // Authored reach-frame palm anchors in native atlas pixels, transformed
 // by exactly the same side-facing, scale and hip coordinates as P.draw.
 const grips={0:[[24.81,-7.50],[31.23,-14.50]],2:[[21.12,-11.73],[27.74,-13.36]],3:[[22.19,-7.11],[26.22,-9.00]],4:[[26.83,-7.50],[28.95,-8.38]],5:[[20.72,-12.00],[26.16,-16.58]]};
 const grip=i=>{const p=actual[i].p;if(!p.mealPhase)return null;const q=grips[i][p.mealPhase-1],s=p.renderScale*1.5/2;return {x:Math.round(p.hip.x+q[0]*s*p.facing),y:Math.round(p.hip.y+q[1]*s)};};
 ctx.save();ctx.imageSmoothingEnabled=false;renderImage(ctx,hd||m.base);
 if(!hd)renderImage(ctx,m.pieces.find(p=>p.id==='counter').image);
 // The oven flame stays contained by the masonry opening, behind workers.
 ctx.save();ctx.globalAlpha=.25+.07*stage;for(let j=0;j<5;j++){const xx=447+j*14,yy=233-((stage+j*2)%5)*4;r(ctx,xx,yy,5,6,j%2?'#fff3b4':'#f9b15c');}ctx.restore();
 const tables=[[256,454,173],[520,454,213]];
 for(const [x,y,w] of tables)rollingTable(ctx,x,y,w,false);
 function actor({r:person,p}){
  if(!P?.draw(ctx,person,p.pose,p.x,p.y,{scale:p.renderScale,stamp,direction:p.direction,facing:p.facing,hipX:p.hip?.x,hipY:p.hip?.y,mealPhase:p.mealPhase,stepDistance:p.stepDistance,tone:'day'}))opts.drawFallback?.(ctx,person,p);
 }
 // Chef and rear prep people appear in normal depth order. Their tools
 // have short visible handles adjacent to the reaching sprite hand.
 actor(actual[1]);
 const chef=actual[1].p,ovenPhase=wrap(age,8000)/8000,load=ovenPhase<.48;
 // Peel projects from the chef's near hand, not from the head or off-body.
 const gripX=chef.x-12,gripY=chef.y-24,bladeX=gripX-62;
 line(ctx,Math.round(gripX),gripY,Math.round(bladeX),gripY-25,'#76513a');
 line(ctx,Math.round(gripX),gripY-1,Math.round(bladeX),gripY-26,'#e1b378');
 oval(ctx,Math.round(bladeX)-8,gripY-27,18,6,'#827d68');oval(ctx,Math.round(bladeX)-8,gripY-28,16,5,'#bcbaa1');
 if(load||ovenPhase>.76)pizzaTray(ctx,Math.round(bladeX)-8,gripY-31,load?2:3,.64);
 actor(actual[0]);actor(actual[5]);
 // A narrowly clipped foreground panel retains the real high-density
 // pixels from the original counter. Its upper edge is below the hands.
 if(hd){ctx.save();ctx.beginPath();ctx.rect(326,315,306,73);ctx.clip();renderImage(ctx,hd);ctx.restore();}
 else{ctx.save();ctx.beginPath();ctx.rect(330,315,300,69);ctx.clip();renderImage(ctx,m.pieces.find(p=>p.id==='counter').image);ctx.restore();}
 // Pizza base and sauce progress in the very same position as the existing
 // countertop design, with a second board for shared kneading.
 if(hd)hdActivity(ctx,'pizza',stage,true);else pizzaTray(ctx,480,316,stage,.95);
 const sauce=grip(0);if(sauce){line(ctx,sauce.x,sauce.y,sauce.x+12,sauce.y+7,'#8c6545');r(ctx,sauce.x+11,sauce.y+6,6,4,'#b75e40');}
 const stretch=grip(5);if(stretch){line(ctx,stretch.x,stretch.y,stretch.x-11,stretch.y+7,'#a57c50');r(ctx,stretch.x-13,stretch.y+6,4,5,'#ead1a1');}
 for(const i of [2,3,4])actor(actual[i]);
 for(const [x,y,w] of tables){ctx.save();ctx.beginPath();ctx.rect(x-4,y+10,w+8,48);ctx.clip();rollingTable(ctx,x,y,w,false);ctx.restore();rollingTable(ctx,x,y,w,true);if(hd){/* Match the existing joinery grain. */ctx.drawImage(hd,340,342,280,22,x,y+25,w,11);}}
 const knead=grip(2);
 // Flour on the wooden board, a visibly flattened piece of dough, and
 // a rolling pin that travels a short distance with the actual reach pose.
 box(ctx,303,457,72,19,'#cba786','#866346');r(ctx,306,459,66,1,'#edd9b0');
 for(let i=0;i<12;i++)r(ctx,309+(i*11)%61,461+(i*7)%12,2,1,'#f7e7c8');
 pizzaTray(ctx,341,466,0,1.03);if(knead){rollPin(ctx,knead.x+16,knead.y+1);}else rollPin(ctx,338,459);
 pizzaIngredients(ctx,383,465,'herbs');
 pizzaTray(ctx,625,466,1+stage,.94);pizzaIngredients(ctx,558,464,'herbs');pizzaIngredients(ctx,708,464,'cheese');
 // Pinched topping and shredded cheese fall over the small trays adjacent
 // to the very same palm; particles never originate from a floating limb.
 for(const [i,color] of [[3,'#bb5e3e'],[4,'#f6dc95']]){const q=grip(i);if(!q)continue;const sign=actual[i].p.facing;for(let j=0;j<3;j++){const f=wrap(age+j*137,680)/680;r(ctx,q.x+Math.round(sign*(3+f*13)),q.y+Math.round(f*13),2+(j%2),2,color);}}
 if(hd)drawHDPiece(ctx,hd,frontMask);else renderImage(ctx,m.pieces.find(p=>p.id==='front').image);
 if(opts.names!==false){nameplates??=window.GANISASU_INTERIOR_ART?.createNameplates();nameplates?.draw(ctx,actual,{room:opts.roomId||'pizza-party',type:'pizza',width:W,height:H,stamp});}
 ctx.restore();return actual;
}
window.GANISASU_WORKPLACE_ART={WIDTH:W,HEIGHT:H,key,room,rooms,has,position,draw,drawPizzaParty,pizzaPartyPositions,pizzaPartyRoles:PIZZA_ROLES,prepareHD,hdReady:type=>hdState.get(key(type))==='ready',hdPieces};
})();
