"""Inspect real 390×844 preview renders at all six food-court tables.
Use isolated browser only; never point this test at a real user save."""
from playwright.sync_api import sync_playwright
import os,base64
d=os.environ.get('MEAL_SCREENSHOT_DIR','/tmp/ganisasu-meals');os.makedirs(d,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(os.environ.get('TEST_URL','http://localhost:8775/?boxworld=preview'),wait_until='networkidle')
 pg.wait_for_function('V10?.ready&&GANISASU_CHARACTER_POSES.ready("ぶっち")&&GANISASU_CHARACTER_POSES.ready("たけっち")',timeout=60000)
 assert pg.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)')
 pg.evaluate("""()=>{V10Debug.addResident('ぶっち',290,1036);V10Debug.addResident('たけっち',313,1036);v10OpenBuilding('cafe')}""")
 results=[]
 for swapped in [False,True]:
  for paired in [False,True]:
   for slot in range(6):
    r=pg.evaluate("""([slot,paired,swapped])=>{const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],f=e.state.facilities.get('cafe'),stamp=Date.now();
     for(let i=0;i<rs.length;i++){const r=rs[i];e.simulation.resetToIdle(r,60000);if(!paired&&i!==(swapped?1:0))continue;r.ai.slotIndex=slot;
      r.wx=f.entrySlots[slot].x;r.wy=f.entrySlots[slot].y;
      Object.assign(r.ai,{facilityId:'cafe',mode:'visit',inside:true,reserved:true,activityUntil:stamp+10000,roomPhase:'eat',roomProgress:.7,sharedSeat:paired?{slot,side:(i===0)!==swapped?-1:1}:null,roomPlan:null,startedAt:stamp-26000});
     }V10Debug.render();const room=GANISASU_CAFE_ROOM,actors=rs.filter(r=>r.ai.inside).map(r=>({r,p:room.position(r.ai)}));
     const dishes=room.placeMeals(actors,GANISASU_CHARACTER_POSES.dishVisibility);
     return {dishes:dishes.map(({x,y,scale,coverage})=>({x,y,scale,coverage})),phases:actors.map(a=>a.r.ai.roomPhase),png:document.getElementById('interiorCanvas').toDataURL('image/png').split(',')[1]};}""",[slot,paired,swapped])
    assert len(r['dishes'])==(2 if paired else 1),(slot,paired,r)
    assert all(x=='eat' for x in r['phases']),(slot,paired,r['phases'])
    print(slot,'paired' if paired else 'single','swapped' if swapped else 'normal',r['dishes'],flush=True)
    results.extend(r['dishes'])
    open(f'{d}/{"pair" if paired else "single"}-{slot}{"-swapped" if swapped else ""}.png','wb').write(base64.b64decode(r['png']))
 for swapped in [False,True]:
  for paired in [False,True]:
   for table in [0,1]:
    r=pg.evaluate("""([table,paired,swapped])=>{const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],f=e.state.facilities.get('picnic'),stamp=Date.now();
     for(let i=0;i<rs.length;i++){const r=rs[i];e.simulation.resetToIdle(r,60000);if(!paired&&i!==(swapped?1:0))continue;const slot=table*2+(swapped?1-i:i);
      r.wx=f.slots[slot].x;r.wy=f.slots[slot].y;r.ai.slotIndex=slot;e.simulation.startVisit(r,f,stamp);r.ai.activityUntil=stamp+15000;
     }const t=stamp+5000,out=GANISASU_OUTDOOR_ACTIVITY,actors=rs.map(r=>out.projection(e.state,r,t)),dishes=out.picnicMeals(e.state,actors,GANISASU_CHARACTER_POSES.dishVisibility);
     const c=document.createElement('canvas');c.width=500;c.height=440;e.state.clock.minutes=720;e.renderToCanvas(c,{camera:{x:30,y:770,scale:2.1},stamp:t});
     return {dishes:dishes.map(({x,y,scale,coverage})=>({x,y,scale,coverage})),png:c.toDataURL('image/png').split(',')[1]};}""",[table,paired,swapped])
    assert len(r['dishes'])==(2 if paired else 1),(table,paired,r)
    print('picnic',table,paired,swapped,r['dishes'],flush=True)
    results.extend(r['dishes'])
    open(f'{d}/picnic-{"pair" if paired else "single"}-{table}{"-swapped" if swapped else ""}.png','wb').write(base64.b64decode(r['png']))
 assert not errors,errors
 assert len(results)==48,len(results)
 assert min(q['coverage'] for q in results)>=.85,results
 print('PASS: 48 visible meals, all six indoor and two outdoor tables single and shared, all eating frames, no JS exceptions',flush=True)
 b.close()
