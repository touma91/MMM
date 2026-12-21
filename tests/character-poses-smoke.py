"""Isolated preview mobile rendering: real portraits, seated/ride anchors, animated frames and food court. Never run against user saves."""
from playwright.sync_api import sync_playwright
import os,base64
d=os.environ.get('POSE_SCREENSHOT_DIR','/tmp/ganisasu-character-poses');os.makedirs(d,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(os.environ.get('TEST_URL','http://localhost:8775/?boxworld=preview'),wait_until='networkidle');pg.wait_for_function('V10?.ready && GANISASU_CHARACTER_POSES.ready("ぶっち")&&GANISASU_CHARACTER_POSES.ready("たけっち")')
 assert pg.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)');print('19 engine self-tests passed')
 assert pg.evaluate('''()=>{const a=GANISASU_CHARACTER_POSES;return ['ぶっち','たけっち'].every(n=>a.ready(n)&&a.createFrame(n,'walk',0,1,0).toDataURL()!==a.createFrame(n,'walk',1,1,0).toDataURL()&&a.createFrame(n,'seat',0,0,1).toDataURL()!==a.createFrame(n,'seat',0,0,0).toDataURL()&&a.createFrame(n,'eat',0,1,1).toDataURL()!==a.createFrame(n,'eat',2,1,1).toDataURL()&&a.createFrame(n,'mount',0,1,1).toDataURL()!==a.createFrame(n,'seat',0,1,1).toDataURL())}''')
 pg.evaluate("""()=>{V10Debug.addResident('ぶっち',290,1036);V10Debug.addResident('たけっち',313,1036)}""")
 def draw(name,facility,coords,dt=5000):
  r=pg.evaluate("""([id,coords,dt])=>{const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],f=e.state.facilities.get(id),stamp=Date.now();for(let i=0;i<rs.length;i++){const r=rs[i];e.simulation.resetToIdle(r,60000);r.wx=f.slots[i].x;r.wy=f.slots[i].y;r.ai.slotIndex=i;e.simulation.startVisit(r,f,stamp);r.ai.activityUntil=stamp+15000;}
 const c=document.createElement('canvas');c.width=coords[2];c.height=coords[3];e.state.clock.minutes=720;e.renderToCanvas(c,{camera:{x:coords[0],y:coords[1],scale:coords[4]},stamp:stamp+dt});
 return {png:c.toDataURL('image/png').split(',')[1],poses:rs.map(r=>{const q=GANISASU_OUTDOOR_ACTIVITY.projection(e.state,r,stamp+dt);return [r.name,q.wx,q.wy,q.visualHipX,q.visualHipY,q.visualPose,q.visualSitProgress]})}}""",[facility,coords,dt])
  open(f'{d}/{name}.png','wb').write(base64.b64decode(r['png']));print(name,r['poses']);assert all(q[3] is not None and q[4] is not None for q in r['poses']);return r['poses']
 draw('bench','benchSouthWest',[190,850,480,480,2])
 assert all(0<q[6]<1 for q in draw('bench-transition','benchSouthWest',[190,850,480,480,2],1200))
 draw('picnic','picnic',[30,770,500,440,2.1])
 draw('wisteria','wisteria',[280,25,520,430,2])
 draw('mount','carousel',[290,280,450,450,2],1800)
 draw('mount2','carousel',[290,280,450,450,2],8000)
 pg.evaluate("""()=>{const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],f=e.state.facilities.get('cafe'),stamp=Date.now();for(let i=0;i<rs.length;i++){const r=rs[i];e.simulation.resetToIdle(r,60000);r.wx=f.entrySlots[i].x;r.wy=f.entrySlots[i].y;r.ai.slotIndex=i;Object.assign(r.ai,{facilityId:'cafe',mode:'visit',inside:true,reserved:true,activityUntil:stamp+10000,roomPhase:'eat',roomProgress:.7,sharedSeat:{slot:1,side:i===0?-1:1},roomPlan:null,startedAt:stamp-26000});}v10OpenBuilding('cafe');V10Debug.render()}""")
 assert pg.evaluate('''()=>[...V10.boxWorldEngine.state.residents.values()].every(r=>r.ai.roomPhase==='eat'&&GANISASU_CAFE_ROOM.position(r.ai).hip)''')
 r=pg.evaluate("""()=>{const c=document.getElementById('interiorCanvas');return c.toDataURL('image/png').split(',')[1]}""")
 open(f'{d}/cafe.png','wb').write(base64.b64decode(r))
 assert not errors,errors;print('PASS character poses and seated dining; no page exceptions')
 b.close()
