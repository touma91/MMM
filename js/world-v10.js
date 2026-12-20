/* GANISASU TOWN Ver.10.7 — modular world engine, A* navigation, collisions and activity poses */
(()=>{
'use strict';
const game = (typeof s !== 'undefined') ? s : window.s;
if(!game) throw new Error('Game save state is unavailable');
const WORLD_W=800, WORLD_H=1400, CELL=20, COLS=WORLD_W/CELL, ROWS=WORLD_H/CELL;
const now=()=>Date.now();
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const world=game.world||(game.world={});
world.version=10;
world.clock=world.clock||{totalMinutes:480,lastRealAt:now()};
world.clock.totalMinutes=Number(world.clock.totalMinutes)||480;
world.builtBuildings=Array.isArray(world.builtBuildings)?world.builtBuildings:[];
world.unlockedEggs=Array.isArray(world.unlockedEggs)?world.unlockedEggs:[];
world.pairEvents=world.pairEvents||{};
world.expansionUnlocked=!!world.expansionUnlocked;

const assetData=window.GANISASU_ASSETS||{};
const images={};
function loadImage(name,src){return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve((images[name]=im));im.onerror=()=>resolve(null);im.src=src;});}
const imagePromises=Object.entries(assetData).map(([k,v])=>loadImage(k,v));

const V10=window.V10={version:'10.7',ready:false,debug:new URLSearchParams(location.search).has('debug'),currentInterior:null,currentBuilding:null,lastTick:0,lastRender:0,lastSave:0,raf:0,groundCanvas:null,terrainCanvas:null,pathCanvas:null,boundaryCanvas:null,grid:null,objectList:[],layerCount:3,facilities:{},lastMessage:'',cameraW:WORLD_W,cameraH:WORLD_H};

const sceneObjects=[
 {id:'ferris',asset:'ferris',x:62,y:44,w:224,h:250,depth:290,hit:{x:65,y:45,w:225,h:260},collider:{type:'poly',points:[[104,210],[240,210],[276,282],[90,282]]}},
 {id:'wisteria',asset:'wisteria',x:316,y:55,w:180,h:142,depth:205,hit:{x:315,y:55,w:185,h:145},collider:{type:'poly',points:[[356,158],[460,158],[484,207],[336,207]]}},
 {id:'pond',asset:'pond_small',x:575,y:166,w:190,h:146,depth:320,hit:{x:570,y:160,w:205,h:160},collider:{type:'poly',points:[[602,194],[724,184],[766,260],[742,321],[600,310],[574,255]]}},
 {id:'carousel',asset:'carousel',x:308,y:291,w:184,h:188,depth:479,hit:{x:305,y:290,w:190,h:195},collider:{type:'circle',x:400,y:430,r:63}},
 {id:'onsen',asset:'onsen',x:12,y:375,w:278,h:250,depth:625,hit:{x:10,y:370,w:285,h:260},collider:{type:'poly',points:[[28,418],[78,389],[235,395],[286,470],[270,545],[220,558],[207,538],[171,538],[151,558],[75,552],[34,508]],gaps:[{x:145,y:530,w:70,h:55}]}},
 {id:'cafe',asset:'foodcourt',x:500,y:376,w:292,h:230,depth:606,hit:{x:500,y:370,w:295,h:240},collider:{type:'poly',points:[[532,414],[584,384],[734,391],[785,440],[777,554],[710,563],[686,540],[624,540],[602,562],[532,542]],gaps:[{x:610,y:535,w:92,h:58}]}},
 {id:'fountain',asset:'fountain',x:320,y:615,w:160,h:136,depth:751,hit:{x:320,y:615,w:160,h:140},collider:{type:'circle',x:400,y:690,r:57}},
 {id:'playground',asset:'playground',x:555,y:780,w:230,h:205,depth:985,hit:{x:555,y:780,w:235,h:210},collider:{type:'poly',points:[[598,840],[749,830],[780,922],[755,976],[587,965],[562,900]]}}
];
const props=[
 // Perimeter trees and small woodland clusters are individual collision-aware sprites.
 {id:'treeFarNW',asset:'tree_round',x:4,y:60,w:94,h:112,depth:170,collider:{type:'circle',x:51,y:153,r:14}},
 {id:'treeFarNE',asset:'tree_round',x:700,y:56,w:94,h:112,depth:168,collider:{type:'circle',x:747,y:150,r:14}},
 {id:'treeMidWest2',asset:'tree_round',x:8,y:548,w:95,h:113,depth:661,collider:{type:'circle',x:55,y:642,r:14}},
 {id:'treeMidEast2',asset:'tree_round',x:700,y:545,w:95,h:113,depth:658,collider:{type:'circle',x:747,y:640,r:14}},
 {id:'treeLowerWest2',asset:'tree_round',x:2,y:1080,w:94,h:112,depth:1192,collider:{type:'circle',x:49,y:1173,r:14}},
 {id:'treeLowerEast2',asset:'tree_round',x:704,y:1080,w:94,h:112,depth:1192,collider:{type:'circle',x:751,y:1173,r:14}},
 {id:'borderFlowersW',asset:'flower_strip',x:30,y:220,w:150,h:46,depth:266},
 {id:'borderFlowersE',asset:'flower_strip',x:620,y:220,w:150,h:46,depth:266},
 {id:'borderFlowersSW',asset:'flower_strip',x:38,y:1008,w:155,h:48,depth:1056},
 {id:'borderFlowersSE',asset:'flower_strip',x:610,y:1008,w:155,h:48,depth:1056},
 // Large canopy trees and seasonal cherry trees are separate objects with trunk collision only.
 {id:'treeNW',asset:'tree_round',x:18,y:300,w:106,h:122,depth:418,collider:{type:'circle',x:70,y:400,r:15}},
 {id:'treeSW',asset:'tree_round',x:28,y:735,w:112,h:126,depth:855,collider:{type:'circle',x:82,y:839,r:16}},
 {id:'treeNE',asset:'tree_round',x:678,y:330,w:100,h:118,depth:446,collider:{type:'circle',x:728,y:426,r:15}},
 {id:'treeSE',asset:'tree_round',x:682,y:710,w:105,h:124,depth:834,collider:{type:'circle',x:733,y:807,r:15}},
 {id:'cherryWest',asset:'extCherryWest',x:6,y:875,w:138,h:164,depth:1038,collider:{type:'circle',x:70,y:1024,r:16}},
 {id:'cherryEast',asset:'extCherryEast',x:655,y:875,w:142,h:164,depth:1038,collider:{type:'circle',x:720,y:1022,r:16}},
 {id:'treeLotWest',asset:'tree_round',x:28,y:1178,w:92,h:108,depth:1280,collider:{type:'circle',x:73,y:1264,r:14}},
 {id:'treeLotEast',asset:'tree_round',x:682,y:1175,w:92,h:108,depth:1280,collider:{type:'circle',x:727,y:1262,r:14}},
 // Flower beds, shrubs and low hedges.
 {id:'flowerA',asset:'flowerbox_purple',x:280,y:245,w:68,h:54,depth:298,collider:{type:'rect',x:292,y:282,w:43,h:12}},
 {id:'flowerB',asset:'flowerbox_red',x:470,y:240,w:72,h:58,depth:298,collider:{type:'rect',x:483,y:278,w:46,h:12}},
 {id:'flowerC',asset:'flowerbox_purple',x:280,y:590,w:72,h:58,depth:648,collider:{type:'rect',x:293,y:628,w:46,h:12}},
 {id:'flowerD',asset:'flowerbox_red',x:450,y:590,w:72,h:58,depth:648,collider:{type:'rect',x:463,y:628,w:46,h:12}},
 {id:'flowerE',asset:'flowerbed',x:275,y:760,w:92,h:64,depth:824,collider:{type:'rect',x:286,y:782,w:65,h:28}},
 {id:'flowerF',asset:'flowerbed',x:430,y:760,w:92,h:64,depth:824,collider:{type:'rect',x:445,y:782,w:65,h:28}},
 {id:'flowerG',asset:'flowerbox_purple',x:255,y:970,w:74,h:58,depth:1028,collider:{type:'rect',x:269,y:1008,w:45,h:12}},
 {id:'flowerH',asset:'flowerbox_red',x:470,y:970,w:74,h:58,depth:1028,collider:{type:'rect',x:484,y:1008,w:45,h:12}},
 {id:'hedgeW',asset:'hedge',x:25,y:1045,w:100,h:50,depth:1095,collider:{type:'rect',x:40,y:1070,w:75,h:15}},
 {id:'hedgeE',asset:'hedge',x:675,y:1045,w:100,h:50,depth:1095,collider:{type:'rect',x:690,y:1070,w:75,h:15}},
 // Furniture. Seat positions and blockers are registered separately below.
 {id:'benchNW',asset:'bench',x:286,y:530,w:82,h:58,depth:588,collider:{type:'rect',x:301,y:552,w:52,h:17}},
 {id:'benchNE',asset:'bench',x:434,y:530,w:82,h:58,depth:588,collider:{type:'rect',x:449,y:552,w:52,h:17}},
 {id:'benchWest',asset:'bench',x:173,y:730,w:90,h:62,depth:792,collider:{type:'rect',x:192,y:755,w:54,h:17}},
 {id:'benchEast',asset:'bench',x:538,y:730,w:90,h:62,depth:792,collider:{type:'rect',x:557,y:755,w:54,h:17}},
 {id:'benchSouthWest',asset:'bench',x:255,y:920,w:90,h:62,depth:982,collider:{type:'rect',x:274,y:945,w:54,h:17}},
 {id:'benchSouthEast',asset:'bench',x:455,y:920,w:90,h:62,depth:982,collider:{type:'rect',x:474,y:945,w:54,h:17}},
 {id:'picnicLeft',asset:'picnic_table',x:78,y:850,w:150,h:78,depth:928,collider:{type:'rect',x:113,y:881,w:82,h:23}},
 {id:'picnicRight',asset:'picnic_table',x:570,y:1020,w:150,h:78,depth:1098,collider:{type:'rect',x:606,y:1050,w:82,h:23}},
 // Lamps and small scenic pieces.
 {id:'lamp1',asset:'lamp_single',x:270,y:650,w:34,h:62,depth:712},
 {id:'lamp2',asset:'lamp_single',x:496,y:650,w:34,h:62,depth:712},
 {id:'lamp3',asset:'lamp_single',x:285,y:870,w:34,h:62,depth:932},
 {id:'lamp4',asset:'lamp_single',x:482,y:870,w:34,h:62,depth:932},
 {id:'flagW',asset:'flag',x:70,y:990,w:26,h:58,depth:1048},
 {id:'flagE',asset:'flag',x:704,y:990,w:26,h:58,depth:1048},
 {id:'lotFlowerWest',asset:'flowerbox_red',x:120,y:1290,w:70,h:58,depth:1348},
 {id:'lotFlowerEast',asset:'flowerbox_purple',x:610,y:1290,w:70,h:58,depth:1348},
 // Additional scenic dressing restores the rich, lived-in density of the original illustrated plaza.
 // These accents sit beside circulation routes so residents retain clear walking corridors.
 {id:'autumnTreeNorthWest',asset:'tree_autumn',x:105,y:70,w:88,h:112,depth:177,collider:{type:'circle',x:149,y:163,r:13}},
 {id:'autumnTreeNorthEast',asset:'tree_autumn',x:606,y:74,w:86,h:110,depth:181,collider:{type:'circle',x:649,y:166,r:13}},
 {id:'yellowGardenNorth',asset:'flower_yellow',x:206,y:178,w:62,h:52,depth:228},
 {id:'whiteGardenNorth',asset:'flower_yellow',x:528,y:178,w:62,h:52,depth:228},
 {id:'grassFlowerWest',asset:'grass_flower_white',x:112,y:420,w:112,h:84,depth:500},
 {id:'grassFlowerEast',asset:'grass_flower_pink',x:578,y:420,w:112,h:84,depth:500},
 {id:'flowerBedMidWest',asset:'flowerbed',x:128,y:675,w:86,h:62,depth:735},
 {id:'flowerBedMidEast',asset:'flowerbed',x:586,y:675,w:86,h:62,depth:735},
 {id:'lampDoubleNorth',asset:'lamp_double',x:255,y:345,w:42,h:72,depth:415},
 {id:'lampDoubleSouth',asset:'lamp_double',x:505,y:845,w:42,h:72,depth:917},
 {id:'lampTallWest',asset:'lamp_tall',x:130,y:945,w:28,h:64,depth:1009},
 {id:'lampTallEast',asset:'lamp_tall',x:642,y:945,w:28,h:64,depth:1009},
 {id:'signboardEntrance',asset:'signboard',x:350,y:1280,w:76,h:70,depth:1350,collider:{type:'rect',x:378,y:1328,w:20,h:12}},
 {id:'hedgeNorthWest',asset:'hedge',x:198,y:118,w:84,h:42,depth:160,collider:{type:'rect',x:212,y:146,w:56,h:10}},
 {id:'hedgeNorthEast',asset:'hedge',x:520,y:118,w:84,h:42,depth:160,collider:{type:'rect',x:534,y:146,w:56,h:10}},
 {id:'flowerStripLowerWest',asset:'flower_strip',x:112,y:1110,w:126,h:44,depth:1154},
 {id:'flowerStripLowerEast',asset:'flower_strip',x:560,y:1110,w:126,h:44,depth:1154},
 {id:'woodFenceWest',asset:'fence_wood',x:30,y:895,w:42,h:54,depth:949,collider:{type:'rect',x:45,y:930,w:12,h:14}},
 {id:'woodFenceEast',asset:'fence_wood',x:728,y:895,w:42,h:54,depth:949,collider:{type:'rect',x:743,y:930,w:12,h:14}},
 {id:'flowerboxExtraWest',asset:'flowerbox_purple',x:210,y:855,w:66,h:54,depth:909},
 {id:'flowerboxExtraEast',asset:'flowerbox_red',x:526,y:855,w:66,h:54,depth:909},
 {id:'autumnTreeSouthWest',asset:'tree_autumn',x:105,y:1170,w:82,h:104,depth:1274,collider:{type:'circle',x:146,y:1260,r:12}},
 {id:'autumnTreeSouthEast',asset:'tree_autumn',x:610,y:1170,w:82,h:104,depth:1274,collider:{type:'circle',x:651,y:1260,r:12}},
 // Extra planting follows the curved promenades and fills lawn pockets without covering walkways.
 {id:'flowerMeadowWestUpper',asset:'grass_flower_pink',x:118,y:375,w:96,h:72,depth:447},
 {id:'flowerMeadowEastUpper',asset:'grass_flower_white',x:594,y:374,w:96,h:72,depth:446},
 {id:'flowerMeadowWestMiddle',asset:'grass_flower_white',x:112,y:668,w:98,h:72,depth:740},
 {id:'flowerMeadowEastMiddle',asset:'grass_flower_pink',x:590,y:666,w:98,h:72,depth:738},
 {id:'flowerMeadowWestLower',asset:'grass_flower_pink',x:108,y:952,w:102,h:76,depth:1028},
 {id:'flowerMeadowEastLower',asset:'grass_flower_white',x:590,y:952,w:102,h:76,depth:1028},
 {id:'flowerBedWestGate',asset:'flowerbed',x:205,y:1242,w:86,h:62,depth:1304},
 {id:'flowerBedEastGate',asset:'flowerbed',x:510,y:1242,w:86,h:62,depth:1304},
 {id:'flowerStripWestEdge',asset:'flower_strip',x:27,y:455,w:112,h:42,depth:497},
 {id:'flowerStripEastEdge',asset:'flower_strip',x:661,y:455,w:112,h:42,depth:497},
 {id:'hedgeWestPocket',asset:'hedge',x:31,y:665,w:86,h:43,depth:708,collider:{type:'rect',x:44,y:691,w:58,h:12}},
 {id:'hedgeEastPocket',asset:'hedge',x:683,y:665,w:86,h:43,depth:708,collider:{type:'rect',x:696,y:691,w:58,h:12}},
 {id:'flowerBoxWestGate',asset:'flowerbox_purple',x:285,y:1300,w:62,h:52,depth:1352},
 {id:'flowerBoxEastGate',asset:'flowerbox_red',x:453,y:1300,w:62,h:52,depth:1352},
];

