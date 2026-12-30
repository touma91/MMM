"""Build small, original-art-derived game portraits and a high-detail atlas.
Source art stays outside repository. Requires Pillow + numpy, source PNGs.
Run from repo, args: front directory (v7), named motion PNG directory.
Each baked sprite has 2x source pixel density vs. the original 32x48 grid.
Source artwork is never composited with another character or another face."""
import argparse,json
from pathlib import Path
from PIL import Image
import numpy as np
NAMES=[('butchi','ぶっち'),('takecchi','たけっち'),('totocchi','ととっち'),('kazukicchi','かずきっち'),('asakacchi','あさかっち'),('ofucchi','おふうっち'),('daicchi','だいっち'),('mayucchi','まゆっち'),('ketsucchi','けつっち'),('tsumugon','つむごん')]
GROUPS={'base':['east-idle','east-walk-a','east-walk-b','seat','eat','mount'],
 'direction':['south-idle','south-walk-a','south-walk-b','north-idle','north-walk-a','north-walk-b'],
 'meal':['meal-reach','meal-extend','meal-bite'],'play':['climb-a','climb-b','slide']}
# 2x detail retained in atlas without changing world size, camera, walk or collision.
RATIO=2
CELL=(80,104)
DEST=Path(__file__).resolve().parents[1]/'js/assets/roster-v7'
def read(p):
 im=Image.open(p).convert('RGBA');a=im.getchannel('A')
 box=a.point(lambda x:255 if x>128 else 0).getbbox()
 if not box:raise ValueError('No artwork: '+str(p))
 return im.crop(box)
def resize(im,h):
 return im.resize((round(im.width*h/im.height),h),Image.Resampling.NEAREST)
def front_src(path,id):
 p=path/(id+'.png')
 if id=='takecchi' and not p.exists():p=path/'たけっち_正面原画.png'
 return p
def breadth(im):
 mask=np.asarray(im.getchannel('A'))>128
 return max(1,int(mask[:max(1,round(im.height*.35)),:].sum(axis=1).max()))
def frame(im,pose,front,child=False):
 # Drawn standing poses use ~42px at original source scale. Sitting is
 # shorter, with hip anchored to the real chair/saddle, not the image edge.
 seated=pose in ('seat','eat','mount','meal-reach','meal-extend','meal-bite','slide')
 h=((25 if seated else 28) if child else (38 if seated else 42))*RATIO
 art=resize(im,h)
 # The generated motion sheets occasionally use a slightly larger head than
 # the approved standing portrait. Rescale the entire silhouette uniformly
 # (never paste/replace head pixels). At most 10% overall shrink avoids
 # conspicuous size changes between directions; all feet stay on the same ground line.
 if pose!='south-idle' and not pose.startswith('climb'):
  target=breadth(resize(front,(28 if child else 42)*RATIO))*1.06
  factor=max(.90,min(1,target/breadth(art)))
  if factor<.999:art=resize(im,round(h*factor))
 if art.width>CELL[0]-4:
  art=art.resize((CELL[0]-4,round(art.height*(CELL[0]-4)/art.width)),Image.Resampling.NEAREST)
 w,h=art.size
 # In seated frames the heel-to-hip offset is kept identical across
 # reach, stretch and bite. Derive the heel X from the actual opaque
 # bottom pixels rather than the variable width of an outstretched arm.
 mask=np.asarray(art.getchannel('A'))>128
 yy,xx=np.where(mask[max(0,h-round(h*.08)):,:])
 heel=float(np.mean(xx)) if len(xx) else w/2
 torso_x=np.where(mask[max(0,round(h*.57)):max(1,round(h*.64)),:])[1]
 torso=float(np.median(torso_x)) if len(torso_x) else w/2
 foot=[round(heel if seated else torso,2),h-1]
 if pose=='slide':hip=[round(torso,2),round(h*.73)]
 elif pose=='mount':hip=[round(max(2,min(w-2,heel-(5 if child else 8))),2),h-(15 if child else 24)]
 elif seated:hip=[round(max(2,min(w-2,heel-(6 if child else 9))),2),h-(15 if child else 24)]
 else:hip=[round(torso,2),round(h*.67)]
 # Bath and ferris cabins use the exact front head crop, excluding clothing.
 head_height=round(h*((.52 if not seated else .60) if child else (.45 if not seated else .51)))
 hx=np.where(mask[:head_height,:])[1]
 left=int(hx.min()) if len(hx) else 0;right=int(hx.max())+1 if len(hx) else w
 return art,{'foot':foot,'hip':hip,'head':[left,0,right-left,head_height],'pixelRatio':RATIO}
def write(front,motion,placeholder):
 DEST.mkdir(parents=True,exist_ok=True)
 sources={}
 for id,name in NAMES:
  a=read(front_src(front,id));sources[id]=a
  if id=='tsumugon':
   art=resize(a,280);portrait=Image.new('RGBA',(max(200,art.width),420));portrait.paste(art,((portrait.width-art.width)//2,420-art.height));portrait.save(DEST/(id+'.png'),optimize=True)
  else:resize(a,420).save(DEST/(id+'.png'),optimize=True)
 assets={}
 for group,poses in GROUPS.items():
  sheet=Image.new('RGBA',(CELL[0]*len(poses),CELL[1]*len(NAMES)))
  defs={}
  for row,(id,name) in enumerate(NAMES):
   entries=[]
   for col,pose in enumerate(poses):
    source=motion/id/(pose+'.png')
    if pose=='south-idle':im=sources[id]
    elif source.exists():im=read(source)
    elif placeholder:im=sources[id]
    else:raise FileNotFoundError(source)
    if id in ('totocchi','tsumugon') and pose=='climb-b' and source.exists():
     # The rear-view outfit is symmetric; alternate the raised reaching arm.
     im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    art,metadata=frame(im,pose,sources[id],child=(id=='tsumugon'))
    x=col*CELL[0]+(CELL[0]-art.width)//2;y=(row+1)*CELL[1]-2-art.height
    sheet.paste(art,(x,y))
    metadata['rect']=[x,y,art.width,art.height];entries.append(metadata)
   defs[name]=entries
  output=group+'.png';sheet.save(DEST/output,optimize=True)
  assets[group]={'png':'./js/assets/roster-v7/'+output,'frames':defs,'version':'tsumugon-46'}
 out=DEST.parent.parent/'engine'/'roster-pose-atlas.js'
 out.write_text('/* Generated from original roster artwork; rerun tools/pack-roster-art.py. */\nwindow.GANISASU_ROSTER_POSES='+json.dumps(assets,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('front',type=Path);p.add_argument('motion',type=Path);p.add_argument('--placeholder',action='store_true');a=p.parse_args();write(a.front,a.motion,a.placeholder)
