"""Author Elsa-inspired ice dress on the canonical 18 Tsumugon motion cells.
Only garment/decor pixels change, with a compact cape inside the old frame.
Head, hands, footwear, pose anchors and every other resident remain original.
"""
import json,math
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
NAME='つむごん'
s=(ROOT/'js/engine/roster-pose-atlas.js').read_text()
atlas=json.loads(s[s.index('{'):s.rindex('}')+1])
s=(ROOT/'js/engine/wardrobe-masks-59.js').read_text()
masks=json.loads(s[s.index('{'):s.rindex('}')+1])
# Each hem measured against the actual authored dress outline, not guessed from feet.
TOPS={'base':[26,26,26,24,24,24],'direction':[26,26,26,25,25,25],'meal':[24,24,24],'play':[24,24,24]}
HEMS={'base':[45,44,44,39,39,39],'direction':[45,44,43,44,42,43],'meal':[40,40,40],'play':[39,40,40]}
def rgba(hex,alpha=255):
 return tuple(int(hex[i:i+2],16) for i in (0,2,4))+(alpha,)
def skin(c):
 r,g,b=map(int,c[:3]);return (r>114 and r-g>34 and g-b>10 and r-b>46) or (r>175 and r-g>28 and r-b>46)
def lerp(a,b,t):return tuple(round(a[i]*(1-t)+b[i]*t) for i in range(3))+(255,)
dark=rgba('183b62');shadow=rgba('246e9e');blue=rgba('4ca9d5');shine=rgba('91d8ed');ice=rgba('d5f2fa')
def make(group,index,im,f):
 a=np.asarray(im).copy();h,w=a.shape[:2];head=f['head'][3];hip=f['hip'];cx=hip[0];hem=HEMS[group][index]
 start=TOPS[group][index];seated=h<=50;rear=(group=='direction' and index>=3) or group=='play' and index<2
 side=group=='base' or group=='meal'
 # Cape is a separate garment layer behind the actual pose. It stays
 # tucked above the seat/arm and never covers the feet.
 cape=Image.new('RGBA',(w,h));p=ImageDraw.Draw(cape)
 top=start+1;bottom=min(h-5,hem+3 if seated else hem+7)
 if side:
  left=round(max(1,cx-10));rt=round(min(w-2,cx+3));lt=round(max(2,cx-5))
  points=[(lt,top),(rt,top+1),(max(1,lt-3),bottom-2),(left,bottom),(max(0,left-1),bottom-3)]
 elif rear:
  left=round(max(1,cx-11));right=round(min(w-2,cx+10));points=[(round(cx-5),top),(round(cx+5),top),(right,bottom-2),(round(cx+6),bottom),(round(cx-6),bottom),(left,bottom-2)]
 else:
  left=round(max(1,cx-11));right=round(min(w-2,cx+11));points=[(round(cx-5),top),(round(cx+5),top),(right,bottom-2),(right-3,bottom),(left+3,bottom),(left,bottom-2)]
 if not (group=='play' and index<2):
  p.polygon(points,fill=rgba('a6e5f3',216),outline=rgba('65b6db',230))
  for xx,yy in [(round(cx-8),bottom-3),(round(cx+8),bottom-5),(round(cx-6),top+7)]:
   if 1<=xx<w-1 and top<yy<bottom and cape.getpixel((xx,yy))[3]:
    p.point((xx,yy),fill=rgba('f5ffff'))
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
     if cape.getpixel((xx+dx,yy+dy))[3]:p.point((xx+dx,yy+dy),fill=rgba('d4f7ff',240))
 # A smooth snow-blue bodice and folded skirt instead of plaid.
 garment=np.zeros((h,w),dtype=bool)
 allowed=set()
 runs=masks[group][NAME][index]
 for j in range(0,len(runs),2):allowed.update(range(runs[j],runs[j]+runs[j+1]))
 nearAllowed=set(allowed)
 for j in allowed:
  xx,yy=j%w,j//w
  for dx,dy in ((-1,0),(1,0),(0,-1),(0,1)):
   if 0<=xx+dx<w and 0<=yy+dy<h:nearAllowed.add((yy+dy)*w+xx+dx)
 for y in range(h):
  for x in range(w):
   r,g,b,alpha=map(int,a[y,x]);c=(r,g,b,alpha)
   if alpha<128 or skin(c):continue
   isSleeve=(y*w+x in nearAllowed and y<head and group=='play' and index<2)
   if not (isSleeve or (start<=y<=hem)):continue
   # Do not recolor the dark hair fringe on the collar boundary.
   l=(r*299+g*587+b*114)/1000
   if y<head and not isSleeve:
    # The center neck/shoulders belong to the gown; preserve the dark
    # hair tips at either edge of the head rather than recoloring them.
    if y<start+2 and (abs(x-cx)>5 or l<74):continue
    if l<57 and abs(x-cx)>6:continue
    if l<45 and y<start+2:continue
   # The original black contour at hands/knees is retained, while the
   # dress outline gets the dark blue ink used for the new textile.
   if l<46:
    if any(0<=y+dy<h and 0<=x+dx<w and skin(tuple(a[y+dy,x+dx])) for dx,dy in [(0,1),(0,-1),(1,0),(-1,0)]):continue
    col=dark
   else:
    bodice=y<hip[1]+1
    sleeve=bodice and (abs(x-cx)>=4.7 or isSleeve)
    # Reduce plaid into broad, stable pixel clusters and soft seam shading.
    blend=max(0,min(1,(l-68)/165))*.12
    edge=max(0,min(1,1-abs(x-cx)/10))
    if sleeve:col=lerp(shine,ice,min(1,.25+blend+edge*.20))
    elif bodice:col=lerp(shadow,shine,min(1,.24+blend+edge*.28))
    else:
     fold=.15 if (x-int(cx))%6 in (0,1) else 0
     col=lerp(shadow,shine,min(1,.24+blend+edge*.34+fold+(y-hip[1])*.012))
    if rear and abs(x-cx)<=5 and y>=top+3:col=lerp(blue,ice,.58+blend*.35)
    if y==round(hip[1]-1) and abs(x-cx)<=5 and not sleeve:col=rgba('c1eef6')
   a[y,x]=col;garment[y,x]=True
 # The cape is behind the real character. Long gown extension on standing
 # poses only, near the thighs (not the shoes); seated poses keep the bend.
 body=Image.fromarray(a,'RGBA').copy()
 if not seated and group in ('direction','base'):
  layer=Image.new('RGBA',(w,h));q=ImageDraw.Draw(layer)
  row=min(hem-1,h-1);xs=[x for x in range(w) if garment[row,x]]
  if xs:
   l,r=min(xs)+1,max(xs)-1
   idle=(group=='direction' and index in (0,3)) or (group=='base' and index==0)
   bottom=min(h-5 if idle else h-8,hem+(5 if idle else 3))
   if r>l+3:
    # Draw the front of the gown over the top of the socks, above the shoes.
    q.polygon([(l,row),(r,row),(min(w-2,r+1),bottom),(max(1,l-1),bottom)],fill=rgba('4fafd9'),outline=dark)
    q.line([(l+2,row+1),(l+1,bottom-1)],fill=shine,width=1)
    q.line([(r-2,row+1),(r-1,bottom-1)],fill=rgba('398bbb'),width=1)
    body.alpha_composite(layer)
 # A sheer ice-blue neckline: just the fabric immediately below the
 # head, never the skin, hair or mouth.
 if not rear and group=='direction' and index<=2:
  for yy in range(start+1,min(start+4,h)):
   for xx in range(max(0,round(cx)-4),min(w,round(cx)+5)):
    if garment[yy,xx] and abs(xx-cx)<=max(1,5-(yy-start))*1.2:body.putpixel((xx,yy),rgba('c9edf7'))
 # Tiny ice crystal embellishments placed only inside the real clothing.
 points=body.load()
 for xx,yy in [(round(cx),head+5),(round(cx-2),min(hem-3,round(hip[1]+4)))]:
  if 1<=xx<w-1 and 1<=yy<h-1 and garment[yy,xx]:
   points[xx,yy]=rgba('ecffff')
   for dx,dy in ((0,1),(0,-1),(1,0),(-1,0)):
    if garment[yy+dy,xx+dx]:points[xx+dx,yy+dy]=rgba('b4e8f5')
 # Front hem's silver stitching creates a recognizable winter costume.
 for xx in range(w):
  if hem-1>=0 and garment[hem-1,xx] and (xx-int(cx))%3==0 and not skin(tuple(a[hem-1,xx])):points[xx,hem-1]=rgba('b8e9f4')
 cape.alpha_composite(body)
 # Absolute protect all visible head pixels (except raised masked sleeves).
 out=np.asarray(cape).copy()
 for y in range(start):
  for x in range(w):
   if not (group=='play' and index<2 and garment[y,x]):out[y,x]=np.asarray(im)[y,x]
 return Image.fromarray(out,'RGBA')
