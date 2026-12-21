"""Isolated 390x844 preview: four directions, distance cadence and real routes."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,base64
out=Path(os.environ.get('DIRECTION_SCREENSHOT_DIR','/tmp/ganisasu-direction'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(os.environ.get('TEST_URL','http://localhost:8775/?boxworld=preview'),wait_until='networkidle')
 page.wait_for_function('V10?.ready&&GANISASU_CHARACTER_POSES.ready("ぶっち")&&GANISASU_CHARACTER_POSES.directionReady("ぶっち")&&GANISASU_CHARACTER_POSES.directionReady("たけっち")')
 assert page.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)')
 # Every facing draws distinct original whole sprites; north and south each
 # have two actual distinct footfall poses, plus their idle passage frame.
 assert page.evaluate("""()=>['ぶっち','たけっち'].every(n=>{const a=GANISASU_CHARACTER_POSES;
 const img=(d,i,pose='walk')=>a.createFrame(n,pose,i,1,1,d).toDataURL();
 return new Set(['north','south','east','west'].map(d=>img(d,0,'idle'))).size===4&&
 ['north','south'].every(d=>new Set([img(d,0),img(d,1),img(d,3)]).size===3)&&
 a.motionPhase({id:'a'},0,24)===a.motionPhase({id:'a'},9000,24)&&
 a.motionPhase({id:'a'},0,24)!==a.motionPhase({id:'m'},0,24);})""")
 page.evaluate("""()=>{V10Debug.addResident('ぶっち',400,900);V10Debug.addResident('たけっち',400,980);
 const e=V10.boxWorldEngine,rs=[...e.state.residents.values()];e.state.clock.minutes=720;
 for(let i=0;i<rs.length;i++){let r=rs[i];e.simulation.resetToIdle(r,60000);Object.assign(r.ai,{mode:'walk',facilityId:'benchSouthWest',faceDir:1,path:[{x:400,y:i?1040:820}],destination:{x:400,y:i?1040:820},visualStepDistance:0});r.moving=true;}
 }""")
 result=page.evaluate("""()=>{const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],samples=[],pictures=[];for(let i=0;i<9;i++){e.simulation.update(.08);samples.push(rs.map(r=>({name:r.name,x:r.wx,y:r.wy,d:r.ai.visualDirection,dist:r.ai.visualStepDistance,phase:GANISASU_CHARACTER_MOTION.frame(r.ai.visualStepDistance),moving:r.moving})));if(i===2||i===8){const c=document.createElement('canvas');c.width=420;c.height=520;e.renderToCanvas(c,{camera:{x:300,y:780,scale:2},stamp:Date.now()});pictures.push(c.toDataURL('image/png').split(',')[1]);}}return {samples,pictures}}""")
 print(result['samples'])
 for i,sample in enumerate(result['samples']):
  for j,r in enumerate(sample):
   assert r['d']==('north' if j==0 else 'south') and r['moving'],r
   assert abs(r['dist']-(abs(r['y']-(900 if j==0 else 980))%48))<.01,r
 (out/'after-vertical-movement.png').write_bytes(base64.b64decode(result['pictures'][0]))
 (out/'after-vertical-alternate.png').write_bytes(base64.b64decode(result['pictures'][1]))
 assert {s[0]['phase'] for s in result['samples']}=={0,1,2,3}
 # Real projection coordinates and directions on authored indoor routes.
 assert page.evaluate("""()=>{const room=GANISASU_CAFE_ROOM,ai={slotIndex:0,roomPhase:'enter',roomProgress:.01},p=room.position(ai);
 return p.pose==='walk'&&['north','south','east','west'].includes(p.visualDirection)&&Number.isFinite(p.visualStepDistance)}""")
 assert not errs,errs
 print('PASS actual north/south travel, all four visual directions, two distinct strides, cadence follows actual movement, no exceptions')
 b.close()