const lots=[
 {id:'lotWest',x:170,y:1155,rect:{x:70,y:1065,w:200,h:158},node:'lotWestPath'},
 {id:'lotCenter',x:400,y:1155,rect:{x:295,y:1065,w:210,h:158},node:'lotCenterPath'},
 {id:'lotEast',x:630,y:1155,rect:{x:530,y:1065,w:200,h:158},node:'lotEastPath'}
];
const buildingMeta={
 architectOffice:{name:'ぶっち建築事務所',icon:'📐',requires:r=>r.some(x=>x.name==='ぶっち'),requireText:'ぶっちが広場にいる',interior:'office',capacity:3},
 sportsClub:{name:'たけっちスポーツクラブ',icon:'🏀',requires:r=>r.some(x=>x.name==='たけっち'),requireText:'たけっちが広場にいる',interior:'sports',capacity:4},
 library:{name:'ちいさな図書館',icon:'📚',requires:r=>r.length>=4,requireText:'住人4人以上',interior:'library',capacity:4},
 flowerShop:{name:'お花屋さん',icon:'🌷',requires:r=>r.length>=5,requireText:'住人5人以上',interior:'shop',capacity:3},
 gameCorner:{name:'ゲームコーナー',icon:'🕹️',requires:r=>r.length>=6,requireText:'住人6人以上',interior:'game',capacity:4}
};

const facilities={
 ferris:{id:'ferris',name:'観覧車',icon:'🎡',capacity:2,entrance:{x:265,y:300},slots:[{x:260,y:315},{x:285,y:320}],duration:17000,trait:'active',kind:'look'},
 carousel:{id:'carousel',name:'メリーゴーラウンド',icon:'🎠',capacity:3,entrance:{x:400,y:510},slots:[{x:340,y:515},{x:400,y:520},{x:460,y:515}],duration:15000,trait:'active',kind:'play'},
 onsen:{id:'onsen',name:'温泉',icon:'♨️',capacity:4,entrance:{x:190,y:585},entrySlots:[{x:150,y:590},{x:170,y:590},{x:190,y:590},{x:210,y:590}],slots:[{x:215,y:565},{x:235,y:580},{x:255,y:565},{x:200,y:600}],duration:30000,trait:'lazy',interior:'onsen',kind:'onsen',hit:{x:12,y:375,w:280,h:250}},
 cafe:{id:'cafe',name:'フードコート',icon:'🍴',capacity:6,entrance:{x:645,y:620},entrySlots:[{x:610,y:590},{x:630,y:590},{x:650,y:590},{x:670,y:590},{x:690,y:590},{x:710,y:590}],slots:Array.from({length:6},(_,i)=>({x:600+(i%3)*24,y:610+Math.floor(i/3)*18})),duration:27000,trait:'food',interior:'cafe',kind:'eat',hit:{x:500,y:376,w:292,h:230}},
 pond:{id:'pond',name:'滝の池',icon:'💧',capacity:3,entrance:{x:565,y:350},slots:[{x:565,y:355},{x:585,y:365},{x:605,y:355}],duration:15000,trait:'lazy',kind:'look',hit:{x:575,y:166,w:190,h:146}},
 wisteria:{id:'wisteria',name:'藤棚',icon:'🌸',capacity:3,entrance:{x:410,y:220},slots:[{x:365,y:225},{x:405,y:235},{x:445,y:225}],duration:16000,trait:'social',kind:'sit',hit:{x:316,y:55,w:180,h:142}},
 playground:{id:'playground',name:'遊具エリア',icon:'🛝',capacity:3,entrance:{x:570,y:980},slots:[{x:545,y:980},{x:570,y:1000},{x:595,y:980}],duration:17000,trait:'active',kind:'play',hit:{x:555,y:780,w:230,h:205}},
 picnic:{id:'picnic',name:'ピクニック',icon:'🧺',capacity:4,entrance:{x:180,y:930},slots:[{x:150,y:932},{x:178,y:942},{x:205,y:932},{x:230,y:944}],duration:17000,trait:'social',kind:'eat',hit:{x:78,y:850,w:150,h:78}},
 benchWest:{id:'benchWest',name:'西のベンチ',icon:'🪑',capacity:2,entrance:{x:220,y:790},slots:[{x:210,y:795},{x:235,y:795}],duration:16000,trait:'lazy',kind:'sit',hit:{x:173,y:730,w:90,h:62}},
 benchEast:{id:'benchEast',name:'東のベンチ',icon:'🪑',capacity:2,entrance:{x:585,y:790},slots:[{x:570,y:795},{x:595,y:795}],duration:16000,trait:'lazy',kind:'sit',hit:{x:538,y:730,w:90,h:62}},
 benchNorthWest:{id:'benchNorthWest',name:'北西のベンチ',icon:'🪑',capacity:2,entrance:{x:335,y:600},slots:[{x:320,y:601},{x:344,y:601}],duration:14000,trait:'lazy',kind:'sit',hit:{x:286,y:530,w:82,h:58}},
 benchNorthEast:{id:'benchNorthEast',name:'北東のベンチ',icon:'🪑',capacity:2,entrance:{x:475,y:600},slots:[{x:460,y:601},{x:484,y:601}],duration:14000,trait:'lazy',kind:'sit',hit:{x:434,y:530,w:82,h:58}},
 benchSouthWest:{id:'benchSouthWest',name:'南西のベンチ',icon:'🪑',capacity:2,entrance:{x:300,y:993},slots:[{x:285,y:993},{x:310,y:993}],duration:14000,trait:'lazy',kind:'sit',hit:{x:255,y:920,w:90,h:62}},
 benchSouthEast:{id:'benchSouthEast',name:'南東のベンチ',icon:'🪑',capacity:2,entrance:{x:500,y:993},slots:[{x:485,y:993},{x:510,y:993}],duration:14000,trait:'lazy',kind:'sit',hit:{x:455,y:920,w:90,h:62}},
 fountain:{id:'fountain',name:'中央の噴水',icon:'⛲',capacity:4,entrance:{x:400,y:770},slots:[{x:310,y:690},{x:490,y:690},{x:350,y:775},{x:450,y:775}],duration:14000,trait:'social',kind:'look',hit:{x:320,y:615,w:160,h:136}}
};

function builtFacilityList(){
 const out=[];
 for(const b of world.builtBuildings){const d=buildingMeta[b.type];if(!d)continue;out.push({id:b.id,name:d.name,icon:d.icon,capacity:d.capacity||3,entrance:{x:b.x,y:b.y+55},slots:[{x:b.x-20,y:b.y+70},{x:b.x+20,y:b.y+70},{x:b.x,y:b.y+82}],duration:18000,trait:b.type==='sportsClub'?'active':b.type==='architectOffice'||b.type==='library'?'smart':'social',kind:'use',interior:d.interior,built:b,hit:{x:b.x-78,y:b.y-100,w:156,h:132}});}
 return out;
}
function allFacilities(){return [...Object.values(facilities),...builtFacilityList()];}
function getFacility(id){return allFacilities().find(f=>f.id===id)||null;}
function occupancy(id){return (game.residents||[]).filter(r=>r.ai&&r.ai.facilityId===id&&['walk','visit'].includes(r.ai.mode)&&r.ai.reserved!==false).length;}
function visiting(id){return (game.residents||[]).filter(r=>r.ai&&r.ai.facilityId===id&&r.ai.mode==='visit').length;}
function queueLength(id){return (game.residents||[]).filter(r=>r.ai&&r.ai.facilityId===id&&r.ai.mode==='queue').length;}

