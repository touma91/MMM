/* Explicit player reset; never invoked automatically. Keeps the old core and
 * runtime save guards intact, and targets only the two gameplay keys. */
(()=> {
'use strict';
window.resetGame=function resetGame(){
 if(window.__ganisasuResetting)return;
 // Confirm twice in two distinct steps: explicit footer action, then native
 // confirmation. Only this browser's game records are affected.
 const owns=()=>window.GANISASU_SAVE_SESSION?.owns()!==false;
 if(!owns()){location.reload();return;}
 const demo=!!window.GANISASU_ROSTER_DEMO;
 const message=demo?'おためしデータをリセットして、たまごから始める？ 本番のセーブデータには影響しません。':
  'ゲームデータをリセットしますか？\n\n育成中の子、図鑑、広場の住人、建物、ポイント、衣装など、この端末のプレイ記録がすべて消えます。\n元に戻すことはできません。';
 if(!confirm(message))return;
 // Another tab could have become the current save owner while the
 // confirmation was open. Never erase or roll back that newer progress.
 if(!owns()){location.reload();return;}
 window.__ganisasuResetting=true;
 if(demo){
  // Reload an empty disposable trial instead of re-seeding all 13 residents.
  // The roster storage shim still intercepts every game read/write.
  const url=new URL(location.href);url.searchParams.set('resetTrial','1');
  location.replace(url.href);return;
 }
 const box='ganisasu_box_world_v1',fresh=JSON.stringify(defaults());let oldGame,oldBox,changed=false;
 try{
  oldGame=localStorage.getItem(KEY);oldBox=localStorage.getItem(box);
  localStorage.setItem(KEY,fresh);changed=true;
  localStorage.removeItem(box);
  if(!owns()){location.reload();return;}
  if(localStorage.getItem(KEY)!==fresh||localStorage.getItem(box)!==null)throw Error('Reset storage did not verify');
  location.reload();
 }catch(error){
  // Restore both previous records if a write/remove failed partway through.
  // Never clear unrelated origin storage or the BGM preference.
  if(changed&&owns())try{
   if(oldGame===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,oldGame);
   if(oldBox===null)localStorage.removeItem(box);else localStorage.setItem(box,oldBox);
  }catch(rollbackError){console.warn('Reset rollback failed',rollbackError);}
  window.__ganisasuResetting=false;alert('保存データをリセットできなかったよ。もう一度試してね。');
 }
};
})();
