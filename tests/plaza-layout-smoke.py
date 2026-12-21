"""Verify visual-layout migration and furniture interactions using isolated Chromium."""
from playwright.sync_api import sync_playwright
import os,base64
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 url='http://localhost:8767/?boxworld=preview'
 def boot():
  pg.goto(url,wait_until='networkidle');pg.wait_for_function('V10?.ready && V10.boxWorldEngine')
 boot()
 pg.evaluate("""()=>{V10Debug.addResident('ぶっち',303,827);V10Debug.addResident('たけっち',180,930);V10Debug.save();}""")
 assert pg.evaluate("V10.boxWorldEngine.state.metadata.parkLayoutVersion")==5
 ids=pg.evaluate("s.residents.map(r=>[r.id,r.name])")
 # Simulate a version 3 save with an edited material outside the planned road
 # changes, an old bench visitor, and an independent player object.
 pg.evaluate("""()=>{
 const e=V10.boxWorldEngine,t=GANISASU_BOX_TILE_MAP.create({width:800,height:1400,tileSize:40});
 GANISASU_BOX_PARK_LAYOUT.paintTerrain(t,3);
 t.set(10,10,GANISASU_BOX_TILE_MAP.TERRAIN.SOIL);
 const old=e.snapshot(),f=old.facilities.find(f=>f.id==='benchWest'),r=old.residents[0];
 old.metadata.parkLayoutVersion=3;old.terrain=t.serialize();
 f.entrance={x:220,y:790};f.slots=[{x:210,y:795},{x:235,y:795}];
 r.wx=210;r.wy=795;Object.assign(r.ai,{mode:'visit',facilityId:'benchWest',slotIndex:0,reserved:true});
 old.entities.push({id:'test-custom-marker',kind:'object',category:'decoration',asset:'flag',x:100,y:100,w:24,h:30,depth:130});
 e.restore(old);e.persist();
 }""")
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready && V10.boxWorldEngine')
 assert pg.evaluate("V10.boxWorldEngine.state.metadata.parkLayoutVersion")==5
 assert pg.evaluate("s.residents.map(r=>[r.id,r.name])")==ids
 assert pg.evaluate("V10.boxWorldEngine.state.entities.has('test-custom-marker')")
 assert pg.evaluate("V10.boxWorldEngine.terrain.materialAt(405,405)")==1
 assert pg.evaluate("V10.boxWorldEngine.terrain.materialAt(220,792)")==0
 assert pg.evaluate("V10.boxWorldEngine.terrain.materialAt(303,827)")==2
 assert pg.evaluate("V10.boxWorldEngine.state.facilities.get('benchWest').slots[0].y")==827
 # V4 → V5 preserves the same local edits and real resident ids while
 # relocating the southern benches and replacing only the double roadway.
 pg.evaluate("""()=>{
 const e=V10.boxWorldEngine,t=GANISASU_BOX_TILE_MAP.create({width:800,height:1400,tileSize:40});
 GANISASU_BOX_PARK_LAYOUT.paintTerrain(t,4);t.set(10,10,GANISASU_BOX_TILE_MAP.TERRAIN.SOIL);
 const old=e.snapshot(),f=old.facilities.find(f=>f.id==='benchSouthWest'),r=old.residents[0];
 old.metadata.parkLayoutVersion=4;old.terrain=t.serialize();
 f.entrance={x:300,y:993};f.slots=[{x:285,y:993},{x:310,y:993}];
 r.wx=285;r.wy=993;Object.assign(r.ai,{mode:'visit',facilityId:'benchSouthWest',slotIndex:0,reserved:true});
 e.restore(old);e.persist();
 }""")
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready && V10.boxWorldEngine')
 assert pg.evaluate("V10.boxWorldEngine.state.metadata.parkLayoutVersion")==5
 assert pg.evaluate("s.residents.map(r=>[r.id,r.name])")==ids
 assert pg.evaluate("V10.boxWorldEngine.state.entities.has('test-custom-marker')")
 assert pg.evaluate("V10.boxWorldEngine.terrain.materialAt(405,405)")==1
 assert pg.evaluate("V10.boxWorldEngine.terrain.materialAt(300,1000)")==0
 assert pg.evaluate("V10.boxWorldEngine.terrain.materialAt(300,1042)")==2
 assert pg.evaluate("V10.boxWorldEngine.state.facilities.get('benchSouthWest').slots[0].y")==1036
 # Real drawing uses actual projected seats and intact mask pieces.
 pg.evaluate("""()=>{
 const e=V10.boxWorldEngine,rs=[...e.state.residents.values()],stamp=Date.now();
 for(const [i,id] of ['benchSouthWest','picnic'].entries()){
  const f=e.state.facilities.get(id),r=rs[i];r.wx=f.slots[0].x;r.wy=f.slots[0].y;
  e.simulation.startVisit(r,f,stamp-5000);r.ai.activityUntil=stamp+5000;r.ai.slotIndex=0;
 }
 V10Debug.render();
 }""")
 assert pg.evaluate("""()=>[...V10.boxWorldEngine.state.residents.values()].every(r=>{const q=GANISASU_OUTDOOR_ACTIVITY.projection(V10.boxWorldEngine.state,r);return ['seat','picnic'].includes(q.visualPose)})""")
 if os.environ.get('QA_SCREENSHOT'):
  png=pg.evaluate("""()=>{const c=document.createElement('canvas');c.width=800;c.height=1400;V10.boxWorldEngine.renderToCanvas(c,{camera:{x:0,y:0,scale:1}});return c.toDataURL('image/png').split(',')[1]}""")
  open(os.environ['QA_SCREENSHOT'],'wb').write(base64.b64decode(png))
 assert not errors,errors
 print('V3→V5 migration: old road spur removed, new seat target and paving, edited tile, custom object, residents and seated rendering verified.')
 b.close()
