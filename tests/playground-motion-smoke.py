"""Isolated preview: check authored rope-net and slide poses, stage continuity and render output."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,base64
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto('http://localhost:8775/?boxworld=preview',wait_until='networkidle')
 pg.wait_for_function('V10?.ready && V10.boxWorldEngine&&GANISASU_CHARACTER_POSES.playReady("ぶっち")&&GANISASU_CHARACTER_POSES.playReady("たけっち")')
 assert pg.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)')
 result=pg.evaluate("""()=>{
 const e=V10.boxWorldEngine,w=e.state,f=w.facilities.get('playground'),art=w.entities.get('playground'),out=GANISASU_OUTDOOR_ACTIVITY,a=GANISASU_CHARACTER_POSES,checks=[];
 for(const name of ['ぶっち','たけっち']){
  const i0=a.createFrame(name,'climb',0,0,1).toDataURL(),i1=a.createFrame(name,'climb',1,0,1).toDataURL(),slide=a.createFrame(name,'slide',0,0,1).toDataURL();
  if(new Set([i0,i1,slide,a.createFrame(name,'walk',0,0,1).toDataURL(),a.createFrame(name,'seat',0,0,1).toDataURL()]).size!==5)throw Error('poses not distinct');
  for(let slot=0;slot<f.capacity;slot++){
   const start=1000,duration=17000,from=f.slots[slot],r={id:name+slot,name,wx:from.x,wy:from.y,ai:{facilityId:f.id,mode:'visit',slotIndex:slot,startedAt:start,activityUntil:start+duration}},before=JSON.stringify(r);
   const stages={},slides=[],climbs=[];let prev=r,maxStep=0;
   for(let i=0;i<=1700;i++){
    const q=out.projection(w,r,start+i*10);
    maxStep=Math.max(maxStep,Math.hypot(q.wx-prev.wx,q.wy-prev.wy));prev=q;
    if(q.visualStage){const st=stages[q.visualStage]||(stages[q.visualStage]=[]);st.push([q.wx,q.wy]);}
    if(q.visualStage==='climb')climbs.push(q);
    if(q.visualStage==='slide'||q.visualStage==='ready')slides.push(q);
   }
   if(maxStep>4||Object.keys(stages).join(',')!=='approach,climb,deck,ready,slide,exit'||JSON.stringify(r)!==before)throw Error(name+' slot '+slot+' continuity '+maxStep+' '+Object.keys(stages));
   if(stages.ready.length<30||new Set(stages.ready.map(p=>p.join(','))).size!==1)throw Error('no seated pause');
   if(slides.some(q=>!Number.isFinite(q.visualHipX)||!Number.isFinite(q.visualHipY)||Math.abs(q.wx-q.visualHipX+8)>.001||Math.abs(q.wy-q.visualHipY-9)>.001))throw Error('lost slide contact');
   if(climbs.some((q,i)=>i&&q.visualStepDistance<climbs[i-1].visualStepDistance-.001)||new Set(climbs.map(q=>Math.floor(q.visualStepDistance/12)%2)).size!==2)throw Error('non-distance climb');
   checks.push({name,slot,stageCount:Object.keys(stages).length,readyMs:stages.ready.length*10,maxStep});
  }
 }
 return checks;
 }""")
 assert len(result)==6,result
 print('PASS 6 resident/slot combinations, six continuous stages, stable seated pause, distance-synchronised climb, slide contact',result)
 pg.evaluate("V10Debug.addResident('ぶっち',545,980);V10Debug.addResident('たけっち',570,1000)")
 for stage,progress in [('climb',.38),('ready',.67),('slide',.79)]:
  frame=pg.evaluate("""([stage,progress])=>{
   const e=V10.boxWorldEngine,w=e.state,f=w.facilities.get('playground'),art=w.entities.get('playground'),out=GANISASU_OUTDOOR_ACTIVITY,start=Date.now(),duration=17000;
   const [r,r2]=[...w.residents.values()];e.simulation.resetToIdle(r2,1e8);r2.wx=400;r2.wy=700;r.wx=f.slots[0].x;r.wy=f.slots[0].y;r.ai.slotIndex=0;e.simulation.startVisit(r,f,start);r.ai.activityUntil=start+duration;
   const stamp=start+(.035+progress*.69)*duration,q=out.projection(w,r,stamp),c=document.createElement('canvas');c.width=500;c.height=450;w.clock.minutes=720;e.renderToCanvas(c,{camera:{x:art.x+art.w/2-125,y:art.y+art.h/2-112.5,scale:2},stamp});
   return {stage:q.visualStage,png:c.toDataURL().split(',')[1]};
  }""",[stage,progress])
  assert frame['stage']==stage
  if os.environ.get('PLAY_SCREENSHOT_DIR'):Path(os.environ['PLAY_SCREENSHOT_DIR'],stage+'.png').write_bytes(base64.b64decode(frame['png']))
 assert not errors,errors
 print('PASS actual mobile rendering/19 engine checks; no browser errors')
 b.close()
