/* Keep an active hybrid care save on the compatible development engine.
 * An old bookmark without the preview query would otherwise allow legacy
 * care actions to invalidate the time/care counters in the shared save. */
(()=>{
'use strict';
try{
 const url=new URL(location.href);
 if(url.searchParams.get('boxworld')==='preview')return;
 const s=JSON.parse(localStorage.getItem('uchino_minna_tchi_v01')||'null'),g=s?.growth;
 if(g?.version!==1||g.phase!==s.stage||g.total!==s.care||
    !Number.isFinite(g.stageAt)||!Number.isFinite(g.lastAt)||!g.values||!g.lastCare)return;
 // Update the URL before any game modules read it. Unlike a redirect, this
 // cannot leave a second copy of the game running during navigation.
 url.searchParams.set('boxworld','preview');
 history.replaceState(history.state,'',url.href);
}catch(error){
 // Storage may be disabled; leave the ordinary legacy startup intact.
}
})();
