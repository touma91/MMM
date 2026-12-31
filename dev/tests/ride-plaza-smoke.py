"""Playwright test of actual ride drawing, attached riders, and preview save/load."""
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
import os,base64
with sync_playwright() as p:
 b=launch_browser(p)
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 url=os.environ.get('TEST_URL','http://localhost:8772/?boxworld=preview')
 def boot():pg.goto(url,wait_until='networkidle');pg.wait_for_function('window.V10?.ready && V10.boxWorldEngine && GANISASU_RIDE_MOTION')
 boot()
 assert pg.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)')
 stamp=pg.evaluate("""()=>{V10Debug.addResident('ぶっち',260,315);V10Debug.addResident('たけっち',340,515);const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],stamp=Date.now()-2500;for(const [i,id] of ['ferris','carousel'].entries()){const f=e.state.facilities.get(id),r=rs[i];r.wx=f.slots[0].x;r.wy=f.slots[0].y;e.simulation.startVisit(r,f,stamp);r.ai.slotIndex=0;r.ai.activityUntil=stamp+f.duration;}V10Debug.save();return stamp}""")
 probe=pg.evaluate("""stamp=>{const e=V10.boxWorldEngine;
 const data=[2500,5000,8000,11000].map(dt=>{
  const c=document.createElement('canvas');c.width=800;c.height=1400;e.state.clock.minutes=720;e.renderToCanvas(c,{camera:{x:0,y:0,scale:1},stamp:stamp+dt,wallStamp:new Date(2026,11,31,12).getTime()});
  const actors=[...e.state.residents.values()].map(r=>GANISASU_OUTDOOR_ACTIVITY.projection(e.state,r,stamp+dt));
  const items=e.renderer.flatten(e.state,stamp+dt);return {png:c.toDataURL('image/png').split(',')[1],actors:actors.map(r=>[r.id,r.wx,r.wy,r.visualVehicle,r.visualPose]),rideParts:items.filter(x=>x.renderPart?.ride).length}
 });
 const c=document.createElement('canvas');c.width=800;c.height=1400;e.state.clock.minutes=1320;e.renderToCanvas(c,{camera:{x:0,y:0,scale:1},stamp:stamp+5000,wallStamp:new Date(2026,11,31,22).getTime()});const night=c.toDataURL('image/png').split(',')[1];
 const p=document.createElement('canvas');p.width=1200;p.height=2100;const start=performance.now();for(let i=0;i<25;i++)e.renderToCanvas(p,{camera:{x:0,y:0,scale:1.5},stamp:stamp+2500+i*120});
 const ms=(performance.now()-start)/25;return {data,night,ms,ids:[...e.state.residents.values()].map(r=>r.id),plots:[...e.state.entities.values()].filter(x=>x.kind==='lot').map(x=>[x.id,x.unlocked])}
 }""",stamp)
 assert len(set(x['png'] for x in probe['data']))==4
 assert all(x['rideParts']>=35 and len(x['actors'])==2 and x['actors'][0][4]=='cabin' and x['actors'][1][4]=='mount' for x in probe['data'])
 for i in range(2):
  assert len({x['actors'][i][3] for x in probe['data']})==1
  assert len({tuple(x['actors'][i][1:3]) for x in probe['data']})==4
 assert len(probe['plots'])==3 and all(not x[1] for x in probe['plots'])
 out=os.environ.get('RIDE_SCREENSHOT_DIR')
 if out:
  for i,d in enumerate(probe['data']):open(os.path.join(out,f'integrated-ride-{i}.png'),'wb').write(base64.b64decode(d['png']))
  open(os.path.join(out,'integrated-night.png'),'wb').write(base64.b64decode(probe['night']))
 pg.reload(wait_until='networkidle');pg.wait_for_function('window.V10?.ready && V10.boxWorldEngine')
 assert pg.evaluate('[...V10.boxWorldEngine.state.residents.values()].map(r=>r.id)')==probe['ids']
 assert pg.evaluate("""stamp=>[...V10.boxWorldEngine.state.residents.values()].map(r=>GANISASU_OUTDOOR_ACTIVITY.projection(V10.boxWorldEngine.state,r,stamp+5000).visualVehicle)""",stamp)==[r[3] for r in probe['data'][1]['actors']]
 assert not errs,errs
 print('Integrated ride smoke: 4 genuinely different actual frames, same attached vehicle identities after reload,',probe['data'][0]['rideParts'],'ride parts; locked plots and night scene; avg 1200x2100 cloud render',round(probe['ms'],2),'ms; no JS errors.')
 b.close()
