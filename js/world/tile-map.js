/* GANISASU TOWN — logical tile map
 * Terrain is authored as cells, never as a flattened background illustration.
 * Render caches are disposable; tile IDs and per-cell variation remain the source of truth.
 */
(()=>{'use strict';
function createTileMap({width,height,tileSize=40,seeded}){
 const cols=Math.ceil(width/tileSize),rows=Math.ceil(height/tileSize);
 const cells=new Uint8Array(cols*rows);
 const variation=new Uint8Array(cols*rows);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const i=y*cols+x;
  cells[i]=0; // grass; paved paths and objects are independent layers.
  variation[i]=Math.floor(seeded(i+4401)*4);
 }
 function get(x,y){if(x<0||y<0||x>=cols||y>=rows)return null;return cells[y*cols+x];}
 function set(x,y,tileId){if(x<0||y<0||x>=cols||y>=rows)return false;cells[y*cols+x]=tileId;return true;}
 function getVariation(x,y){if(x<0||y<0||x>=cols||y>=rows)return 0;return variation[y*cols+x];}
 return {width,height,tileSize,cols,rows,cells,variation,get,set,getVariation};
}
window.GANISASU_TILE_MAP={create:createTileMap};
})();