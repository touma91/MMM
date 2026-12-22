"""Isolated mobile Chromium checks for solid building footprints and door transitions."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64, os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto('http://localhost:8775/?boxworld=preview',wait_until='networkidle')
 pg.wait_for_function('V10?.ready && V10.boxWorldEngine')
 assert pg.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)')
 pg.evaluate("V10Debug.addResident('ぶっち',400,590);V10Debug.addResident('たけっち',370,590)")
 for id in ['onsen','cafe','testOffice','testLibrary','testSports']:
  result=pg.evaluate("""id=>{
   const e=V10.boxWorldEngine,w=e.state,api=GANISASU_OUTDOOR_ACTIVITY;
   const built={testOffice:['architectOffice',170],testLibrary:['library',400],testSports:['sportsClub',630]}[id];
   if(built){
    const [type,x]=built,imported=GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({world:{builtBuildings:[{id,type,x,y:1155,operational:true}]}});
    const item=imported.entities.find(x=>x.id===id),f=imported.facilities.find(x=>x.id===id),snapshot=e.snapshot();
    e.restore({...snapshot,entities:[...snapshot.entities,item],facilities:[...snapshot.facilities,f]});
   }
   const f=w.facilities.get(id),art=w.entities.get(id),door=api.doorway(w,f),slots=api.doorwaySlots(door);
   const walls=id==='onsen'?[[105,470],[233,475],[130,540]]:id==='cafe'?[[555,475],[748,475],[750,540]]:[[built[1]-30,1135],[built[1]+22,1135],[built[1]+11,1155]];
   const collision=walls.map(([x,y])=>e.collision.isBlocked(x,y,7));
   const routes=slots.map(from=>api.doorwayPath(door,from).every((a,i,ps)=>{
    const q=ps[Math.max(0,i-1)];for(let j=0;j<=30;j++)if(e.collision.isBlocked(q.x+(a.x-q.x)*j/30,q.y+(a.y-q.y)*j/30,7))return false;return true;
   }));
   const [a,r]=[...w.residents.values()];e.simulation.resetToIdle(r,1e9);e.simulation.resetToIdle(a,1e9);
   a.wx=400;a.wy=610;r.wx=380;r.wy=610;
   const route=e.simulation.assignRoute(a,f);const destination=a.ai.destination;
   a.wx=slots[0].x;a.wy=slots[0].y;a.ai.slotIndex=0;
   const s=Date.now();e.simulation.startVisit(a,f,s);const v=a.ai.doorTransit;
   if(!v)return {collision,routes,route,destination,door,missingTransit:true};
   const positions=[v.enterAt-1300,v.enterAt-25,v.exitAt+25,v.exitAt+1300].map(stamp=>{
    const q=api.projection(w,a,stamp);return {x:q.wx,y:q.wy,pose:q.visualPose,alpha:q.visualAlpha};
   });
   r.wx=slots[1].x;r.wy=slots[1].y;r.ai.slotIndex=1;e.simulation.startVisit(r,f,s);
   const spaced=r.ai.doorTransit?.enterAt-v.enterAt>=api.doorTime;
   const dob=Date.now;let indoors,exiting;
   try{Date.now=()=>v.enterAt+20;e.update(.04);indoors=a.ai.inside;Date.now=()=>v.exitAt+20;e.update(.04);exiting=!a.ai.inside;}finally{Date.now=dob}
   const c=document.createElement('canvas');c.width=390;c.height=220;
   e.renderToCanvas(c,{camera:{x:door.x-97.5,y:door.y-65,scale:2},stamp:v.exitAt+520});
   return {collision,routes,route,destination,door,positions,spaced,indoors,exiting,png:c.toDataURL().split(',')[1]};
  }""",id)
  png=result.pop('png',None)
  assert not result.get('missingTransit'),result
  assert all(result['collision']) and all(result['routes']) and result['route'],result
  assert result['destination']['y']==result['door']['approachY'],result
  assert result['indoors'] and result['exiting'] and result['spaced'],result
  first,inward,outward,last=result['positions']
  assert inward['pose']==outward['pose']=='walk' and abs(inward['x']-result['door']['x'])<3 and abs(inward['y']-result['door']['y'])<3,result
  assert first['y']>inward['y'] and last['y']>outward['y'],result
  if os.environ.get('ENTRY_SCREENSHOTS'):Path(os.environ['ENTRY_SCREENSHOTS'],id+'.png').write_bytes(base64.b64decode(png))
  print(id,'wall blocked / clear bays / exact entry and exit / staggered:',result)
 assert pg.evaluate("""()=>{const e=V10.boxWorldEngine,w=e.state,b=w.entities.get('benchSouthWest'),t=[...w.entities.values()].find(e=>e.category==='plant'&&e.collider?.type==='circle'&&e.h>e.w*.85),r=[...w.residents.values()][0];e.simulation.resetToIdle(r,1e9);
  const order=(a,y,k)=>{r.wx=a.x+a.w/2;r.wy=y;const ids=e.renderer.flatten(w).map(p=>p.id);return ids.indexOf(r.id)-ids.indexOf(k);};
  return order(b,b.collider.y-10,b.id+':body')<0&&order(b,b.y+b.h+8,b.id+':body')>0&&order(t,t.collider.y-12,t.id)<0&&order(t,t.collider.y+12,t.id)>0;
 }""")
 assert not errors,errors
 print('PASS bench back/front and tree trunk depth order; no page errors')
 b.close()
