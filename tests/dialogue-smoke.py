"""Isolated mobile Chromium, real preview dialogue drawing and save restoration."""
from playwright.sync_api import sync_playwright
import os,base64
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 url=os.environ.get('TEST_URL','http://localhost:8773/?boxworld=preview')
 pg.goto(url,wait_until='networkidle');pg.wait_for_function('V10?.ready && V10.boxWorldEngine && GANISASU_DIALOGUE')
 assert pg.evaluate('Object.values(V10.boxWorldEngineSelfTest).every(Boolean)')
 stamp=pg.evaluate("""()=>{V10Debug.addResident('ぶっち',370,812);V10Debug.addResident('たけっち',410,812);const e=V10.boxWorldEngine;const [a,b]=e.state.residents.values();
 e.simulation.resetToIdle(a,60000);e.simulation.resetToIdle(b,60000);a.wx=370;a.wy=812;b.wx=410;b.wy=812;e.state.clock.minutes=480;e.state.clock.day=1;
 const stamp=Date.now(),draws=[.9,.01,.5,.9],system=GANISASU_BOX_INTERACTIONS.create({world:e.state,collision:e.collision,interval:1,random:()=>draws.shift()??.9});
 const ev=system.update(stamp)[0];if(ev?.dialogueId!=='morning')throw Error(JSON.stringify(ev));e.persist();e.load();return stamp}""")
 result=pg.evaluate("""stamp=>{const e=V10.boxWorldEngine,rs=[...e.state.residents.values()];
 const data=[100,2400,4700].map(dt=>{const c=document.createElement('canvas');c.width=780;c.height=510;e.renderToCanvas(c,{camera:{x:145,y:555,scale:1.5},stamp:stamp+dt});return {png:c.toDataURL('image/png').split(',')[1],speaker:rs.map(r=>GANISASU_DIALOGUE.activeLine(r,stamp+dt)).filter(Boolean)}});
 return {data,dialogueIds:rs.map(r=>r.ai.dialogue.id),names:rs.map(r=>r.name),count:e.state.events.filter(x=>x.type==='conversation').length}
 }""",stamp)
 assert len(set(result['dialogueIds']))==1 and result['count']==1
 assert result['data'][0]['speaker'][0]['text']=='おはよう！'
 assert result['data'][1]['speaker'][0]['speakerId']!=result['data'][0]['speaker'][0]['speakerId']
 assert result['data'][2]['speaker'][0]['speakerId']==result['data'][0]['speaker'][0]['speakerId']
 assert len({x['png'] for x in result['data']})==3
 out=os.environ.get('DIALOGUE_SCREENSHOT_DIR')
 if out:
  for i,d in enumerate(result['data']):open(os.path.join(out,f'dialogue-turn-{i}.png'),'wb').write(base64.b64decode(d['png']))
 pg.wait_for_function("document.getElementById('plazaConversationItems').innerText.includes('おはよう！よく眠れた？')",timeout=12000)
 assert '最近のおしゃべり' in pg.locator('#plazaConversationLog').inner_text()
 pg.evaluate('V10Debug.save()')
 pg.reload(wait_until='networkidle');pg.wait_for_function('V10?.ready && V10.boxWorldEngine')
 pg.wait_for_function("document.getElementById('plazaConversationItems').innerText.includes('おはよう！')",timeout=12000)
 assert pg.evaluate("V10.boxWorldEngine.state.events.filter(x=>x.type==='conversation').some(e=>e.dialogueId==='morning')")
 assert pg.evaluate("GANISASU_DIALOGUE.banks.character.length===4 && GANISASU_DIALOGUE.banks.pair.length===1")
 # Force the authored named-pair action through the same interaction entry
 # point and advance the actual engine clock, verifying the conversation
 # ends BEFORE both walk to the real bath facility.
 pair_stamp=pg.evaluate("""()=>{const e=V10.boxWorldEngine,[a,b]=e.state.residents.values();
   for(const [i,r] of [a,b].entries()){e.simulation.resetToIdle(r,60000);r.wx=370+i*40;r.wy=812;r.ai.socialCooldownUntil=0;r.ai.dialogueCooldownUntil=0;}
   const stamp=Date.now(),system=GANISASU_BOX_INTERACTIONS.create({world:e.state,collision:e.collision,interval:1,random:()=>0});
   const ev=system.update(stamp)[0];if(!ev.deferTrip||ev.turns[0].text!=='どうせ暇でしょ？'||ev.turns[1].text!=='風呂行こかー')throw Error(JSON.stringify(ev));return stamp;
 }""")
 pair_frames=pg.evaluate("""stamp=>{const e=V10.boxWorldEngine;return [100,2950].map(dt=>{const c=document.createElement('canvas');c.width=780;c.height=510;e.renderToCanvas(c,{camera:{x:145,y:555,scale:1.5},stamp:stamp+dt});return c.toDataURL('image/png').split(',')[1]})}""",pair_stamp)
 if out:
  for i,im in enumerate(pair_frames):open(os.path.join(out,f'pair-invitation-{i}.png'),'wb').write(base64.b64decode(im))
 convoy=pg.evaluate("""stamp=>{const e=V10.boxWorldEngine,real=Date.now,rs=[...e.state.residents.values()];let t=stamp,wasSocial=false,together=false,walked=false;
  try{Date.now=()=>t;for(let k=0;k<375;k++){t+=80;e.update(.08);if(t<stamp+5400&&rs.every(r=>r.ai.mode==='social'))wasSocial=true;if(t>stamp+5600&&rs.every(r=>r.ai.facilityId==='onsen'))walked=true;if(rs.every(r=>r.ai.inside&&r.ai.facilityId==='onsen')){together=true;break;}}}finally{Date.now=real;}
  return {wasSocial,walked,together,event:e.state.events.find(x=>x.ruleId==='butchi_takecchi_sauna'&&x.deferTrip&&x.at===stamp)?.completed};
 }""",pair_stamp)
 assert all(convoy.values()),convoy
 assert not errs,errs
 print('Named invitation actually finishes both lines, reserves two bath slots and walks both friends into the onsen.',convoy)
 print('Browser: actual greeting, alternating on-map speech frames, saved conversation/IDs, visible transcript after reload, exact personal banks, no JavaScript errors.')
 b.close()
