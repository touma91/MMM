/* GANISASU TOWN — resident sprite renderer */
(()=>{'use strict';
function createResidentRenderer({getFacility,now,clamp,WORLD_W,WORLD_H}){
 function cloneForPose(r,activity,mode='visit'){return {...r,ai:{...r.ai,mode,activity,activityCounts:r.ai.activityCounts||{}}};}
 function drawSpriteResident(ctx,r){
  if(r.ai?.inside)return;
  if(r.ai?.dialogue?.place==='passing'&&r.ai.dialogue.until>now()&&window.drawResident){window.drawResident(ctx,{...cloneForPose(r,'chat','social'),moving:false},null);return;}
  if(r.ai?.roomPending||r.ai?.roomDone){if(window.drawResident)window.drawResident(ctx,cloneForPose(r,'idle','idle'),null);return;}
  const f=getFacility(r.ai?.facilityId),activity=r.ai?.mode==='social'&&r.ai?.specialAction==='butchi_takecchi_sauna'?'onsen':r.ai?.mode==='visit'?(f?.id==='ferris'?'ferris':f?.kind==='sit'?(f.id||'benchWest'):f?.kind==='eat'?'picnic':f?.kind==='onsen'?'onsen':f?.kind==='play'?'playground':f?.kind==='look'?(f.id==='wisteria'?'wisteria':'pond'):r.ai.activity):r.ai?.mode==='social'?'chat':'idle';
  const copy=cloneForPose(r,activity,r.ai?.mode==='meeting'?'idle':r.ai?.mode||'idle');
  if(window.drawResident){window.drawResident(ctx,copy,null);}else{ctx.fillStyle='#40342a';ctx.fillRect(r.wx-8,r.wy-24,16,24);}
  if(r.ai?.mode==='visit'&&(f?.kind==='sit'||f?.kind==='eat')){const t=now()/170+r.wx;ctx.save();ctx.fillStyle='rgba(90,60,30,.25)';ctx.beginPath();ctx.ellipse(r.wx,r.wy-3,14,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4a5a6c';ctx.fillRect(r.wx-7+Math.sin(t)*1.5,r.wy-5,5,4);ctx.fillRect(r.wx+2-Math.sin(t)*1.5,r.wy-5,5,4);if(f.kind==='eat'){ctx.font='15px sans-serif';ctx.fillText('🍜',r.wx+18,r.wy-34+Math.sin(t*1.3)*2);}ctx.restore();}
 }
 function drawLabel(ctx,r){ctx.save();ctx.font='bold 14px sans-serif';ctx.textAlign='center';const w=Math.max(42,ctx.measureText(r.name).width+12),x=clamp(r.visualLabelX??r.wx,w/2+5,WORLD_W-w/2-5),y=clamp(r.visualLabelY??r.wy-71,5,WORLD_H-30);ctx.fillStyle='rgba(255,249,234,.95)';ctx.strokeStyle='#9c7d5b';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(x-w/2,y,w,21,6);ctx.fill();ctx.stroke();ctx.fillStyle='#5d4734';ctx.fillText(r.name,x,y+14);ctx.restore();}
 function drawBubble(ctx,r){if(Object.prototype.hasOwnProperty.call(r,'visualSpeech')){if(r.visualSpeech)window.GANISASU_DIALOGUE?.drawSpeech(ctx,r.visualSpeech,r.visualBubbleX??r.visualLabelX??r.wx,r.visualBubbleY??r.wy-104);return;}const a=r.ai||{};if(!a.bubble||now()>(a.bubbleUntil||0)||r.visualPose)return;ctx.save();ctx.font='18px sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(255,250,236,.96)';ctx.strokeStyle='#a78964';ctx.lineWidth=1.2;const x=r.visualLabelX??r.wx,y=r.visualBubbleY??r.wy-104;ctx.beginPath();ctx.roundRect(x-16,y,32,27,9);ctx.fill();ctx.stroke();ctx.fillStyle='#5a4735';ctx.fillText(a.bubble,x,y+19);ctx.restore();}
 return {cloneForPose,drawSpriteResident,drawLabel,drawBubble};
}
window.GANISASU_RESIDENT_RENDERER={create:createResidentRenderer};
})();
