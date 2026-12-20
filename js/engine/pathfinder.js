/* GANISASU BOX WORLD — A* grid pathfinder */
(()=>{
'use strict';
class MinHeap{
 constructor(){this.items=[];}
 push(v){const a=this.items;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}
 pop(){const a=this.items;if(!a.length)return null;const first=a[0],last=a.pop();if(a.length){let i=0;while(true){let l=i*2+1,r=l+1,m=i;if(l<a.length&&a[l].f<a[m].f)m=l;if(r<a.length&&a[r].f<a[m].f)m=r;if(m===i)break;a[i]=a[m];i=m;}a[i]=last;}return first;}
 get length(){return this.items.length;}
}
function create(options={}){
 const cellSize=options.cellSize||20;
 function find(grid,startX,startY,targetX,targetY,blocked=()=>false){
  const {cols,rows,grid:cells}=grid,clamp=(v,max)=>Math.max(0,Math.min(max-1,Math.floor(v/cellSize)));
  const sx=clamp(startX,cols),sy=clamp(startY,rows),tx=clamp(targetX,cols),ty=clamp(targetY,rows);
  function nearest(x,y,radius){
   if(!cells[y*cols+x]&&!blocked(x*cellSize+cellSize/2,y*cellSize+cellSize/2))return {x,y};
   for(let r=1;r<=radius;r++)for(let yy=y-r;yy<=y+r;yy++)for(let xx=x-r;xx<=x+r;xx++){
    if(xx<0||yy<0||xx>=cols||yy>=rows||Math.max(Math.abs(xx-x),Math.abs(yy-y))!==r)continue;
    if(!cells[yy*cols+xx]&&!blocked(xx*cellSize+cellSize/2,yy*cellSize+cellSize/2))return {x:xx,y:yy};
   }
   return null;
  }
  const start=nearest(sx,sy,14),goal=nearest(tx,ty,6);if(!start||!goal)return null;
  if(start.x===goal.x&&start.y===goal.y)return [];
  const total=cols*rows,index=(x,y)=>y*cols+x,from=index(start.x,start.y),to=index(goal.x,goal.y);
  const costs=new Float64Array(total);costs.fill(Infinity);costs[from]=0;
  const parents=new Int32Array(total);parents.fill(-1);const closed=new Uint8Array(total),open=new MinHeap();
  const heuristic=(x,y)=>{const dx=Math.abs(x-goal.x),dy=Math.abs(y-goal.y);return 10*Math.max(dx,dy)+4*Math.min(dx,dy);};
  open.push({x:start.x,y:start.y,id:from,f:heuristic(start.x,start.y)});
  const dirs=[[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]];
  let steps=0,found=false;
  while(open.length&&steps++<total*2){
   const current=open.pop();if(closed[current.id])continue;closed[current.id]=1;if(current.id===to){found=true;break;}
   for(const [dx,dy,cost] of dirs){
    const x=current.x+dx,y=current.y+dy;if(x<0||y<0||x>=cols||y>=rows)continue;
    const id=index(x,y);if(cells[id]||closed[id])continue;
    if(dx&&dy&&(cells[index(current.x+dx,current.y)]||cells[index(current.x,current.y+dy)]))continue;
    const px=x*cellSize+cellSize/2,py=y*cellSize+cellSize/2;if(blocked(px,py))continue;
    const g=costs[current.id]+cost;if(g<costs[id]){costs[id]=g;parents[id]=current.id;open.push({x,y,id,f:g+heuristic(x,y)});}
   }
  }
  if(!found)return null;
  const path=[];let cursor=to;
  while(cursor!==from&&cursor>=0){const x=cursor%cols,y=Math.floor(cursor/cols);path.unshift({x:x*cellSize+cellSize/2,y:y*cellSize+cellSize/2});cursor=parents[cursor];if(path.length>total)return null;}
  return path;
 }
 return {find};
}
window.GANISASU_BOX_PATHFINDER={create};
})();