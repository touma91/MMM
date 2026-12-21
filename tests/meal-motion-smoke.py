"""Real 390x844 preview: authored reach, bite, return and stable plates.
Use an isolated browser save; local server port 8775."""
from playwright.sync_api import sync_playwright
import os,base64
d=os.environ.get('MEAL_MOTION_SCREENSHOT_DIR','/tmp/ganisasu-meal-motion');os.makedirs(d,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto('http://localhost:8775/?boxworld=preview',wait_until='networkidle')
 pg.wait_for_function('V10?.ready&&GANISASU_CHARACTER_POSES.mealReady("ぶっち")&&GANISASU_CHARACTER_POSES.mealReady("たけっち")')
 assert pg.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)')
 # All four full-body frames, including reaching high and putting the spoon
 # to the mouth, share the same physical hip. Both directions are mirrorable.
 q=pg.evaluate("""()=>{
 const a=GANISASU_CHARACTER_POSES,summary={};
 for(const name of ['ぶっち','たけっち']){
  const images=Array.from({length:8},(_,i)=>a.createFrame(name,'eat',i,1,1).toDataURL());
  if(new Set(images).size!==4||images[0]!==images[7]||images[1]!==images[6]||images[2]!==images[5]||images[3]!==images[4])return {error:name};
  const c=document.createElement('canvas');c.width=100;c.height=100;const g=c.getContext('2d'),r={name,id:name,ai:{startedAt:1000}};
  const phases=[];
  for(let i=0;i<8;i++){
   const offset=Array.from({length:2160},(_,i)=>i).find(k=>a.mealPhase(r,k+1000)===i),stamp=1000+offset;
   g.clearRect(0,0,100,100);a.draw(g,r,'eat',50,68,{hipX:50,hipY:58,scale:1,stamp,facing:1});
   const im=g.getImageData(0,0,100,100).data;let xs=[],ys=[];
   for(let y=65;y<100;y++)for(let x=0;x<100;x++)if(im[(y*100+x)*4+3]>100){xs.push(x);ys.push(y);}
   phases.push({i,x:xs.reduce((x,y)=>x+y,0)/xs.length,y:Math.max(...ys),image:c.toDataURL()});
  }
  const outdoor=Array.from({length:8},(_,i)=>a.createFrame(name,'picnic',i,1,1).toDataURL());
  if(new Set(outdoor).size!==3||outdoor[1]!==outdoor[2]||outdoor[3]===outdoor[2])return {error:name+' picnic'};
  summary[name]={distinct:new Set(phases.map(p=>p.image)).size,feet:phases.map(({x,y})=>({x,y}))};
 }
 return summary;
 }""")
 assert 'error' not in q,q
 for n,v in q.items():
  assert v['distinct']==4,v
  assert max(x['x'] for x in v['feet'])-min(x['x'] for x in v['feet'])<3.5,v
  assert max(x['y'] for x in v['feet'])-min(x['y'] for x in v['feet'])<=1,v
 print('Anchored four distinct frames, eight-step cycle',q,flush=True)
 pg.evaluate("""()=>{V10Debug.addResident('ぶっち',290,1036);V10Debug.addResident('たけっち',313,1036);v10OpenBuilding('cafe')}""")
 for i in range(4):
  r=pg.evaluate("""i=>{
   const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],f=e.state.facilities.get('cafe'),a=GANISASU_CHARACTER_POSES,stamp=Date.now();
   for(let n=0;n<rs.length;n++){const r=rs[n];e.simulation.resetToIdle(r,60000);r.ai.slotIndex=0;r.wx=f.entrySlots[0].x;r.wy=f.entrySlots[0].y;
    Object.assign(r.ai,{facilityId:'cafe',mode:'visit',inside:true,reserved:true,activityUntil:stamp+10000,roomPhase:'eat',roomProgress:.7,sharedSeat:{slot:0,side:n===0?-1:1},roomPlan:null,startedAt:stamp-26000});
    // Make this screenshot show a specific phase, while retaining the
    // actual chair anchor, depth composition, and selected serving spots.
    for(let t=0;t<2160;t++)if(a.mealPhase(r,stamp+t)===i){r.ai.startedAt-=t;break}
   }
   const original=Date.now;Date.now=()=>stamp;try{V10Debug.render();}finally{Date.now=original}
   const room=GANISASU_CAFE_ROOM,actors=rs.map(r=>({r,p:room.position(r.ai)})),plates=room.placeMeals(actors,a.dishVisibility);
   return {dishes:plates.map(({x,y,coverage})=>({x,y,coverage})),phases:rs.map(r=>a.mealPhase(r,stamp)),png:document.querySelector('#interiorCanvas').toDataURL('image/png').split(',')[1]};
  }""",i)
  assert r['phases']==[i,i],r['phases']
  assert min(x['coverage'] for x in r['dishes'])>=.85,r['dishes']
  if i==0:baseline=r['dishes']
  assert r['dishes']==baseline,r['dishes']
  open(f'{d}/cafe-{i}.png','wb').write(base64.b64decode(r['png']))
 # Picnic, same anchored motion and unchanged stable plates.
 for i in range(4):
  r=pg.evaluate("""i=>{
    const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],f=e.state.facilities.get('picnic'),a=GANISASU_CHARACTER_POSES,stamp=Date.now(),t=stamp+6000;
    for(let n=0;n<rs.length;n++){const r=rs[n];e.simulation.resetToIdle(r,60000);r.wx=f.slots[n].x;r.wy=f.slots[n].y;r.ai.slotIndex=n;e.simulation.startVisit(r,f,stamp);r.ai.activityUntil=stamp+16000;
     for(let k=0;k<2160;k++)if(a.mealPhase(r,t+k)===i){r.ai.startedAt-=k;break}
    }
    const c=document.createElement('canvas');c.width=500;c.height=440;e.state.clock.minutes=720;e.renderToCanvas(c,{camera:{x:30,y:770,scale:2.1},stamp:t});
    const out=GANISASU_OUTDOOR_ACTIVITY,actors=rs.map(r=>out.projection(e.state,r,t)),dishes=out.picnicMeals(e.state,actors,a.dishVisibility);
    return {dishes:dishes.map(({x,y,coverage})=>({x,y,coverage})),phases:rs.map(r=>a.mealPhase(r,t)),png:c.toDataURL('image/png').split(',')[1]};
  }""",i)
  assert r['phases']==[i,i],r['phases']
  assert len(r['dishes'])==2 and min(x['coverage'] for x in r['dishes'])>=.85,r['dishes']
  if i==0:baseline=r['dishes']
  assert r['dishes']==baseline,r['dishes']
  open(f'{d}/picnic-{i}.png','wb').write(base64.b64decode(r['png']))
 assert not errors,errors
 print('PASS: real cafe and picnic reach, bite, return; stable hip and dishes; no exceptions',flush=True)
 b.close()
