/* GANISASU TOWN — world object rendering module */
(()=>{
'use strict';
function createObjectRenderer({images,world,buildingMeta,seeded}){
function drawLot(ctx,o){
 const l=o.lot,occupied=world.builtBuildings.some(b=>b.lotId===l.id);
 ctx.save();
 if(!world.expansionUnlocked){ctx.fillStyle='rgba(67,91,53,.58)';ctx.beginPath();ctx.roundRect(l.rect.x,l.rect.y,l.rect.w,l.rect.h,11);ctx.fill();ctx.strokeStyle='rgba(247,233,204,.75)';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff3d7';ctx.textAlign='center';ctx.font='bold 16px sans-serif';ctx.fillText('🔒',l.x,l.y+5);ctx.restore();return;}ctx.fillStyle='#9b8059';ctx.beginPath();ctx.roundRect(l.rect.x,l.rect.y,l.rect.w,l.rect.h,11);ctx.fill();
 ctx.fillStyle='#7aaf67';ctx.beginPath();ctx.roundRect(l.rect.x+5,l.rect.y+5,l.rect.w-10,l.rect.h-10,9);ctx.fill();
 ctx.fillStyle='#97c879';for(let i=0;i<45;i++){const x=l.rect.x+12+seeded(i+l.x)* (l.rect.w-24),y=l.rect.y+12+seeded(i+l.y)* (l.rect.h-24);ctx.fillRect(x,y,2,2);}
 ctx.strokeStyle='#ead7ad';ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.strokeRect(l.rect.x+8,l.rect.y+8,l.rect.w-16,l.rect.h-16);ctx.setLineDash([]);
 if(!occupied){ctx.fillStyle='rgba(255,248,228,.94)';ctx.beginPath();ctx.roundRect(l.x-19,l.y-15,38,35,9);ctx.fill();ctx.fillStyle='#70543b';ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.fillText('+',l.x,l.y+12);}
 ctx.restore();
}
function drawBuilt(ctx,o){
 const b=o.data,d=buildingMeta[b.type];if(!d)return;
 const asset=b.type==='architectOffice'?'architectOffice':b.type==='sportsClub'?'sportsClub':null,im=asset?images[asset]:null;
 if(im){ctx.imageSmoothingEnabled=false;ctx.drawImage(im,o.x,o.y,o.w,o.h);return;}
 // Detailed procedural facade for future buildables, still registered as an independent object.
 const x=b.x,y=b.y;ctx.save();ctx.translate(x,y);
 ctx.fillStyle='rgba(50,42,27,.18)';ctx.beginPath();ctx.ellipse(0,26,76,19,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=b.type==='flowerShop'?'#efc5be':b.type==='library'?'#d5c59e':'#c7d2e6';ctx.fillRect(-58,-76,116,84);
 ctx.fillStyle='#5c4d42';ctx.fillRect(-62,-83,124,9);ctx.fillRect(-62,4,124,8);
 ctx.fillStyle=b.type==='flowerShop'?'#a75c69':'#596f8a';ctx.beginPath();ctx.moveTo(-70,-78);ctx.lineTo(0,-123);ctx.lineTo(70,-78);ctx.closePath();ctx.fill();
 ctx.fillStyle='#f4dfad';ctx.fillRect(-43,-61,28,29);ctx.fillRect(15,-61,28,29);ctx.fillStyle='#714d38';ctx.fillRect(-9,-50,20,58);
 ctx.fillStyle='#fff2d4';ctx.fillRect(-48,-105,96,18);ctx.fillStyle='#614b38';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(d.name,0,-92,90);
 ctx.restore();
}
 return {drawLot,drawBuilt,drawObject,drawObjectBand};
}
window.GANISASU_OBJECT_RENDERER={create:createObjectRenderer};
})();