// --- Collision model: polygon and circle shapes belong to individual objects. ---
function pointInPoly(x,y,pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))c=!c;}return c;}
function distToSegment(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;if(!l)return Math.hypot(px-ax,py-ay);const t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}
function inRect(x,y,r,pad=0){return x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;}
function pointBlockedByShape(x,y,shape,pad=9){
 if(!shape)return false;
 if(shape.type==='circle')return Math.hypot(x-shape.x,y-shape.y)<shape.r+pad;
 if(shape.type==='rect')return inRect(x,y,shape,pad);
 if(shape.type==='poly'){
  if(shape.gaps&&shape.gaps.some(g=>inRect(x,y,g,-pad*.3)))return false;
  if(pointInPoly(x,y,shape.points))return true;
  for(let i=0;i<shape.points.length;i++){const a=shape.points[i],b=shape.points[(i+1)%shape.points.length];if(distToSegment(x,y,a[0],a[1],b[0],b[1])<pad)return true;}
 }
 return false;
}
function colliders(){
 const list=[{type:'rect',x:14,y:18,w:16,h:1338},{type:'rect',x:770,y:18,w:16,h:1338},{type:'rect',x:22,y:16,w:756,h:15},{type:'rect',x:22,y:1356,w:330,h:18},{type:'rect',x:448,y:1356,w:330,h:18}];
 sceneObjects.forEach(o=>{if(o.collider)list.push(o.collider);});props.forEach(o=>{if(o.collider)list.push(o.collider);});
 world.builtBuildings.forEach(b=>list.push({type:'poly',points:[[b.x-70,b.y-70],[b.x+70,b.y-70],[b.x+70,b.y+32],[b.x+18,b.y+48],[b.x-70,b.y+32]],gaps:[{x:b.x-18,y:b.y+24,w:36,h:28}]}));
 return list;
}
let collisionShapes=[];
function isBlocked(x,y,pad=8){
 if(x<18||x>782||y<18||y>1382)return true;
 for(const shape of collisionShapes)if(pointBlockedByShape(x,y,shape,pad))return true;
 return false;
}
function buildGrid(){
 collisionShapes=colliders();const grid=new Uint8Array(COLS*ROWS),roadGrid=new Uint8Array(COLS*ROWS);
 let roadPixels=null;
 if(V10.pathCanvas){try{roadPixels=V10.pathCanvas.getContext('2d').getImageData(0,0,WORLD_W,WORLD_H).data;}catch(e){roadPixels=null;}}
 for(let gy=0;gy<ROWS;gy++)for(let gx=0;gx<COLS;gx++){
  const x=gx*CELL+CELL/2,y=gy*CELL+CELL/2;
  let blocked=isBlocked(x,y,8);
  if(!blocked){const q=7;blocked=isBlocked(x-q,y-q,4)||isBlocked(x+q,y-q,4)||isBlocked(x-q,y+q,4)||isBlocked(x+q,y+q,4);}
  const idx=gy*COLS+gx;grid[idx]=blocked?1:0;
  if(roadPixels){const p=(Math.floor(y)*WORLD_W+Math.floor(x))*4;roadGrid[idx]=roadPixels[p+3]>24?1:0;}
 }
 V10.grid=grid;V10.roadGrid=roadGrid;
}
let builtStructureSignature='';
function syncBuiltStructures(){
 const sig=(world.builtBuildings||[]).map(b=>[b.id,b.type,b.x,b.y,b.operational!==false].join(':')).sort().join('|');
 if(sig!==builtStructureSignature){buildGrid();V10.objectList=makeObjectList();builtStructureSignature=sig;}
}
function nearestFreeCell(x,y,maxRing=12){
 if(!V10.grid)buildGrid();
 const gx=clamp(Math.floor(x/CELL),0,COLS-1),gy=clamp(Math.floor(y/CELL),0,ROWS-1);
 if(!V10.grid[gy*COLS+gx])return {x:gx,y:gy};
 for(let r=1;r<=maxRing;r++)for(let yy=gy-r;yy<=gy+r;yy++)for(let xx=gx-r;xx<=gx+r;xx++){
  if(xx<0||yy<0||xx>=COLS||yy>=ROWS||Math.max(Math.abs(xx-gx),Math.abs(yy-gy))!==r)continue;
  if(!V10.grid[yy*COLS+xx])return {x:xx,y:yy};
 }
 return null;
}
class MinHeap{constructor(){this.a=[];}push(v){const a=this.a;a.push(v);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}pop(){const a=this.a;if(!a.length)return null;const root=a[0],last=a.pop();if(a.length){let i=0;while(true){let l=i*2+1,r=l+1,m=i;if(l<a.length&&a[l].f<a[m].f)m=l;if(r<a.length&&a[r].f<a[m].f)m=r;if(m===i)break;a[i]=a[m];i=m;}a[i]=last;}return root;}get length(){return this.a.length;}}
function cellId(x,y){return y*COLS+x;}
function findPath(startX,startY,targetX,targetY,ignoreResident=null){
 if(!V10.grid)buildGrid();
 const st=nearestFreeCell(startX,startY,14),goal=nearestFreeCell(targetX,targetY,4);
 if(!st||!goal)return null;
 if(st.x===goal.x&&st.y===goal.y)return [];
 const start=cellId(st.x,st.y),end=cellId(goal.x,goal.y),g=new Float32Array(COLS*ROWS);g.fill(Infinity);g[start]=0;
 const came=new Int32Array(COLS*ROWS);came.fill(-1);const closed=new Uint8Array(COLS*ROWS);const open=new MinHeap();
 const h=(x,y)=>{const dx=Math.abs(x-goal.x),dy=Math.abs(y-goal.y);return 10*Math.max(dx,dy)+4*Math.min(dx,dy);};
 const crowd=(game.residents||[]).filter(r=>r!==ignoreResident&&!r.ai?.inside&&r.ai?.mode!=='queue').map(r=>({x:r.wx,y:r.wy,mode:r.ai?.mode}));
 open.push({id:start,x:st.x,y:st.y,f:h(st.x,st.y)});
 const dirs=[[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]];
 let loops=0,found=false;
 while(open.length&&loops++<COLS*ROWS*2){
  const cur=open.pop();if(closed[cur.id])continue;closed[cur.id]=1;if(cur.id===end){found=true;break;}
  for(const [dx,dy,cost] of dirs){
   const nx=cur.x+dx,ny=cur.y+dy;if(nx<0||ny<0||nx>=COLS||ny>=ROWS)continue;
   const ni=cellId(nx,ny);if(V10.grid[ni]||closed[ni])continue;
   if(dx&&dy&&(V10.grid[cellId(cur.x+dx,cur.y)]||V10.grid[cellId(cur.x,cur.y+dy)]))continue;
   const px=nx*CELL+CELL/2,py=ny*CELL+CELL/2;let crowdPenalty=0;
   for(const other of crowd){const d=Math.hypot(px-other.x,py-other.y);if(d<27)crowdPenalty+=other.mode==='walk'?10:24;}
   // Kairosoft-like plaza movement: residents favor the broad visible paths,
   // but can still cross lawn when a facility or free-roam target requires it.
   const pathPenalty=V10.roadGrid?(V10.roadGrid[ni]?0:3.2):0;
   const ng=g[cur.id]+cost+crowdPenalty+pathPenalty;
   if(ng<g[ni]){g[ni]=ng;came[ni]=cur.id;open.push({id:ni,x:nx,y:ny,f:ng+h(nx,ny)});}
  }
 }
 if(!found)return null;
 const out=[];let cur=end;while(cur!==start&&cur>=0){const x=cur%COLS,y=Math.floor(cur/COLS);out.unshift({x:x*CELL+CELL/2,y:y*CELL+CELL/2});cur=came[cur];if(out.length>COLS*ROWS)return null;}
 return out;
}

