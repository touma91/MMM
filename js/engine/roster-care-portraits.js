/* Preview-only care/lifecycle and portrait bridge. Keep original artwork
 * and pre-existing save records available in non-preview/legacy mode. */
(()=>{
'use strict';
const R=window.GANISASU_ROSTER;
if(!R?.isPreview())return;
for(const e of R.entries){
 const existing=evolutions.find(x=>x.name===e.name);
 if(existing){existing.desc=existing.profile='広場で暮らす仲間。';continue;}
 evolutions.push({name:e.name,face:e.face,desc:'広場で暮らす仲間。',w:{},rosterPending:!e.condition});
}
window.GANISASU_CARE_PORTRAITS=Object.freeze(Object.fromEntries(R.allEntries.map(e=>[e.id,e.portrait])));
const original=window.pixelSprite;
window.pixelSprite=function(kind){
 if(['butchiFinal','takecchiFinal','unillustratedFinal'].includes(kind)&&R.get(s.name)){
  const e=R.get(s.name);return '<img src="'+e.portrait+'" alt="'+e.name+'" class="roster-pet-art">';
 }
 return original.apply(this,arguments);
};
const pet=document.getElementById('pet');
if(pet&&R.get(s.name)&&s.stage===3)delete pet.dataset.spriteKey;
window.render();
const open=window.openResident;
window.openResident=function(id){
 const result=open.apply(this,arguments),resident=s.residents.find(r=>String(r.id)===String(id)),entry=R.get(resident?.name);
 if(entry){const face=document.getElementById('modalFace');if(face){const art=document.createElement('img');art.src=entry.portrait;art.alt=entry.name;art.className='roster-modal-portrait';face.replaceChildren(art);}}
 return result;
};
})();
