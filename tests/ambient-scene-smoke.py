"""Isolated preview canvas QA for clock lighting and anchored ambient effects."""
from playwright.sync_api import sync_playwright
import os, base64
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(os.environ.get('TEST_URL','http://localhost:8767/?boxworld=preview'),wait_until='networkidle')
 pg.wait_for_function('V10?.ready && V10.boxWorldEngine && window.GANISASU_AMBIENT_SCENE')
 result=pg.evaluate('''()=>{
  const e=V10.boxWorldEngine,a=GANISASU_AMBIENT_SCENE,c=document.createElement('canvas');c.width=800;c.height=1400;
  const old=e.state.clock.minutes, entities=JSON.stringify([...e.state.entities.values()]);
  const render=m=>{e.state.clock.minutes=m;e.renderToCanvas(c,{camera:{x:0,y:0,scale:1}});return c.toDataURL('image/png').split(',')[1]};
  const day=render(720),dusk=render(1110),night=render(1320);e.state.clock.minutes=old;
  const tree=[...e.state.entities.values()].find(a.isTree),water=[...e.state.entities.values()].find(a.isWater);
  const shifts=Array.from({length:70},(_,i)=>a.treeWind(tree,14000+i*80));
  const maxSway=Math.max(...shifts.map(x=>Math.abs(x.sway)));
  const tCtx=c.getContext('2d'),pivot=tree.y+tree.h*.90;
  tCtx.setTransform(1,0,0,1,0,0);
  let fixed=false;
  a.drawEntity(tCtx,tree,17000,a.lighting(720),(ctx,ent)=>{
   const m=ctx.getTransform(),ground=tree.x+tree.w/2;
   fixed=ent===tree&&Math.abs((m.a*ground+m.c*pivot+m.e)-ground)<1e-4&&Math.abs((m.b*ground+m.d*pivot+m.f)-pivot)<1e-4;
  });
  fixed=fixed&&tCtx.getTransform().isIdentity;
  c.width=800;c.height=1400;let g=c.getContext('2d');
  a.waterPixels(g,water,1000);const t1=c.toDataURL();
  g.clearRect(0,0,c.width,c.height);a.waterPixels(g,water,1300);const t2=c.toDataURL();
  const levels=[0,330,390,450,720,1050,1110,1170,1439].map(m=>a.lighting(m));
  return {day,dusk,night,clockUnchanged:e.state.clock.minutes===old,entitiesUnchanged:entities===JSON.stringify([...e.state.entities.values()]),
    fixed,maxSway,waterChanges:t1!==t2,levels,lamps:[...e.state.entities.values()].filter(a.isLamp).length};
 }''')
 assert result['clockUnchanged'] and result['entitiesUnchanged']
 assert result['fixed'] and 0<result['maxSway']<=2.6 and result['waterChanges']
 assert result['day']!=result['dusk'] and result['dusk']!=result['night']
 assert result['levels'][0]['night']==1 and result['levels'][4]['night']==0
 assert abs(result['levels'][2]['night']-.5)<1e-8 and abs(result['levels'][6]['night']-.5)<1e-8
 assert result['lamps']>=1 and not errors,errors
 if os.environ.get('AMBIENT_SCREENSHOT_DIR'):
  for name in ['day','dusk','night']:
   open(os.path.join(os.environ['AMBIENT_SCREENSHOT_DIR'],'ambient-'+name+'.png'),'wb').write(base64.b64decode(result[name]))
 print('Ambient smoke: three real preview clock scenes,',result['lamps'],'anchored street lights, water animation, bounded trees',round(result['maxSway'],2),'px; no changes to entities or clock; no JavaScript errors.')
 b.close()