// --- Independent ground tile map: no full-scene background image is used. ---
function createStonePaverPattern(ctx){
 // Warm, orderly brick pavers inspired by the original plaza: staggered rows,
 // small joints and a restrained terracotta/cream palette (not random pebble noise).
 const tile=document.createElement('canvas');tile.width=WORLD_W;tile.height=WORLD_H;
 const g=tile.getContext('2d');
 g.fillStyle='#d8c5a2';g.fillRect(0,0,WORLD_W,WORLD_H);
 const palette=['#e4d2b0','#dfcba7','#d9c29c','#e8d7b8','#d5bd94','#e1cba5','#d9c5a4','#ead9bb','#cfb58b','#d8bc91'];
 const rowStep=17;
 for(let row=-1;row<Math.ceil(WORLD_H/rowStep)+1;row++){
  const y=row*rowStep+(seeded(row+901)-.5)*1.6;
  const offset=(row%2?16:0)+(seeded(row+1401)-.5)*3;
  for(let col=-2;col<Math.ceil(WORLD_W/34)+2;col++){
   const seed=row*113+col*47+1901;
   const x=col*34+offset+(seeded(seed+1)-.5)*2;
   const w=30+seeded(seed+2)*5.5;
   const h=13.5+seeded(seed+3)*2.5;
   const j=Math.floor(seeded(seed+4)*palette.length);
   const bevel=1.2+seeded(seed+5)*1.2;
   g.beginPath();g.roundRect(x+.8,y+1.2,w,h,1.4);
   g.fillStyle='rgba(107,82,54,.16)';g.fill();
   g.beginPath();g.moveTo(x+bevel,y+.5);g.lineTo(x+w-1.5,y+.3+seeded(seed+6));
   g.lineTo(x+w-.3,y+h*.36);g.lineTo(x+w-1.2,y+h-.7);
   g.lineTo(x+bevel,y+h-.2);g.lineTo(x+.4,y+h*.62);g.closePath();
   g.fillStyle=palette[j];g.fill();
   g.strokeStyle='rgba(143,111,72,.34)';g.lineWidth=.85;g.stroke();
   g.strokeStyle='rgba(255,249,230,.55)';g.lineWidth=.65;
   g.beginPath();g.moveTo(x+2,y+1.8);g.lineTo(x+w-3,y+1.5);g.stroke();
   if(seeded(seed+7)>.76){g.fillStyle='rgba(166,124,76,.18)';g.fillRect(x+w*.55,y+h*.58,2,1);}
  }
 }
 return ctx.createPattern(tile,'no-repeat');
}
function drawStonePath(ctx,commands,width=36,pattern=null){
 // Broad, walkable park promenades with warm brick edging and a soft grass shoulder.
 const trace=()=>{ctx.beginPath();commands(ctx);};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 trace();ctx.strokeStyle='rgba(70,82,51,.18)';ctx.lineWidth=width+12;ctx.shadowColor='rgba(50,62,42,.16)';ctx.shadowBlur=4;ctx.stroke();ctx.shadowBlur=0;
 trace();ctx.strokeStyle='#9e8057';ctx.lineWidth=width+4.5;ctx.stroke();
 trace();ctx.strokeStyle='#d5bd96';ctx.lineWidth=width;ctx.stroke();
 trace();ctx.strokeStyle=pattern||'#dfcda9';ctx.lineWidth=width-3;ctx.stroke();
 trace();ctx.strokeStyle='rgba(255,248,225,.48)';ctx.lineWidth=1.3;ctx.stroke();
 ctx.restore();
}
function drawPavedLanding(ctx,x,y,rx,ry,pattern,seed=1){
 // Broad, integrated stone aprons make each facility entrance read as part of the path.
 ctx.save();ctx.beginPath();
 for(let i=0;i<14;i++){
  const a=Math.PI*2*i/14,mod=.93+seeded(seed+i*7)*.12;
  const px=x+Math.cos(a)*rx*mod,py=y+Math.sin(a)*ry*mod;
  if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
 }
 ctx.closePath();ctx.fillStyle='rgba(75,91,58,.13)';ctx.shadowColor='rgba(55,68,45,.16)';ctx.shadowBlur=3;ctx.fill();ctx.shadowBlur=0;
 ctx.fillStyle='#d0b68d';ctx.fill();ctx.fillStyle=pattern||'#dfcda9';ctx.fill();
 ctx.strokeStyle='rgba(143,111,72,.34)';ctx.lineWidth=1.3;ctx.stroke();
 ctx.strokeStyle='rgba(255,249,230,.38)';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
}
function traceCentralCourt(ctx){
 // The original wide circular fountain plaza: a large paved room, not a small blob.
 ctx.beginPath();ctx.ellipse(400,660,207,184,0,0,Math.PI*2);
}
function traceCarouselCourt(ctx){
 // A smaller circular forecourt wraps the carousel, matching the original park composition.
 ctx.beginPath();ctx.ellipse(400,390,126,111,0,0,Math.PI*2);
}
const roadRoutes=[
 // Main southern promenade: the same generous width as the original reference.
 {width:48,draw:p=>{p.moveTo(400,1398);p.bezierCurveTo(397,1290,404,1190,400,1090);p.bezierCurveTo(396,1000,402,922,400,836);}},
 // The northern spine reaches the carousel from the top edge of the circular court.
 {width:39,draw:p=>{p.moveTo(400,477);p.bezierCurveTo(398,488,402,500,400,514);}},
 // West and east approaches from the central plaza to the actual facility forecourts.
 {width:38,draw:p=>{p.moveTo(205,660);p.bezierCurveTo(194,652,185,643,188,632);}},
 {width:38,draw:p=>{p.moveTo(595,660);p.bezierCurveTo(610,650,627,637,645,630);}},
 // Ferris-wheel promenade: skirts the carousel's left edge and remains outside its footprint.
 {width:35,draw:p=>{p.moveTo(265,309);p.bezierCurveTo(279,343,282,380,282,420);p.bezierCurveTo(282,455,286,480,305,505);p.bezierCurveTo(322,527,344,543,366,559);}},
 // Wisteria -> pond -> east carousel edge: one broad, continuous garden promenade.
 {width:34,draw:p=>{p.moveTo(410,204);p.bezierCurveTo(454,202,495,207,523,231);p.bezierCurveTo(542,248,550,278,550,310);p.bezierCurveTo(550,326,550,340,555,351);p.bezierCurveTo(552,386,537,418,520,444);p.bezierCurveTo(506,465,488,483,467,500);}},
 // A short curved connector carries the carousel's south-side circulation into the court.
 {width:34,draw:p=>{p.moveTo(366,559);p.bezierCurveTo(379,540,391,521,400,505);}},
 // West lower garden loop: passes around the picnic tables before reaching the lower lawn.
 {width:32,draw:p=>{p.moveTo(205,690);p.bezierCurveTo(177,730,159,773,171,813);p.bezierCurveTo(181,840,215,851,250,858);p.bezierCurveTo(270,879,267,909,244,930);p.bezierCurveTo(224,944,200,945,180,941);}},
 // East lower garden loop: stays outside the playground and joins its southern approach.
 {width:32,draw:p=>{p.moveTo(590,690);p.bezierCurveTo(620,724,628,760,600,790);p.bezierCurveTo(570,818,540,833,525,870);p.bezierCurveTo(516,908,520,944,535,972);p.bezierCurveTo(545,987,558,995,570,999);}}
];
function drawRoadNetwork(ctx){
 const pavers=createStonePaverPattern(ctx);
 // Wide, near-circular brick forecourt with subtle concentric paving bands.
 ctx.save();ctx.shadowColor='rgba(53,66,42,.16)';ctx.shadowBlur=5;
 traceCentralCourt(ctx);ctx.fillStyle='rgba(87,76,55,.12)';ctx.fill();ctx.shadowBlur=0;
 traceCentralCourt(ctx);ctx.fillStyle='#c9ad83';ctx.fill();
 traceCentralCourt(ctx);ctx.fillStyle=pavers;ctx.fill();
 traceCentralCourt(ctx);ctx.strokeStyle='#9e8057';ctx.lineWidth=4;ctx.stroke();
 ctx.beginPath();ctx.ellipse(400,660,181,160,0,0,Math.PI*2);ctx.strokeStyle='rgba(151,116,77,.62)';ctx.lineWidth=2.5;ctx.stroke();
 ctx.beginPath();ctx.ellipse(400,660,158,139,0,0,Math.PI*2);ctx.strokeStyle='rgba(255,247,225,.54)';ctx.lineWidth=2;ctx.stroke();
 // Carousel forecourt is an independent paved circle; the building mask cuts its center,
 // leaving a readable promenade around the ride instead of a lumpy path intersection.
 traceCarouselCourt(ctx);ctx.fillStyle='rgba(87,76,55,.12)';ctx.fill();
 traceCarouselCourt(ctx);ctx.fillStyle='#c9ad83';ctx.fill();
 traceCarouselCourt(ctx);ctx.fillStyle=pavers;ctx.fill();
 traceCarouselCourt(ctx);ctx.strokeStyle='#9e8057';ctx.lineWidth=3.5;ctx.stroke();
 ctx.beginPath();ctx.ellipse(400,390,108,94,0,0,Math.PI*2);ctx.strokeStyle='rgba(255,247,225,.46)';ctx.lineWidth=2;ctx.stroke();
 ctx.restore();
 roadRoutes.forEach(route=>drawStonePath(ctx,route.draw,route.width,pavers));
 // Broad entrance aprons blend the road ends into each facility's doorstep.
 drawPavedLanding(ctx,265,310,27,18,pavers,501);
 drawPavedLanding(ctx,188,632,27,18,pavers,711);
 drawPavedLanding(ctx,645,630,29,18,pavers,821);
 drawPavedLanding(ctx,410,204,28,16,pavers,921);
 drawPavedLanding(ctx,555,351,25,17,pavers,1131);
 drawPavedLanding(ctx,570,999,27,17,pavers,1511);
 drawPavedLanding(ctx,180,941,27,17,pavers,1711);
 // Hard exclusion masks keep pavement out of building sprites and occupied plots.
 // These are deliberately tight enough to leave the front steps and approaches visible.
 ctx.save();ctx.globalCompositeOperation='destination-out';
 ctx.fillRect(12,375,278,250);       // hot spring building
 ctx.fillRect(500,376,292,230);      // food court
 // Carousel paving stays beneath its transparent sprite edges, preserving a continuous round forecourt.
 ctx.fillRect(62,44,224,250);        // Ferris wheel
 ctx.fillRect(316,55,180,142);       // wisteria pergola
 ctx.fillRect(575,166,190,146);      // waterfall pond
 ctx.fillRect(555,780,230,205);      // playground
 ctx.fillRect(78,850,150,78);        // picnic table footprint
 ctx.restore();
}
function seeded(n){let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
function drawBoundary(ctx){
 // Timber fence with a southern gateway; the same geometry is used by navigation collision.
 ctx.strokeStyle='#79583c';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(24,28);ctx.lineTo(776,28);ctx.moveTo(24,28);ctx.lineTo(24,1365);ctx.moveTo(776,28);ctx.lineTo(776,1365);ctx.moveTo(24,1365);ctx.lineTo(355,1365);ctx.moveTo(445,1365);ctx.lineTo(776,1365);ctx.stroke();
 for(let x=26;x<780;x+=28){ctx.fillStyle='#b88754';ctx.fillRect(x-3,20,7,16);ctx.fillStyle='#e8d2a7';ctx.fillRect(x-2,21,4,5);}
 for(let y=38;y<1360;y+=30){for(const x of [24,776]){ctx.fillStyle='#b88754';ctx.fillRect(x-4,y-3,8,8);ctx.fillStyle='#e8d2a7';ctx.fillRect(x-2,y-2,4,3);}}
 for(let x=26;x<355;x+=28){ctx.fillStyle='#b88754';ctx.fillRect(x-3,1358,7,14);}
 for(let x=445;x<780;x+=28){ctx.fillStyle='#b88754';ctx.fillRect(x-3,1358,7,14);}
}
function createGroundLayers(){
 // Layer 1 is a high-density grass material. Buildings, foliage, props and paths are
 // not baked into it; they remain individually registered world objects.
 const terrain=document.createElement('canvas');terrain.width=WORLD_W;terrain.height=WORLD_H;const t=terrain.getContext('2d');
 const grass=images.grassTexture;
 if(grass&&grass.complete&&grass.naturalWidth){t.imageSmoothingEnabled=false;t.drawImage(grass,0,0,WORLD_W,WORLD_H);}
 else{t.fillStyle='#75b763';t.fillRect(0,0,WORLD_W,WORLD_H);}
 // Soft, irregular turf variations keep large lawns from reading as one flat sheet.
 for(let i=0;i<34;i++){const x=seeded(i+310)*WORLD_W,y=seeded(i+730)*WORLD_H,rx=34+seeded(i+990)*54,ry=22+seeded(i+1200)*38;t.save();t.globalAlpha=.10+seeded(i+1600)*.08;t.fillStyle=i%3===0?'#d5e89a':i%3===1?'#4c9b58':'#e8d88c';t.beginPath();t.ellipse(x,y,rx,ry,seeded(i+1900)*Math.PI,0,Math.PI*2);t.fill();t.restore();}
 // Fine deterministic flecks add depth without a repeating diamond-block pattern.
 for(let i=0;i<16500;i++){const x=seeded(i+5)*WORLD_W,y=seeded(i+900)*WORLD_H,k=i%13;t.fillStyle=k===0?'rgba(220,235,151,.38)':k===1?'rgba(34,100,48,.25)':k===2?'rgba(243,224,157,.22)':'rgba(72,135,66,.16)';t.fillRect(Math.round(x),Math.round(y),k===0?2:1,k===0?2:1);}
 const paths=document.createElement('canvas');paths.width=WORLD_W;paths.height=WORLD_H;const p=paths.getContext('2d');drawRoadNetwork(p);
 const boundary=document.createElement('canvas');boundary.width=WORLD_W;boundary.height=WORLD_H;const b=boundary.getContext('2d');drawBoundary(b);
 return {terrain,paths,boundary};
}
function makeObjectList(){
 const list=[...sceneObjects,...props];
 // Buildable plots are true independent ground objects; the plus marker is not baked into a map image.
 lots.forEach((l,i)=>list.push({id:'lot_'+l.id,kind:'lot',x:l.rect.x,y:l.rect.y,w:l.rect.w,h:l.rect.h,depth:l.rect.y+8,lot:l}));
 world.builtBuildings.forEach(b=>list.push({id:b.id,kind:'built',data:b,x:b.x-80,y:b.y-96,w:160,h:135,depth:b.y+42,hit:{x:b.x-80,y:b.y-95,w:160,h:135}}));
 return list;
}
function drawLot(ctx,o){
 const l=o.lot,occupied=world.builtBuildings.some(b=>b.lotId===l.id);
 ctx.save();
 if(!world.expansionUnlocked){ctx.fillStyle='rgba(67,91,53,.58)';ctx.beginPath();ctx.roundRect(l.rect.x,l.rect.y,l.rect.w,l.rect.h,11);ctx.fill();ctx.strokeStyle='rgba(247,233,204,.75)';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff3d7';ctx.textAlign='center';ctx.font='bold 16px sans-serif';ctx.fillText('🔒',l.x,l.y+5);ctx.restore();return;}ctx.fillStyle='#9b8059';ctx.beginPath();ctx.roundRect(l.rect.x,l.rect.y,l.rect.w,l.rect.h,11);ctx.fill();
 ctx.fillStyle='#7aaf67';ctx.beginPath();ctx.roundRect(l.rect.x+5,l.rect.y+5,l.rect.w-10,l.rect.h-10,9);ctx.fill();
 ctx.fillStyle='#97c879';for(let i=0;i<45;i++){const x=l.rect.x+12+seeded(i+l.x)* (l.rect.w-24),y=l.rect.y+12+seeded(i+l.y)* (l.rect.h-24);ctx.fillRect(x,y,2,2);}
 ctx.strokeStyle='#ead7ad';ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.strokeRect(l.rect.x+8,l.rect.y+8,l.rect.w-16,l.rect.h-16);ctx.setLineDash([]);
 if(!occupied){ctx.fillStyle='rgba(255,248,228,.94)';ctx.beginPath();ctx.roundRect(l.x-19,l.y-15,38,35,9);ctx.fill();ctx.fillStyle='#70543b';ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.fillText('+',l.x,l.y+12);}
 ctx.restore();
}
function drawBuilt(ctx,o){
 const b=o.data,d=buildingMeta[b.type];if(!d)return;
 const asset=b.type==='architectOffice'?'architectOffice':b.type==='sportsClub'?'sportsClub':null,im=asset?images[asset]:null;
 if(im){ctx.imageSmoothingEnabled=false;ctx.drawImage(im,o.x,o.y,o.w,o.h);return;}
 // Detailed procedural facade for future buildables, still registered as an independent object.
 const x=b.x,y=b.y;ctx.save();ctx.translate(x,y);
 ctx.fillStyle='rgba(50,42,27,.18)';ctx.beginPath();ctx.ellipse(0,26,76,19,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=b.type==='flowerShop'?'#efc5be':b.type==='library'?'#d5c59e':'#c7d2e6';ctx.fillRect(-58,-76,116,84);
 ctx.fillStyle='#5c4d42';ctx.fillRect(-62,-83,124,9);ctx.fillRect(-62,4,124,8);
 ctx.fillStyle=b.type==='flowerShop'?'#a75c69':'#596f8a';ctx.beginPath();ctx.moveTo(-70,-78);ctx.lineTo(0,-123);ctx.lineTo(70,-78);ctx.closePath();ctx.fill();
 ctx.fillStyle='#f4dfad';ctx.fillRect(-43,-61,28,29);ctx.fillRect(15,-61,28,29);ctx.fillStyle='#714d38';ctx.fillRect(-9,-50,20,58);
 ctx.fillStyle='#fff2d4';ctx.fillRect(-48,-105,96,18);ctx.fillStyle='#614b38';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(d.name,0,-92,90);
 ctx.restore();
}
function buildObjectList(){V10.objectList=makeObjectList();}

function ensureResident(r,i){
 if(r.worldV10&&r.ai&&r.ai.needs)return;
 const t=now();if(!r.id)r.id='resident_'+i+'_'+Math.floor(t%100000);
 if(!Number.isFinite(r.wx)||!Number.isFinite(r.wy)){r.wx=390+(i%3)*18;r.wy=760+Math.floor(i/3)*18;}
 r.wx=clamp(Number(r.wx),25,775);r.wy=clamp(Number(r.wy),25,1375);
 const old=r.ai&&typeof r.ai==='object'?r.ai:{};const oldN=old.needs||{};
 const mode=['idle','walk','visit','queue','social'].includes(old.mode)?old.mode:'idle';
 r.ai={...old,mode,activity:old.activity||null,facilityId:old.facilityId||null,needs:{energy:clamp(Number(oldN.energy??65),15,100),joy:clamp(Number(oldN.joy??65),15,100),satiety:clamp(Number(oldN.satiety??60),15,100)},activityCounts:old.activityCounts||{},pathCells:Array.isArray(old.pathCells)?old.pathCells:[],nextThinkAt:Number(old.nextThinkAt)||t+1500+i*800,walkFrame:Number(old.walkFrame)||0,visits:Number(old.visits)||0,friendships:Number(old.friendships)||0,queueSince:Number(old.queueSince)||0,slotIndex:Number.isFinite(old.slotIndex)?old.slotIndex:null};
 if(mode==='walk'){r.ai.mode='idle';r.ai.pathCells=[];r.ai.facilityId=null;r.ai.activity=null;r.ai.nextThinkAt=t+2000+i*500;}
 if(r.ai.mode==='visit'&&r.ai.facilityId){const f=getFacility(r.ai.facilityId);if(!f){r.ai.mode='idle';r.ai.facilityId=null;r.ai.activity=null;}else if(f.interior){r.ai.inside=true;if(!r.ai.roomPhase){r.ai.roomPhase=f.id==='cafe'?'eat':'bath';r.ai.roomPhaseAt=t;}if(!Number.isFinite(r.ai.slotIndex))r.ai.slotIndex=0;r.ai.roomX=r.ai.roomX|| (f.id==='cafe'?cafeSeats[r.ai.slotIndex%cafeSeats.length].x:onsenBathPositions[r.ai.slotIndex%onsenBathPositions.length].x);r.ai.roomY=r.ai.roomY|| (f.id==='cafe'?cafeSeats[r.ai.slotIndex%cafeSeats.length].y:onsenBathPositions[r.ai.slotIndex%onsenBathPositions.length].y);}}
 if(!townSafe(r.wx,r.wy)){const p=nearestFreeCell(r.wx,r.wy,12);r.wx=p.x*CELL+10;r.wy=p.y*CELL+10;}
 r.x=r.wx/8;r.y=r.wy/10;r.worldV10=true;
}
function townSafe(x,y){return !isBlocked(x,y,8);}

// --- Facility selection, reservations, queues and resident life AI. ---
function traitValue(r,key){return Number(r.traits?.[key]||0);}
function activityWeight(r,f){
 const n=r.ai.needs;let w=f.base||1;
 if(f.trait==='food'&&n.satiety<55)w*=1+((55-n.satiety)/30)*2;
 if((f.trait==='lazy'||f.id.startsWith('bench'))&&n.energy<50)w*=1+((50-n.energy)/30)*1.7;
 if(f.trait==='active'&&n.joy<55)w*=1+((55-n.joy)/30)*1.7;
 if(f.trait)w*=1+Math.min(1.4,traitValue(r,f.trait)*.06);
 if(r.ai.lastFacility===f.id)w*=.42;
 const occ=occupancy(f.id),cap=f.capacity||2;if(occ>=cap)w*=.12;else if(occ>=cap-1)w*=.72;
 return Math.max(.05,w);
}
function chooseFacility(r){
 const list=allFacilities().filter(f=>f.entrance&&(!f.built||f.built.operational!==false));
 const pool=list.map(f=>({f,w:activityWeight(r,f)}));const sum=pool.reduce((a,x)=>a+x.w,0);let pick=Math.random()*sum;
 for(const x of pool){pick-=x.w;if(pick<=0)return x.f;}return pool[0]?.f||facilities.benchWest;
}
function findSlot(f,r){
 const used=new Set((game.residents||[]).filter(x=>x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','visit','queue'].includes(x.ai.mode)).map(x=>x.ai.slotIndex));
 for(let i=0;i<f.capacity;i++)if(!used.has(i))return i;return -1;
}
function reconcileReservations(){
 const claimed=new Map();
 for(const r of game.residents||[]){
  const a=r.ai;if(!a||!['walk','visit'].includes(a.mode)||!a.facilityId)continue;
  const f=getFacility(a.facilityId);if(!f)continue;
  const used=claimed.get(f.id)||new Set();let slot=Number.isInteger(a.slotIndex)?a.slotIndex:-1;
  if(slot<0||slot>=f.capacity||used.has(slot)){slot=-1;for(let i=0;i<f.capacity;i++)if(!used.has(i)){slot=i;break;}}
  if(slot<0){a.mode='queue';a.inside=false;a.reserved=false;a.slotIndex=null;a.pathCells=[];a.destination=null;a.queueSince=a.queueSince||now();a.bubble='⌛';continue;}
  a.slotIndex=slot;a.reserved=true;used.add(slot);claimed.set(f.id,used);
  if(a.mode==='walk'){
   const target=f.interior?(f.entrySlots?.[slot]||f.entrance):(f.slots?.[slot]||f.entrance);
   const path=findPath(r.wx,r.wy,target.x,target.y,r);
   if(path===null){a.mode='queue';a.inside=false;a.reserved=false;a.slotIndex=null;a.pathCells=[];a.destination=null;a.queueSince=a.queueSince||now();a.bubble='⌛';}
   else{a.pathCells=path;a.destination={x:path.length?path[path.length-1].x:target.x,y:path.length?path[path.length-1].y:target.y};}
  }
  if(a.mode==='visit'&&f.interior){a.inside=true;if(!a.roomPhase)a.roomPhase=f.id==='cafe'?'order':'change';}
 }
}
function planMove(r,f){
 const a=r.ai;
 const pool=f?[f]:allFacilities().filter(x=>x.entrance&&(!x.built||x.built.operational!==false));
 const ordered=[];const candidates=pool.map(x=>({f:x,w:activityWeight(r,x)}));
 while(candidates.length){const total=candidates.reduce((n,x)=>n+x.w,0);let pick=Math.random()*total,idx=0;for(;idx<candidates.length-1;idx++){pick-=candidates[idx].w;if(pick<=0)break;}ordered.push(candidates.splice(idx,1)[0].f);}
 let firstFull=null;
 for(const candidate of ordered){
  const slot=findSlot(candidate,r);if(slot<0){if(!firstFull)firstFull=candidate;continue;}
  const target=candidate.interior?(candidate.entrySlots?.[slot]||candidate.entrance):(candidate.slots&&candidate.slots.length?candidate.slots[slot]:candidate.entrance);if(!target)continue;
  const path=findPath(r.wx,r.wy,target.x,target.y,r);if(path===null)continue;
  const endpoint=nearestFreeCell(target.x,target.y,4);if(!endpoint)continue;
  const dest={x:endpoint.x*CELL+CELL/2,y:endpoint.y*CELL+CELL/2};
  const startCell=nearestFreeCell(r.wx,r.wy,14);if(!startCell)continue;
  if(isBlocked(r.wx,r.wy,8)){r.wx=startCell.x*CELL+CELL/2;r.wy=startCell.y*CELL+CELL/2;}
  a.facilityId=candidate.id;a.activity=candidate.id;a.targetFacility=candidate.id;a.reserved=true;a.slotIndex=slot;a.pathCells=path;a.destination=dest;
  a.mode=path.length?'walk':'visit';a.moving=!!path.length;r.moving=!!path.length;
  if(!path.length)startVisit(r,candidate);return;
 }
 if(firstFull){a.mode='queue';a.facilityId=firstFull.id;a.activity=firstFull.id;a.targetFacility=firstFull.id;a.queueSince=now();a.nextThinkAt=now()+4800;a.pathCells=[];a.reserved=false;a.slotIndex=null;a.bubble='⌛';a.bubbleUntil=now()+1600;return;}
 a.mode='idle';a.facilityId=null;a.activity=null;a.reserved=false;a.slotIndex=null;a.pathCells=[];a.nextThinkAt=now()+4200;
}
function startVisit(r,f){
 const a=r.ai;if(!f)f=getFacility(a.facilityId);if(!f)return;
 if(a.slotIndex==null||a.slotIndex<0)a.slotIndex=findSlot(f,r);
 if(a.slotIndex<0){a.mode='queue';a.queueSince=now();return;}
 a.mode='visit';a.activity=f.id;a.facilityId=f.id;a.reserved=true;a.startedAt=now();a.bubble=f.icon;a.bubbleUntil=now()+2200;a.pathCells=[];r.moving=false;
 if(f.interior){a.inside=true;a.roomPhase=f.id==='cafe'?'order':'change';a.roomPhaseAt=now();const p=roomAnchor(f.id==='cafe'?'cafe':'onsen',a.roomPhase,a.slotIndex||0);a.roomX=p.x;a.roomY=p.y;a.roomFrom={x:p.x,y:p.y};a.roomTo=null;}
 else {a.inside=false;a.activityUntil=now()+(f.duration||15000)*(0.8+Math.random()*.4);}
 a.visits=(a.visits||0)+1;a.activityCounts[f.id]=(a.activityCounts[f.id]||0)+1;a.lastFacility=f.id;
}
function updateQueues(){
 for(const f of allFacilities()){
  if(occupancy(f.id)>=f.capacity)continue;
  const q=(game.residents||[]).filter(r=>r.ai?.mode==='queue'&&r.ai.facilityId===f.id).sort((a,b)=>(a.ai.queueSince||0)-(b.ai.queueSince||0));
  if(q.length){const r=q[0];r.ai.mode='idle';r.ai.reserved=false;r.ai.slotIndex=null;planMove(r,f);}
 }
}
function completeVisit(r){
 const a=r.ai,id=a.facilityId,f=getFacility(id),n=a.needs;
 if(f){if(id==='cafe'){n.satiety=clamp(n.satiety+38);n.joy=clamp(n.joy+9);}else if(id==='onsen'){n.energy=clamp(n.energy+32);n.joy=clamp(n.joy+12);}else if(id.startsWith('bench')){n.energy=clamp(n.energy+22);}else if(id==='playground'||id==='carousel'||id==='ferris'){n.joy=clamp(n.joy+22);n.energy=clamp(n.energy-7);}else{n.joy=clamp(n.joy+14);}}
 a.mode='idle';a.facilityId=null;a.activity=null;a.targetFacility=null;a.pathCells=[];a.inside=false;a.reserved=false;a.slotIndex=null;a.roomPhase=null;a.activityUntil=0;a.nextThinkAt=now()+2300+Math.random()*4200;a.bubble='';a.bubbleUntil=0;r.moving=false;world.totalVisits=(world.totalVisits||0)+1;
}
const roomPhases={
 cafe:[['order',1900],['toPickup',1100],['pickup',1500],['toSeat',2200],['sit',950],['eat',10200],['leave',1800]],
 onsen:[['change',2400],['toBath',2000],['bath',11500],['toRest',2200],['rest',2600],['milk',3000],['leave',1700]]
};
const cafeOrderPositions=[{x:220,y:258},{x:280,y:258},{x:430,y:258},{x:490,y:258},{x:660,y:258},{x:720,y:258}];
const cafePickupPositions=[{x:220,y:320},{x:280,y:320},{x:430,y:320},{x:490,y:320},{x:660,y:320},{x:720,y:320}];
const cafeExitPositions=[{x:360,y:600},{x:405,y:600},{x:450,y:600},{x:495,y:600},{x:540,y:600},{x:585,y:600}];
const onsenChangePositions=[{x:650,y:535},{x:710,y:535},{x:770,y:535},{x:830,y:535}];
const onsenExitPositions=[{x:650,y:610},{x:710,y:610},{x:770,y:610},{x:830,y:610}];
function roomAnchor(type,phase,slot){
 const i=Math.max(0,Number(slot)||0);
 if(type==='cafe'){
  const seat=cafeSeats[i%cafeSeats.length];
  if(phase==='order')return cafeOrderPositions[i%cafeOrderPositions.length];
  if(phase==='pickup')return cafePickupPositions[i%cafePickupPositions.length];
  if(phase==='sit'||phase==='eat')return seat;
  if(phase==='leave')return cafeExitPositions[i%cafeExitPositions.length];
 }
 const bath=onsenBathPositions[i%onsenBathPositions.length],rest=onsenRestPositions[i%onsenRestPositions.length];
 if(phase==='change')return onsenChangePositions[i%onsenChangePositions.length];
 if(phase==='bath')return bath;
 if(phase==='rest'||phase==='milk')return rest;
 if(phase==='leave')return onsenExitPositions[i%onsenExitPositions.length];
 return onsenChangePositions[i%onsenChangePositions.length];
}
function roomPhaseAdvance(r,dt){
 const a=r.ai,id=a.facilityId,type=id==='cafe'?'cafe':'onsen',list=roomPhases[type],idx=list.findIndex(p=>p[0]===a.roomPhase);if(idx<0){a.roomPhase=list[0][0];a.roomPhaseAt=now();return;}
 const phase=a.roomPhase,duration=list[idx][1],travel=['toPickup','toSeat','toBath','toRest','leave'].includes(phase);
 if(travel){const fromPhase=phase==='toPickup'?'order':phase==='toSeat'?'pickup':phase==='toBath'?'change':phase==='toRest'?'bath':(type==='cafe'?'eat':'milk');const toPhase=phase==='toPickup'?'pickup':phase==='toSeat'?'sit':phase==='toBath'?'bath':phase==='toRest'?'rest':'leave';const from=a.roomFrom||roomAnchor(type,fromPhase,a.slotIndex||0),to=a.roomTo||roomAnchor(type,toPhase,a.slotIndex||0);const t=clamp((now()-a.roomPhaseAt)/duration,0,1);a.roomX=from.x+(to.x-from.x)*t;a.roomY=from.y+(to.y-from.y)*t;}
 if(now()-a.roomPhaseAt>=duration){
  if(idx===list.length-1){completeVisit(r);return;}
  const next=list[idx+1][0];let from;
  if(travel){from=a.roomTo||roomAnchor(type,next,a.slotIndex||0);a.roomX=from.x;a.roomY=from.y;}
  else{from=roomAnchor(type,phase,a.slotIndex||0);a.roomX=from.x;a.roomY=from.y;}
  a.roomPhase=next;a.roomPhaseAt=now();a.roomFrom=from;a.roomTo=null;
  if(next==='toPickup')a.roomTo=roomAnchor(type,'pickup',a.slotIndex||0);
  else if(next==='toSeat')a.roomTo=roomAnchor(type,'sit',a.slotIndex||0);
  else if(next==='toBath')a.roomTo=roomAnchor(type,'bath',a.slotIndex||0);
  else if(next==='toRest')a.roomTo=roomAnchor(type,'rest',a.slotIndex||0);
  else if(next==='leave')a.roomTo=roomAnchor(type,'leave',a.slotIndex||0);
 }
}
const cafeSeats=[{x:244,y:354},{x:728,y:354},{x:231,y:444},{x:728,y:444},{x:291,y:535},{x:688,y:535}];
const onsenBathPositions=[{x:280,y:225},{x:430,y:215},{x:550,y:235},{x:360,y:255}];
const onsenRestPositions=[{x:180,y:555},{x:330,y:575},{x:520,y:575},{x:720,y:545}];
function crowdOffset(r,nx,ny,dx,dy){
 const d=Math.hypot(dx,dy)||1,px=-dy/d,py=dx/d;let best=null,bestScore=-Infinity;
 for(const side of [1,-1])for(const amount of [7,11,15]){
  const x=nx+px*amount*side,y=ny+py*amount*side;if(isBlocked(x,y,7))continue;
  let nearest=999;for(const o of game.residents||[]){if(o===r||o.ai?.inside||o.ai?.mode==='queue')continue;nearest=Math.min(nearest,Math.hypot(x-o.wx,y-o.wy));}
  const score=Math.min(nearest,34)-amount*.12;if(score>bestScore){bestScore=score;best={x,y};}
 }
 return best&&bestScore>10?best:null;
}
function residentTooClose(r,x,y){
 for(const other of game.residents||[]){if(other===r||other.ai?.inside||other.ai?.mode==='queue')continue;if(Math.hypot(x-other.wx,y-other.wy)<9)return true;}
 return false;
}
function moveResident(r,dt){
 const a=r.ai;if(a.mode!=='walk')return;const target=a.pathCells[0];if(!target){startVisit(r,getFacility(a.facilityId));return;}
 const dx=target.x-r.wx,dy=target.y-r.wy,d=Math.hypot(dx,dy),step=58*dt;
 let nx=d<=step+1?target.x:r.wx+dx/d*step,ny=d<=step+1?target.y:r.wy+dy/d*step;
 if(residentTooClose(r,nx,ny)){const shifted=crowdOffset(r,nx,ny,dx,dy);if(shifted){nx=shifted.x;ny=shifted.y;}else{
   // Soft yield rather than recomputing the same path and deadlocking a crowd.
   r.moving=false;a.yieldFrame=(a.yieldFrame||0)+1;if(a.yieldFrame%8!==0)return;
   const route=findPath(r.wx,r.wy,a.destination?.x??target.x,a.destination?.y??target.y,r);if(route&&route.length)a.pathCells=route;return;
  }}
 if(isBlocked(nx,ny,8)){
  const route=findPath(r.wx,r.wy,a.destination?.x??target.x,a.destination?.y??target.y,r);
  if(route===null){a.mode='idle';a.pathCells=[];a.facilityId=null;a.activity=null;a.reserved=false;a.slotIndex=null;a.nextThinkAt=now()+3200;r.moving=false;return;}
  a.pathCells=route;if(!route.length&&Math.hypot((a.destination?.x??target.x)-r.wx,(a.destination?.y??target.y)-r.wy)<24)startVisit(r,getFacility(a.facilityId));return;
 }
 a.yieldFrame=0;r.wx=nx;r.wy=ny;if(Math.hypot(target.x-r.wx,target.y-r.wy)<=step+2)a.pathCells.shift();
 a.faceDir=Math.abs(dx)>Math.abs(dy)?(dx>=0?1:-1):(a.faceDir||1);a.walkFrame=(a.walkFrame||0)+dt*9;r.moving=true;
 if(!a.pathCells.length){r.moving=false;startVisit(r,getFacility(a.facilityId));}
}
function needsTick(r,dt){const n=r.ai.needs,gameHours=dt*5/3600;if(r.ai.mode!=='visit'){n.energy=clamp(n.energy-gameHours*1.0,18,100);n.joy=clamp(n.joy-gameHours*.55,18,100);n.satiety=clamp(n.satiety-gameHours*1.2,18,100);}}
let lastSocial=0;
function updateSocial(){
 const rs=game.residents||[],stamp=now();if(stamp-lastSocial<2600)return;lastSocial=stamp;
 for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
  const a=rs[i],b=rs[j];if(!a.ai||!b.ai||a.ai.mode!=='idle'||b.ai.mode!=='idle')continue;
  if(stamp<(a.ai.socialCooldownUntil||0)||stamp<(b.ai.socialCooldownUntil||0))continue;
  if(Math.hypot(a.wx-b.wx,a.wy-b.wy)<55&&Math.random()<.12){const until=stamp+6500;[a,b].forEach((r,k)=>{r.ai.mode='social';r.ai.activity='chat';r.ai.socialPeer=k?a.id:b.id;r.ai.activityUntil=until;r.ai.bubble='💬';r.ai.bubbleUntil=until;r.moving=false;r.ai.socialCooldownUntil=until+18000;});a.relationships=a.relationships||{};b.relationships=b.relationships||{};a.relationships[b.id]=(a.relationships[b.id]||0)+1;b.relationships[a.id]=(b.relationships[a.id]||0)+1;world.socialEvents=(world.socialEvents||0)+1;}
 }
}
function updateWorld(dt){
 const stamp=now();world.clock.totalMinutes+=dt*5/60;
 for(let i=0;i<(game.residents||[]).length;i++){
  const r=game.residents[i];ensureResident(r,i);const a=r.ai;needsTick(r,dt);
  if(a.mode==='walk')moveResident(r,dt);
  else if(a.mode==='visit'){
   if(a.inside)roomPhaseAdvance(r,dt);else if(stamp>=(a.activityUntil||0))completeVisit(r);
  }else if(a.mode==='queue'){
   a.bubble='⌛';a.bubbleUntil=stamp+900;
   if(stamp-(a.queueSince||stamp)>90000){a.mode='idle';a.facilityId=null;a.reserved=false;a.nextThinkAt=stamp+3000;}
  }else if(a.mode==='social'){
   if(stamp>=(a.activityUntil||0)){a.mode='idle';a.activity=null;a.socialPeer=null;a.bubble='';a.nextThinkAt=stamp+3000;}
  }else if(stamp>=(a.nextThinkAt||0))planMove(r);
  r.x=r.wx/8;r.y=r.wy/10;
 }
 updateQueues();updateSocial();
 const d=Math.floor(world.clock.totalMinutes/1440)+1;if(d>(world.dailyClaimDay||0)){world.dailyClaimDay=d;V10.lastMessage='☀️ 新しいゲームの日！みんなの広場に朝が来たよ。';}
 if(stamp-V10.lastSave>16000){saveV10();V10.lastSave=stamp;}
}

// --- Sprite-based scene rendering; every structure/decor element is an independent object. ---
function drawGround(ctx){
 if(!V10.terrainCanvas){const layers=createGroundLayers();V10.terrainCanvas=layers.terrain;V10.pathCanvas=layers.paths;V10.boundaryCanvas=layers.boundary;}
 ctx.drawImage(V10.terrainCanvas,0,0);ctx.drawImage(V10.pathCanvas,0,0);ctx.drawImage(V10.boundaryCanvas,0,0);
}
function drawObject(ctx,o){
 if(o.kind==='lot'){drawLot(ctx,o);return;}
 if(o.kind==='built'){drawBuilt(ctx,o);return;}
 const im=images[o.asset];if(!im||!im.complete)return;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(im,o.x,o.y,o.w,o.h);
}
// Benches are rendered as a true three-dimensional seat: backrest behind the guest,
// then the front lip and legs in front of the folded knees. This avoids hiding the sitter.
function drawBenchPart(ctx,o,part){
 const im=images[o.asset];if(!im||!im.complete||!im.naturalWidth||!im.naturalHeight)return;
 const cut=Math.round(im.naturalHeight*.80);
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(part==='back')ctx.drawImage(im,0,0,im.naturalWidth,cut,o.x,o.y,o.w,o.h*(cut/im.naturalHeight));
 else ctx.drawImage(im,0,cut,im.naturalWidth,im.naturalHeight-cut,o.x,o.y+o.h*(cut/im.naturalHeight),o.w,o.h*((im.naturalHeight-cut)/im.naturalHeight));
 ctx.restore();
}
function drawObjectBand(ctx,o,band,bands){
 if(o.kind==='lot'){if(band===0)drawObject(ctx,o);return;}
 const y0=o.y+(o.h*band/bands),y1=o.y+(o.h*(band+1)/bands);
 if(o.kind==='built'){
  ctx.save();ctx.beginPath();ctx.rect(-20,y0,840,y1-y0);ctx.clip();drawBuilt(ctx,o);ctx.restore();return;
 }
 const source=images[o.asset];
 if(!source||!source.complete||!source.naturalHeight){if(band===0)drawObject(ctx,o);return;}
 const sy0=Math.floor(source.naturalHeight*band/bands),sy1=band===bands-1?source.naturalHeight:Math.floor(source.naturalHeight*(band+1)/bands);
 ctx.imageSmoothingEnabled=false;ctx.drawImage(source,0,sy0,source.naturalWidth,sy1-sy0,o.x,y0,o.w,y1-y0);
}
function drawDayNight(ctx){
 const m=((Math.floor(world.clock.totalMinutes)%1440)+1440)%1440;let alpha=0;if(m<360||m>1200)alpha=.18;else if(m<450)alpha=.08;else if(m>1080)alpha=.07;
 if(alpha){ctx.fillStyle=`rgba(28,39,70,${alpha})`;ctx.fillRect(0,0,WORLD_W,WORLD_H);}
 if(m<360||m>1200){const t=now()/1000;for(let i=0;i<28;i++){ctx.globalAlpha=.45+.3*Math.sin(t+i);ctx.fillStyle='#fff3c2';ctx.fillRect((i*113)%790,(i*157)%1380,2,2);}ctx.globalAlpha=1;}
}
function cloneForPose(r,activity,mode='visit'){return {...r,ai:{...r.ai,mode,activity,activityCounts:r.ai.activityCounts||{}}};}
function drawSpriteResident(ctx,r){
 if(r.ai?.inside)return;
 const f=getFacility(r.ai?.facilityId),activity=r.ai?.mode==='visit'?(f?.id==='ferris'?'ferris':f?.kind==='sit'?(f.id||'benchWest'):f?.kind==='eat'?'picnic':f?.kind==='onsen'?'onsen':f?.kind==='play'?'playground':f?.kind==='look'?(f.id==='wisteria'?'wisteria':'pond'):r.ai.activity):r.ai?.mode==='social'?'chat':'idle';
 const copy=cloneForPose(r,activity,r.ai?.mode||'idle');
 if(window.drawResident){window.drawResident(ctx,copy,null);}else{ctx.fillStyle='#40342a';ctx.fillRect(r.wx-8,r.wy-24,16,24);}
 if(r.ai?.mode==='visit'&&(f?.kind==='sit'||f?.kind==='eat')){const t=now()/170+r.wx;ctx.save();ctx.fillStyle='rgba(90,60,30,.25)';ctx.beginPath();ctx.ellipse(r.wx,r.wy-3,14,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4a5a6c';ctx.fillRect(r.wx-7+Math.sin(t)*1.5,r.wy-5,5,4);ctx.fillRect(r.wx+2-Math.sin(t)*1.5,r.wy-5,5,4);if(f.kind==='eat'){ctx.font='15px sans-serif';ctx.fillText('🍜',r.wx+18,r.wy-34+Math.sin(t*1.3)*2);}ctx.restore();}
}
function drawLabel(ctx,r){ctx.save();ctx.font='bold 14px sans-serif';ctx.textAlign='center';const w=Math.max(42,ctx.measureText(r.name).width+12),x=clamp(r.wx, w/2+5,WORLD_W-w/2-5),y=clamp(r.wy-71,5,WORLD_H-30);ctx.fillStyle='rgba(255,249,234,.95)';ctx.strokeStyle='#9c7d5b';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(x-w/2,y,w,21,6);ctx.fill();ctx.stroke();ctx.fillStyle='#5d4734';ctx.fillText(r.name,x,y+14);ctx.restore();}
function drawBubble(ctx,r){const a=r.ai||{};if(!a.bubble||now()>(a.bubbleUntil||0))return;ctx.save();ctx.font='18px sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(255,250,236,.96)';ctx.strokeStyle='#a78964';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(r.wx-16,r.wy-104,32,27,9);ctx.fill();ctx.stroke();ctx.fillStyle='#5a4735';ctx.fillText(a.bubble,r.wx,r.wy-85);ctx.restore();}
function isResidentOccludedByBuilding(r,list){
 for(const o of list){
  const building=o.kind==='built'||o.id==='onsen'||o.id==='cafe';
  if(!building||!o.hit)continue;
  const depth=Number.isFinite(o.depth)?o.depth:o.y+o.h;
  if(r.wy<depth&&inRect(r.wx,r.wy,o.hit))return true;
 }
 return false;
}
function drawPlaza(){
 const c=document.getElementById('plazaCanvas');if(!c)return;const ctx=c.getContext('2d');ctx.setTransform(1.5,0,0,1.5,0,0);ctx.clearRect(0,0,WORLD_W,WORLD_H);ctx.imageSmoothingEnabled=false;
 drawGround(ctx);
 const list=makeObjectList();const rs=(game.residents||[]).filter(r=>!(r.ai?.inside)).slice();
 const queue=[];
 // Each world object owns a ground-contact depth. Residents are depth-sorted against
 // complete building/prop sprites; buildings additionally occlude a resident fully
 // while that resident is behind their opaque footprint, preventing heads/names on roofs.
 list.forEach(o=>{
  if(o.asset==='bench'){
   queue.push({depth:o.y+24,type:'benchBack',data:o});
   queue.push({depth:o.y+o.h+4,type:'benchFront',data:o});
  }else queue.push({depth:Number.isFinite(o.depth)?o.depth:o.y+o.h,type:'object',data:o});
 });
 rs.forEach(r=>queue.push({depth:r.wy,type:'resident',data:r}));
 queue.sort((a,b)=>a.depth-b.depth).forEach(it=>{
  if(it.type==='benchBack')drawBenchPart(ctx,it.data,'back');
  else if(it.type==='benchFront')drawBenchPart(ctx,it.data,'front');
  else if(it.type==='object')drawObject(ctx,it.data);
  else if(!isResidentOccludedByBuilding(it.data,list)){drawSpriteResident(ctx,it.data);drawLabel(ctx,it.data);drawBubble(ctx,it.data);}
 });
 // Outdoor facility occupancy counters.
 for(const f of Object.values(facilities)){const n=visiting(f.id);if(n&&f.hit&&!f.id.startsWith('bench')){ctx.save();ctx.fillStyle='rgba(55,39,25,.78)';ctx.fillStyle='rgba(60,44,31,.80)';ctx.beginPath();ctx.roundRect(f.hit.x+8,f.hit.y+8,54,24,9);ctx.fill();ctx.fillStyle='#fff7e8';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(n+'/'+f.capacity,f.hit.x+35,f.hit.y+24);ctx.restore();}}
 drawDayNight(ctx);
 if(V10.debug)drawDebug(ctx);
}
function drawDebug(ctx){ctx.save();for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(V10.grid[y*COLS+x]){ctx.fillStyle='rgba(210,50,50,.18)';ctx.fillRect(x*CELL,y*CELL,CELL,CELL);}ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(0,0,WORLD_W,WORLD_H);ctx.restore();}

// --- Interiors: separate high-density backgrounds with real phase-driven resident poses. ---
function openInterior(id){
 const f=getFacility(id);if(!f||!f.interior)return false;
 V10.currentBuilding=id;V10.currentInterior=f.interior;
 const screen=document.getElementById('interiorScreen');if(!screen)return false;
 document.getElementById('interiorTitle').textContent=f.name;
 document.getElementById('interiorSub').textContent='住人たちが自分のペースで過ごしているよ。';
 screen.classList.add('open');drawInterior();return true;
}
const v10EatingSheet=new Image();v10EatingSheet.src='data:image/webp;base64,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';function drawRoomSeated(ctx,r,x,y,scale=1,food=false){
 const key=r.name==='ぶっち'?'butchi':r.name==='たけっち'?'takecchi':null,im=key?worldImgs[key]:null,t=now()/180+(r.wx||0),bite=.5+.5*Math.sin(t*.72);
 // Food-court guests use four authored seated poses per character. Each frame includes
 // folded legs, bowl, arms and facial expression; the animation advances while eating.
 if(food && key && v10EatingSheet.complete && v10EatingSheet.naturalWidth){
  const row=key==='butchi'?0:1;
  const frame=r.ai?.roomPhase==='eat'?Math.floor(now()/520)%4:0;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(v10EatingSheet,frame*64,row*96,64,96,x-31*scale,y-86*scale,62*scale,93*scale);
  // A subtle steam wisp makes hot food readable without obscuring the character.
  if(frame===2){ctx.globalAlpha=.65;ctx.strokeStyle='#fff4dc';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+17*scale,y-65*scale);ctx.bezierCurveTo(x+11*scale,y-72*scale,x+23*scale,y-75*scale,x+17*scale,y-82*scale);ctx.stroke();}
  ctx.restore();return;
 }
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 // Generic seated fallback for other characters and non-food rest positions.
 if(im&&im.complete&&im.naturalWidth){
  const headH=Math.round(im.naturalHeight*.62);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,0,0,im.naturalWidth,headH,-18,-65,36,40);
 }else{
  const code=Array.from(String(r.name||'guest')).reduce((n,c)=>n+c.charCodeAt(0),0),hair=['#2c2928','#40322a','#574437','#262b30'][code%4];
  ctx.fillStyle='#eac09a';ctx.beginPath();ctx.arc(0,-47,14,0,Math.PI*2);ctx.fill();ctx.fillStyle=hair;ctx.beginPath();ctx.arc(0,-52,15,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-14,-52,28,7);ctx.fillStyle='#2b2927';ctx.fillRect(-6,-47,3,3);ctx.fillRect(4,-47,3,3);ctx.fillStyle='#b86f65';ctx.fillRect(-2,-39,5,2);
 }
 // Short sweatshirt torso and bent arms resting at table height.
 ctx.fillStyle='#d4b58c';ctx.beginPath();ctx.moveTo(-13,-28);ctx.lineTo(13,-28);ctx.lineTo(15,-7);ctx.lineTo(-15,-7);ctx.closePath();ctx.fill();
 ctx.fillStyle='#b89a74';ctx.fillRect(-13,-27,26,3);
 ctx.strokeStyle='#d4b58c';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-11,-23);ctx.lineTo(-17,-12);ctx.lineTo(-12,-5);ctx.moveTo(11,-23);ctx.lineTo(17,-12);ctx.lineTo(12,-5);ctx.stroke();
 ctx.fillStyle='#edc49b';ctx.beginPath();ctx.arc(-12,-5,4,0,Math.PI*2);ctx.arc(12,-5,4,0,Math.PI*2);ctx.fill();
 // Folded knees and shoes remain below the seated torso, not in a walking stride.
 ctx.fillStyle='#40536d';ctx.fillRect(-11,-5,9,10);ctx.fillRect(2,-5,9,10);ctx.fillStyle='#f1e7d4';ctx.fillRect(-14,4,12,4);ctx.fillRect(2,4,12,4);
 if(food){
  // A small isometric tabletop overlays the character's lap, matching the room perspective.
  ctx.fillStyle='rgba(72,48,31,.25)';ctx.beginPath();ctx.ellipse(0,-8,29,7,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#8d5c37';ctx.beginPath();ctx.moveTo(-29,-16);ctx.lineTo(0,-25);ctx.lineTo(29,-16);ctx.lineTo(0,-7);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c18b51';ctx.beginPath();ctx.moveTo(-27,-17);ctx.lineTo(0,-25);ctx.lineTo(27,-17);ctx.lineTo(0,-9);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#e4bb7c';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-22,-17);ctx.lineTo(0,-23);ctx.lineTo(22,-17);ctx.stroke();
  ctx.fillStyle='#f8ecd7';ctx.beginPath();ctx.ellipse(-2,-17,8,3.4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#db904b';ctx.beginPath();ctx.ellipse(-2,-17,5.3,2.1,0,0,Math.PI*2);ctx.fill();
  const lift=bite*10;ctx.strokeStyle='#e4e6e7';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(15,-17);ctx.lineTo(13+lift*.25,-30-lift);ctx.stroke();ctx.beginPath();ctx.moveTo(11+lift*.25,-30-lift);ctx.lineTo(15+lift*.25,-30-lift);ctx.stroke();
  ctx.fillStyle='#edc095';ctx.beginPath();ctx.arc(13+lift*.25,-30-lift,3.1,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff4d2';ctx.font='11px sans-serif';ctx.textAlign='center';if(bite>.72)ctx.fillText('♪',22,-58);
 }else{
  // Relaxed hands rest on the thighs; milk is drawn as a small prop during the milk phase.
  if(r.ai?.roomPhase==='milk'){ctx.font='15px sans-serif';ctx.fillText('🥛',18,-22);}
 }
 ctx.restore();
}

function drawBathing(ctx,r,x,y){
 const key=r.name==='ぶっち'?'butchi':r.name==='たけっち'?'takecchi':null,im=key?worldImgs[key]:null,t=now()/430+(r.wx||0);
 ctx.save();
 // Submerged torso and soft concentric ripples.
 ctx.fillStyle='rgba(24,125,145,.62)';ctx.beginPath();ctx.ellipse(x,y+16,25,13,0,0,Math.PI*2);ctx.fill();
 if(im&&im.complete&&im.naturalWidth){
  const cropH=Math.round(im.naturalHeight*.60);ctx.save();ctx.beginPath();ctx.ellipse(x,y-7,22,22,0,0,Math.PI*2);ctx.clip();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,0,0,im.naturalWidth,cropH,x-19,y-38,38,44);ctx.restore();
 }else{
  const code=Array.from(String(r.name||'guest')).reduce((n,c)=>n+c.charCodeAt(0),0),hair=['#2e2927','#40322c','#5a4335','#262d34'][code%4];
  ctx.fillStyle='#efc39b';ctx.beginPath();ctx.ellipse(x,y-8,15,15,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=hair;ctx.beginPath();ctx.arc(x,y-14,16,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(x-15,y-14,30,7);ctx.fillStyle='#302b28';ctx.fillRect(x-7,y-9,3,3);ctx.fillRect(x+4,y-9,3,3);ctx.fillStyle='#c67a6d';ctx.fillRect(x-2,y-1,4,2);
 }
 ctx.strokeStyle='rgba(235,255,250,.72)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y+16+Math.sin(t)*1.4,28,14,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.38)';ctx.beginPath();ctx.ellipse(x-4,y+13,16,6,0,0,Math.PI*2);ctx.stroke();
 if(Math.floor(t*2)%3===0){ctx.globalAlpha=.65;ctx.strokeStyle='#fff4dc';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+18,y-23);ctx.bezierCurveTo(x+10,y-30,x+27,y-36,x+18,y-44);ctx.stroke();}
 ctx.restore();
}

function getRoomPosition(r,type){
 const a=r.ai,phase=a.roomPhase||'';
 if(type==='cafe'){
  if(phase==='order')return {...roomAnchor('cafe','order',a.slotIndex||0),pose:'stand'};
  if(phase==='toPickup'||phase==='toSeat'||phase==='leave')return {x:a.roomX??480,y:a.roomY??610,pose:'walk'};
  if(phase==='pickup')return {...roomAnchor('cafe','pickup',a.slotIndex||0),pose:'stand'};
  if(phase==='sit')return {...cafeSeats[(a.slotIndex||0)%cafeSeats.length],pose:'sit'};
  if(phase==='eat')return {...cafeSeats[(a.slotIndex||0)%cafeSeats.length],pose:'eat'};
  return {x:480,y:315,pose:'stand'};
 }
 if(phase==='change')return {...roomAnchor('onsen','change',a.slotIndex||0),pose:'stand'};
 if(phase==='toBath'||phase==='toRest'||phase==='leave')return {x:a.roomX??755,y:a.roomY??525,pose:'walk'};
 if(phase==='bath')return {...onsenBathPositions[(a.slotIndex||0)%onsenBathPositions.length],pose:'bath'};
 if(phase==='rest'||phase==='milk')return {...onsenRestPositions[(a.slotIndex||0)%onsenRestPositions.length],pose:'sit'};
 return {x:755,y:525,pose:'stand'};
}
function drawInterior(){
 const c=document.getElementById('interiorCanvas');if(!c||!V10.currentInterior)return;
 const type=V10.currentInterior,w=type==='cafe'?960:900,h=type==='cafe'?640:642;
 if(c.width!==w||c.height!==h){c.width=w;c.height=h;}c.style.width='100%';c.style.height='auto';c.style.maxHeight='none';
 const ctx=c.getContext('2d');ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
 const bg=images[type==='cafe'?'foodInterior':'onsenInterior'];if(bg)ctx.drawImage(bg,0,0,w,h);else{ctx.fillStyle='#a27c56';ctx.fillRect(0,0,w,h);}
 const t=now()/1000;
 if(type==='onsen'){
  for(let i=0;i<7;i++){const x=220+i*70+Math.sin(t*.7+i)*8,y=130+(i%3)*18-Math.sin(t*1.2+i)*8;ctx.globalAlpha=.2+.13*Math.sin(t*1.4+i);ctx.strokeStyle='#fff9e8';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,y+18);ctx.bezierCurveTo(x-18,y-2,x+18,y-20,x,y-42);ctx.stroke();}
  ctx.globalAlpha=1;for(let i=0;i<18;i++){const x=180+(i*83)%560,y=170+(i*31)%120;ctx.globalAlpha=.2+.3*(.5+.5*Math.sin(t*2+i));ctx.fillStyle='#edffff';ctx.beginPath();ctx.ellipse(x,y,4,2,0,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 }else{
  for(let i=0;i<8;i++){ctx.globalAlpha=.12+.12*Math.sin(t*1.4+i);ctx.fillStyle='#fff0a7';ctx.beginPath();ctx.arc(130+i*99,60,16,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 }
 const active=(game.residents||[]).filter(r=>r.ai?.mode==='visit'&&r.ai.facilityId===V10.currentBuilding&&r.ai.inside);
 active.forEach((r,i)=>{
  const p=getRoomPosition(r,type),x=p.x,y=p.y;
  if(type==='onsen'&&p.pose==='bath')drawBathing(ctx,r,x,y);
  else if(p.pose==='eat')drawRoomSeated(ctx,r,x,y,.9,true);
  else if(p.pose==='sit')drawRoomSeated(ctx,r,x,y,.9,false);
  else if(window.drawResident){const copy={...r,wx:x,wy:y,ai:{...r.ai,mode:p.pose==='walk'?'walk':'idle',walkFrame:(r.ai.walkFrame||0)+t*8}};window.drawResident(ctx,copy,null);}
  ctx.save();ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=3;ctx.strokeStyle='rgba(75,54,36,.82)';ctx.strokeText(r.name,x,y+39);ctx.fillStyle='#fff7e9';ctx.fillText(r.name,x,y+39);
  if(p.pose==='bath'||p.pose==='sit'||p.pose==='eat'){ctx.font='15px sans-serif';ctx.fillText(type==='onsen'?(r.ai.roomPhase==='milk'?'🥛':'♨️'):'🍽️',x+24,y-45);}
  ctx.restore();
 });
 // Header badge and occupancy are drawn over the independent room background.
 const f=getFacility(V10.currentBuilding),cap=f?.capacity||0,waiting=queueLength(V10.currentBuilding);ctx.save();ctx.fillStyle='rgba(55,39,27,.78)';ctx.beginPath();ctx.roundRect(18,16,290,42,13);ctx.fill();ctx.fillStyle='#fff7e9';ctx.font='bold 18px sans-serif';ctx.textAlign='left';ctx.fillText((f?.name||'施設')+'　'+active.length+'/'+cap+'人'+(waiting?' ・待ち'+waiting:'') ,32,43);ctx.restore();
 const panel=document.getElementById('interiorLivePanel');if(panel){const safe=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));const rows=active.map(r=>{const phase=r.ai.roomPhase||'';const status=type==='cafe'?(phase==='eat'?'食事中':phase==='sit'?'着席中':phase==='order'?'注文中':phase==='toPickup'?'受取へ移動中':phase==='pickup'?'料理受取中':phase==='toSeat'?'席へ移動中':'移動中'):(phase==='bath'?'入浴中':phase==='milk'?'牛乳で休憩中':phase==='rest'?'休憩中':'準備中');const detail=type==='cafe'?(phase==='eat'?'椅子に座って食事を楽しんでいるよ':'食事の準備をしているよ'):(phase==='bath'?'湯船につかってのんびりしているよ':phase==='milk'?'湯上がりの牛乳を楽しんでいるよ':'温泉でゆっくり過ごしているよ');return `<div class="v92-room-resident"><div class="v92-room-face">${type==='cafe'?'🍽️':'♨️'}</div><div><div class="v92-room-name">${safe(r.name)}</div><small class="v92-room-action">${detail}</small></div><span class="v92-room-state">${status}</span></div>`;}).join('');const percent=cap?active.length/cap*100:0;panel.innerHTML=`<div class="v92-live-panel"><div class="v92-live-head"><b>いまここにいる住人</b><span>${active.length} / ${cap}人${waiting?` ・待ち${waiting}人`:''}</span></div><div style="height:6px;background:#f0e6d5;border-radius:99px;overflow:hidden;margin:2px 0 7px"><i style="display:block;width:${percent}%;height:100%;background:#8eaa73;border-radius:99px"></i></div>${rows||'<div class="v92-room-empty">今はまだ誰もいないよ。住人たちは広場で自由に過ごしていて、気分に合わせてここへ遊びに来るよ。</div>'}<div class="v92-room-amenities"><b>施設の見どころ</b><div class="v92-room-tags">${(type==='cafe'?['🍜 麺・ごはん','🍰 スイーツ','🥤 ドリンク']:['♨️ 岩風呂','🧺 脱衣所','🥛 湯上がり牛乳']).map(x=>`<span>${x}</span>`).join('')}</div><div class="v92-room-note">住人は同じゲーム時間の中で、注文・着席・食事、入浴・休憩などの行動を進めているよ。</div></div></div>`;}
}
function openBuilding(id){
 const f=getFacility(id);if(!f)return false;if(!['cafe','onsen'].includes(id)){V10.lastMessage=(f.name||'施設')+'の様子を眺めているよ。';return true;}return openInterior(id);
}
function closeInterior(){V10.currentInterior=null;V10.currentBuilding=null;document.getElementById('interiorScreen')?.classList.remove('open');saveV10();drawPlaza();}
window.v10OpenBuilding=openBuilding;window.v10CloseInterior=closeInterior;window.drawInterior=drawInterior;window.openBuilding=openBuilding;window.closeInterior=closeInterior;

function tapWorld(x,y){
 const rs=(game.residents||[]).filter(r=>!r.ai?.inside);let hit=null,best=32;
 for(const r of rs){const d=Math.hypot(x-r.wx,y-r.wy);if(d<best){best=d;hit=r;}}
 if(hit){window.openResident?.(hit.id);return;}
 if(!world.expansionUnlocked&&y>1030){window.v9OpenLot?.('lotWest');return;}
 if(world.expansionUnlocked){const lot=lots.find(l=>inRect(x,y,l.rect));if(lot){window.v9OpenLot?.(lot.id);return;}}
 const f=allFacilities().find(f=>f.hit&&inRect(x,y,f.hit));if(f){openBuilding(f.id);return;}
 const b=world.builtBuildings.find(b=>x>=b.x-80&&x<=b.x+80&&y>=b.y-100&&y<=b.y+40);if(b)openBuilding(b.id);
}
window.v10TapWorld=tapWorld;
window.v10BuildGrid=buildGrid;
window.v10FindPath=(sx,sy,tx,ty)=>findPath(sx,sy,tx,ty);
window.V10Debug={
 objects:()=>V10.objectList.map(o=>({id:o.id,x:o.x,y:o.y,w:o.w,h:o.h,depth:o.depth})),
 residents:()=> (game.residents||[]).map(r=>({id:r.id,name:r.name,x:r.wx,y:r.wy,mode:r.ai?.mode,activity:r.ai?.activity,phase:r.ai?.roomPhase})),
 blocked:(x,y)=>isBlocked(x,y),
 route:(sx,sy,tx,ty)=>findPath(sx,sy,tx,ty),
 force:(residentId,facilityId)=>{const r=(game.residents||[]).find(x=>x.id===residentId||x.name===residentId),f=getFacility(facilityId);if(!r||!f)return false;r.ai.mode='idle';planMove(r,f);return true;},
 setDebug:v=>{V10.debug=!!v;drawPlaza();},
 facility:(id)=>getFacility(id),layers:()=>({terrain:!!V10.terrainCanvas,paths:!!V10.pathCanvas,boundary:!!V10.boundaryCanvas,objects:V10.objectList.length}),assets:()=>({loaded:V10.assetCount||0,failed:V10.failedAssets||[]})
};

function saveV10(){
 world.version=10;world.engineVersion=10;world.clock=world.clock||{};world.clock.lastRealAt=now();game.world=world;
 try{localStorage.setItem('uchino_minna_tchi_v01',JSON.stringify(game));}catch(e){console.warn('save failed',e);}
}
window.save=saveV10;
const oldOpenLot=window.v9OpenLot;
if(oldOpenLot)window.v9OpenLot=function(id){V10.selectedLot=id;return oldOpenLot(id);};
window.v9Build=function(type){
 const d=buildingMeta[type],lot=lots.find(x=>x.id===V10.selectedLot);if(!d||!lot)return;
 if(!d.requires(game.residents||[])){V10.lastMessage=d.requireText+'と建設できるよ。';return;}
 if(world.builtBuildings.some(b=>b.lotId===lot.id))return;
 world.builtBuildings.push({id:'b_'+type+'_'+lot.id,type,lotId:lot.id,x:lot.x,y:lot.y,builtAt:now(),operational:true});
 document.getElementById('buildModal')?.classList.remove('open');
 buildGrid();buildObjectList();saveV10();drawPlaza();
};
window.updateWorldResidents=(dt)=>updateWorld(dt);
window.drawPlazaWorld=drawPlaza;
window.renderPlaza=function(){(game.residents||[]).forEach(ensureResident);const rs=game.residents||[],n=document.getElementById('residentCount');if(n)n.textContent='住人 '+rs.length+'人';const empty=document.getElementById('emptyPlaza');if(empty)empty.style.display=rs.length?'none':'block';const mood=document.getElementById('plazaMood');if(mood)mood.textContent=rs.length>=5?'にぎやか！':rs.length?'のんびり':'静かな広場';const msg=document.getElementById('plazaMessage');if(msg)msg.textContent=rs.length?rs.slice(0,4).map(r=>r.name+'：'+(r.ai?.mode==='walk'?'移動中':r.ai?.mode==='visit'?(getFacility(r.ai.facilityId)?.name||'施設')+'を利用中':r.ai?.mode==='queue'?'順番待ち':'のんびり')).join('\n'):'まだ住人はいないよ。最初の仲間を送り出そう！';drawPlaza();};
const previousShow=window.showView;
window.showView=function(view){if(previousShow)previousShow(view);if(view==='plaza'){drawPlaza();}else if(view==='care'||view==='book'){saveV10();}};
const previousSend=window.sendToPlaza;
if(previousSend)window.sendToPlaza=function(){previousSend();(game.residents||[]).forEach(ensureResident);saveV10();drawPlaza();};

// Replace the legacy waypoint loop with the V10 collision-aware simulation loop.
function tick(ts){
 if(ts-V10.lastRender>32){const dt=V10.lastTick?Math.min(.08,Math.max(.001,(ts-V10.lastTick)/1000)):.033;V10.lastTick=ts;updateWorld(dt);if(!V10.currentInterior)drawPlaza();else drawInterior();V10.lastRender=ts;}
 V10.raf=requestAnimationFrame(tick);
}
function start(){if(V10.raf)cancelAnimationFrame(V10.raf);V10.lastTick=0;V10.raf=requestAnimationFrame(tick);}
window.startPlazaCanvas=start;window.stopPlazaCanvas=()=>{if(V10.raf)cancelAnimationFrame(V10.raf);V10.raf=0;};

// Responsive interior proportions and pixel-perfect sprite rendering.
const style=document.createElement('style');style.textContent=`
#plazaCanvas{image-rendering:pixelated!important;}
#interiorScreen .v9-room-screen canvas,#interiorCanvas{max-height:none!important;height:auto!important;width:100%!important;object-fit:contain;image-rendering:pixelated;background:#493321;}
#interiorScreen .v9-room-screen{overflow-y:auto!important;}
#interiorLivePanel{flex:0 0 auto;min-height:145px;}
`;document.head.appendChild(style);

// Make save migration idempotent and preserve old resident/family book data.
(game.residents||[]).forEach(ensureResident);
if(!world.expansionUnlocked)world.expansionUnlocked=(game.residents||[]).length>=3?false:false;
V10.objectList=makeObjectList();buildGrid();builtStructureSignature=(world.builtBuildings||[]).map(b=>[b.id,b.type,b.x,b.y,b.operational!==false].join(':')).sort().join('|');
(game.residents||[]).forEach(r=>{if(isBlocked(r.wx,r.wy,9)){const p=nearestFreeCell(r.wx,r.wy,14);r.wx=p.x*CELL+10;r.wy=p.y*CELL+10;r.x=r.wx/8;r.y=r.wy/10;}});
reconcileReservations();

Promise.all(imagePromises).then(()=>{
 V10.ready=true;V10.assetCount=Object.values(images).filter(im=>im&&im.complete&&im.naturalWidth>0).length;V10.failedAssets=Object.keys(images).filter(k=>!images[k]||!images[k].naturalWidth);{const layers=createGroundLayers();V10.terrainCanvas=layers.terrain;V10.pathCanvas=layers.paths;V10.boundaryCanvas=layers.boundary;}buildGrid();reconcileReservations();window.renderPlaza?.();drawPlaza();start();saveV10();
});

// The existing pointer listener delegates here through the patched V9 tap handler.
// Keep the API available for future editor/drag tooling as well.
window.V10=V10;
window.V10Debug={
 getFacilities:()=>allFacilities().map(f=>({id:f.id,name:f.name,capacity:f.capacity,entrance:f.entrance,slots:f.slots,interior:f.interior||null})),
 addResident:(name,x=400,y=780)=>{const i=(game.residents||[]).length,r={id:'debug_'+i+'_'+Math.floor(now()%100000),name,joined:now(),wx:x,wy:y,x:x/8,y:y/10,traits:{},relationships:{},ai:{mode:'idle',nextThinkAt:now()+999999,needs:{energy:75,joy:75,satiety:65},activityCounts:{},visits:0}};ensureResident(r,i);game.residents.push(r);saveV10();drawPlaza();return {id:r.id,name:r.name,x:r.wx,y:r.wy};},
 isBlocked:(x,y,pad=8)=>isBlocked(x,y,pad),
 findPath:(sx,sy,tx,ty)=>findPath(sx,sy,tx,ty,null),
 routeFrom:(sx,sy,id)=>{const f=getFacility(id);if(!f)return null;const t=f.interior?f.entrance:(f.slots?.[0]||f.entrance);return findPath(sx,sy,t.x,t.y,null);},
 getResidents:()=> (game.residents||[]).map(r=>({id:r.id,name:r.name,x:r.wx,y:r.wy,mode:r.ai?.mode,facilityId:r.ai?.facilityId,inside:!!r.ai?.inside,phase:r.ai?.roomPhase,slot:r.ai?.slotIndex})),
 getReservations:(id)=> (game.residents||[]).filter(r=>!id||r.ai?.facilityId===id).map(r=>({name:r.name,facilityId:r.ai?.facilityId,mode:r.ai?.mode,slot:r.ai?.slotIndex,inside:!!r.ai?.inside,roomPhase:r.ai?.roomPhase})),
 render:()=>{drawPlaza();if(V10.currentInterior)drawInterior();},
 routeTo:(id)=>{const r=(game.residents||[])[0],f=getFacility(id);if(!r||!f)return null;const target=f.interior?f.entrance:(f.slots?.[0]||f.entrance);return findPath(r.wx,r.wy,target.x,target.y,r);},
 planVisit:(index,id)=>{const r=(game.residents||[])[index],f=getFacility(id);if(!r||!f)return false;planMove(r,f);return {mode:r.ai.mode,inside:!!r.ai.inside,facilityId:r.ai.facilityId,slot:r.ai.slotIndex,destination:r.ai.destination,pathLength:r.ai.pathCells?.length};},
 tick:(dt=.1)=>{updateWorld(dt);drawPlaza();if(V10.currentInterior)drawInterior();},simulateStep:(dt=.1)=>updateWorld(dt),
 roomPosition:(index,type)=>{const r=(game.residents||[])[index];return r?getRoomPosition(r,type):null;},
 advanceRoom:(index,backMs=20000)=>{const r=(game.residents||[])[index];if(!r)return null;r.ai.roomPhaseAt=now()-backMs;roomPhaseAdvance(r,0);drawInterior();return {phase:r.ai.roomPhase,x:r.ai.roomX,y:r.ai.roomY,pose:getRoomPosition(r,r.ai.facilityId==='cafe'?'cafe':'onsen')?.pose};},
 forceRoomPose:(index,facility,phase)=>{const r=(game.residents||[])[index],f=getFacility(facility);if(!r||!f)return false;r.ai.mode='visit';r.ai.facilityId=facility;r.ai.activity=facility;r.ai.inside=true;r.ai.slotIndex=Math.max(0,index%f.capacity);r.ai.roomPhase=phase;r.ai.roomPhaseAt=now();const p=roomAnchor(facility,phase,r.ai.slotIndex);r.ai.roomX=p.x;r.ai.roomY=p.y;V10.currentBuilding=facility;V10.currentInterior=f.interior;document.getElementById('interiorScreen')?.classList.add('open');drawInterior();return true;},
 save:()=>saveV10()
};
})();