frames={};review=[]
for group,v in atlas.items():
 source=Image.open(ROOT/v['png'][2:]).convert('RGBA');frames[group]=[]
 for i,f in enumerate(v['frames'][NAME]):
  x,y,w,h=f['rect'];im=source.crop((x,y,x+w,y+h));new=make(group,i,im,f)
  old=np.asarray(im).reshape(-1,4);changed=np.asarray(new).reshape(-1,4)
  delta=[[idx,int.from_bytes(bytes(px),'big')] for idx,px in enumerate(changed) if not np.array_equal(old[idx],px)]
  assert delta and new.size==im.size
  frames[group].append({'w':w,'h':h,'pixels':delta});review.append((group,i,im,new))
out=ROOT/'js/engine/ice-costume-11.js'
out.write_text('/* Hand-authored pixel garment and cape delta, original pose anchors preserved. */\nwindow.GANISASU_ICE_COSTUME='+json.dumps(frames,separators=(',',':'))+';\n')
# Visual proof: actual original and costume cells, 5x nearest-neighbor.
sheet=Image.new('RGB',(6*190,6*178),'#f8f0dc');dr=ImageDraw.Draw(sheet)
for j,(g,i,old,new) in enumerate(review):
 col=j%6;row=j//6;xx=col*190;yy=row*356;dr.text((xx+4,yy+4),f'{g} {i}',fill='#3e3530')
 for k,im in enumerate([old,new]):
  im=im.resize((im.width*3,im.height*3),Image.Resampling.NEAREST);sheet.paste(im,(xx+(190-im.width)//2,yy+173+k*178-im.height),im)
sheet.save('/tmp/ice-costume-review.png')
print(out,len(out.read_bytes()),'18 frames')
