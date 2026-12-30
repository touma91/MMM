/* GANISASU TOWN — static world layout and facility definitions */
(()=>{
'use strict';
const WORLD_W=800, WORLD_H=1400, CELL=20;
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
 {id:'lotEast',x:630,y:1155,rect:{x:530,y:1065,w:200,h:158},node:'lotEastPath'},
 {id:'lotSouthWest',x:180,y:1490,rect:{x:80,y:1400,w:200,h:160},node:'lotSouthWestPath',district:true},
 {id:'lotSouthEast',x:620,y:1850,rect:{x:520,y:1760,w:200,h:160},node:'lotSouthEastPath',district:true}
];
// Construction begins with the architect's office. Existing parcels remain
// authoritative: applying this rule to future builds never removes old assets.
const buildingMeta={
 architectOffice:{name:'ぶっちの建築士事務所',owner:'ぶっち',icon:'📐',requireText:'ぶっちを発見する',description:'図面や住宅模型を囲んで、家づくりの相談を受ける設計事務所。',interior:'office',capacity:3,trait:'smart'},
 sportsClub:{name:'けつっちスポーツクラブ',owner:'けつっち',icon:'🏀',requireText:'けつっちを発見する',description:'トレーニングの相談や運動の指導をするスポーツ施設。',interior:'sports',capacity:4,trait:'active'},
 library:{name:'おふうっちの小さな学校',owner:'おふうっち',icon:'📚',requireText:'おふうっちを発見する',description:'机を並べた小さな教室。仲間がおふうっちに教えてもらうよ。',interior:'library',capacity:4,trait:'smart'},
 flowerShop:{name:'つむごんのお洋服屋さん',owner:'つむごん',icon:'👗',requireText:'つむごんを発見する',description:'お洋服や帽子を選んだり、コーディネートを相談したりできるお洋服屋さん。',interior:'shop',capacity:3,trait:'social'},
 gameCorner:{name:'だいっちのピザ屋さん',owner:'だいっち',icon:'🍕',requireText:'だいっちを発見する',description:'焼きたてのピザが楽しめる小さなお店。',interior:'game',capacity:4,trait:'food'}
};
function hasArchitectOffice(world={}){
 return Array.isArray(world.builtBuildings)&&world.builtBuildings.some(b=>b?.type==='architectOffice'&&lots.some(l=>l.id===b.lotId));
}
// A completed office permanently unlocks construction. Demolition does not
// rewind prior progress or delete other buildings.
function hasArchitectUnlock(world={}){
 return !!world.architectUnlocked||hasArchitectOffice(world);
}
function buildingAccess(type,residents=[],world={},discovered=[]){
 const d=Object.hasOwn(buildingMeta,type)?buildingMeta[type]:null;
 if(!d)return {allowed:false,reason:'建物を選んでね'};
 if(!world.expansionUnlocked)return {allowed:false,reason:'新しいエリアを開放する'};
 if((world.builtBuildings||[]).some(b=>b?.type===type))return {allowed:false,reason:'建設済み',built:true};
 if(type!=='architectOffice'&&!hasArchitectUnlock(world))return {allowed:false,reason:'まず建築士事務所を建てる'};
 const ownerPresent=Array.isArray(residents)&&residents.some(x=>x?.name===d.owner);
 const ownerUnlocked=ownerPresent||(Array.isArray(discovered)&&discovered.includes(d.owner));
 if(!ownerUnlocked)return {allowed:false,reason:d.requireText,ownerPresent,ownerUnlocked};
 return {allowed:true,reason:ownerPresent?'建設できるよ':d.owner+'を広場に送り出すと仕事を始めるよ',ownerPresent,ownerUnlocked};
}
function canBuildOnLot(type,lotId,residents=[],world={},discovered=[]){
 return lots.some(l=>l.id===lotId)&&!(world.builtBuildings||[]).some(b=>b?.lotId===lotId)&&buildingAccess(type,residents,world,discovered).allowed;
}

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

window.GANISASU_WORLD_DATA={WORLD_W,WORLD_H,CELL,sceneObjects,props,lots,buildingMeta,facilities,hasArchitectOffice,hasArchitectUnlock,buildingAccess,canBuildOnLot};
})();
