"""Real elapsed time (no virtual game clock) across plaza, rooms, care & reload."""
from playwright.sync_api import sync_playwright
from browser_launch import launch_browser
import os, math, time
with sync_playwright() as p:
 b=launch_browser(p)
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 url=os.environ.get('TEST_URL','http://localhost:8795/?boxworld=preview')
 def boot(reload=False):
  if reload:pg.reload(wait_until='networkidle')
  else:pg.goto(url,wait_until='networkidle')
  pg.wait_for_function('window.V10?.ready && V10.boxWorldEngine')
 def state():
  return pg.evaluate("""()=>{const e=V10.boxWorldEngine;return {clock:e.state.clock.minutes,day:e.state.clock.day,rows:[...e.state.residents.values()].map(r=>({id:r.id,name:r.name,x:r.wx,y:r.wy,mode:r.ai.mode,visits:r.ai.visits||0,inside:!!r.ai.inside})),count:document.getElementById('residentCount').textContent,error:V10.boxWorldEngineError||V10.boxWorldSaveError||null}}""")
 def view(v):pg.locator(f".mainnav-btn[onclick=\"showView('{v}')\"]").tap()
 def use_room(id):
  pg.evaluate('id=>v10OpenBuilding(id)',id)
  assert pg.locator('#interiorScreen').is_visible()
 def close_room():pg.evaluate('v10CloseInterior()')
 def instrument():
  pg.evaluate("""()=>{window.__qa={updates:0,renders:0};const e=V10.boxWorldEngine,u=e.update,r=e.renderer.render;e.update=(...a)=>{__qa.updates++;return u(...a)};e.renderer.render=(...a)=>{__qa.renders++;return r(...a)}}""")
 boot()
 pg.evaluate("""()=>{const names=['ぶっち','たけっち','だいっち','まゆっち','つむごん','QA6','QA7','QA8'];names.forEach((name,i)=>V10Debug.addResident(name,360+(i%4)*22,1240+Math.floor(i/4)*35));const e=V10.boxWorldEngine;let i=0;for(const r of e.state.residents.values())e.simulation.resetToIdle(r,100+i++*230);V10Debug.save()}""")
 initial=state();ids=[x['id'] for x in initial['rows']];assert len(ids)==8
 instrument();moved=set();last=initial;sections=[]
 def observe(label,seconds,expect_map=None):
  global last
  pg.wait_for_timeout(350)
  start_counts=pg.evaluate('__qa');start=time.monotonic()
  for t in range(seconds//5):
   pg.wait_for_timeout(5000);cur=state()
   assert [x['id'] for x in cur['rows']]==ids and not cur['error'],cur
   for old,new in zip(last['rows'],cur['rows']):
    if math.hypot(new['x']-old['x'],new['y']-old['y'])>2:moved.add(new['id'])
   assert cur['clock']!=last['clock'] or cur['day']!=last['day'],'simulation clock stopped in '+label
   last=cur
  counts=pg.evaluate('__qa');frames=counts['renders']-start_counts['renders'];updates=counts['updates']-start_counts['updates']
  assert updates>0,(label,counts)
  if expect_map is not None:assert (frames>0)==expect_map,(label,frames)
  result={'section':label,'elapsed':round(time.monotonic()-start,1),'updates':updates,'map_frames':frames,'residents_moved':len(moved),'visits':sum(r['visits'] for r in last['rows'])}
  sections.append(result);print(result,flush=True)
 observe('plaza and live resident movement',30,True)
 # Actual navigation and real touch (no simulated clock).
 view('care');observe('care, map hidden',15,False);view('plaza')
 use_room('cafe');observe('food court visible',20,False);close_room()
 use_room('onsen');observe('onsen visible',20,False);close_room()
 observe('back in plaza',15,True);assert len(moved)==8,moved
 pg.evaluate('V10Debug.save()');boot(reload=True);assert [x['id'] for x in state()['rows']]==ids
 instrument();last=state();observe('post-reload plaza',15,True)
 assert not errors,errors
 print('PASS real-time scene transitions, continuous clock/AI, all eight residents moved, persisted IDs and no JS errors',flush=True)
 b.close()
