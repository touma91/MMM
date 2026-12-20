/* GANISASU TOWN — navigation module (grid lookup + A* pathfinding) */
(()=>{
'use strict';
function createNavigation(options){
 const {cell,cols,rows,getGrid,getRoadGrid,buildGrid,getResidents,clamp}=options;
 function ensureGrid(){if(!getGrid())buildGrid();}
 function cellId(x,y){return y*cols+x;}
 function nearestFreeCell(x,y,maxRing=12){
  ensureGrid();
  const grid=getGrid();
  const gx=clamp(Math.floor(x/cell),0,cols-1),gy=clamp(Math.floor(y/cell),0,rows-1);
  if(!grid[gy*cols+gx])return {x:gx,y:gy};
  for(let r=1;r<=maxRing;r++)for(let yy=gy-r;yy<=gy+r;yy++)for(let xx=gx-r;xx<=gx+r;xx++){
   if(xx<0||yy<0||xx>=cols||yy>=rows||Math.max(Math.abs(xx-gx),Math.abs(yy-gy))!==r)continue;
   if(!grid[yy*cols+xx])return {x:xx,y:yy};
  }
  return null;
 }
 class MinHeap{
  constructor(){this.a=[];}
  push(v){const a=this.a;a.push(v);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}
  pop(){const a=this.a;if(!a.length)return null;const root=a[0],last=a.pop();if(a.length){let i=0;while(true){let l=i*2+1,r=l+1,m=i;if(l<a.length&&a[l].f<a[m].f)m=l;if(r<a.length&&a[r].f<a[m].f)m=r;if(m===i)break;a[i]=a[m];i=m;}a[i]=last;}return root;}
  get length(){return this.a.length;}
 }
 function findPath(startX,startY,targetX,targetY,ignoreResident=null){
  ensureGrid();
  const grid=getGrid(),roadGrid=getRoadGrid();
  const st=nearestFreeCell(startX,startY,14),goal=nearestFreeCell(targetX,targetY,4);
  if(!st||!goal)return null;
  if(st.x===goal.x&&st.y===goal.y)return [];
  const start=cellId(st.x,st.y),end=cellId(goal.x,goal.y),g=new Float32Array(cols*rows);g.fill(Infinity);g[start]=0;
  const came=new Int32Array(cols*rows);came.fill(-1);const closed=new Uint8Array(cols*rows);const open=new MinHeap();
  const h=(x,y)=>{const dx=Math.abs(x-goal.x),dy=Math.abs(y-goal.y);return 10*Math.max(dx,dy)+4*Math.min(dx,dy);};
  const crowd=(getResidents()||[]).filter(r=>r!==ignoreResident&&!r.ai?.inside&&r.ai?.mode!=='queue').map(r=>({x:r.wx,y:r.wy,mode:r.ai?.mode}));
  open.push({id:start,x:st.x,y:st.y,f:h(st.x,st.y)});
  const dirs=[[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]];
  let loops=0,found=false;
  while(open.length&&loops++<cols*rows*2){
   const cur=open.pop();if(closed[cur.id])continue;closed[cur.id]=1;if(cur.id===end){found=true;break;}
   for(const [dx,dy,cost] of dirs){
    const nx=cur.x+dx,ny=cur.y+dy;if(nx<0||ny<0||nx>=cols||ny>=rows)continue;
    const ni=cellId(nx,ny);if(grid[ni]||closed[ni])continue;
    if(dx&&dy&&(grid[cellId(cur.x+dx,cur.y)]||grid[cellId(cur.x,cur.y+dy)]))continue;
    const px=nx*cell+cell/2,py=ny*cell+cell/2;let crowdPenalty=0;
    for(const other of crowd){const d=Math.hypot(px-other.x,py-other.y);if(d<27)crowdPenalty+=other.mode==='walk'?10:24;}
    // Preserve the original preference for visible paths without forbidding lawn crossings.
    const pathPenalty=roadGrid?(roadGrid[ni]?0:3.2):0;
    const ng=g[cur.id]+cost+crowdPenalty+pathPenalty;
    if(ng<g[ni]){g[ni]=ng;came[ni]=cur.id;open.push({id:ni,x:nx,y:ny,f:ng+h(nx,ny)});}
   }
  }
  if(!found)return null;
  const out=[];let cur=end;while(cur!==start&&cur>=0){const x=cur%cols,y=Math.floor(cur/cols);out.unshift({x:x*cell+cell/2,y:y*cell+cell/2});cur=came[cur];if(out.length>cols*rows)return null;}
  return out;
 }
 return {nearestFreeCell,cellId,findPath};
}
window.GANISASU_NAVIGATION={create:createNavigation};
})();
