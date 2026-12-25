import sys
from PIL import Image
D='web/game-art/adventure/cliffs/'; T='web/game-art/battle/terrain/'
out=sys.argv[1]; dst=sys.argv[2]; heights=[3,3,3]  # face rows
face=Image.open(D+'canyon_tall_face.png').convert('RGBA'); top=Image.open(D+'canyon_tall_top.png').convert('RGBA')
shs=Image.open(D+'canyon_tall_shadow_s.png').convert('RGBA'); fl=Image.open(T+'red_earth_fill.png').convert('RGBA')
mo=Image.open(out+'/cave_mouth.png').convert('RGBA')
fog=None
try: fog=Image.open(out+'/cave_mouth_fog.png').convert('RGBA')
except Exception: pass
cue=None
try: cue=Image.open(out+'/cave_mouth_cue.png').convert('RGBA')
except Exception: pass
W,H=12,8
c=Image.new('RGBA',(W*16,H*16))
for y in range(H):
  for x in range(W):
    v=(x*7+y*3)%4; c.alpha_composite(fl.crop((v*16,0,v*16+16,16)),(x*16,y*16))
for x in range(W):
  t=(x*5)%4; c.alpha_composite(top.crop((t*16,0,t*16+16,16)),(x*16,0))
  for r in range(3): c.alpha_composite(face.crop(((x%13)*16,r*16,(x%13)*16+16,r*16+16)),(x*16,16+r*16))
  c.alpha_composite(shs,(x*16,64))
for i,tx in enumerate([1,5,9]):
  c.alpha_composite(mo.crop((i*32,0,i*32+32,32)),(tx*16,32))
  if cue: c.alpha_composite(cue.crop((16,0,32,16)),(tx*16+8,48))
if fog:
  # second copy row with fog frames over look 1
  pass
big=c.resize((c.size[0]*4,c.size[1]*4),Image.NEAREST)
if fog:
  strip=Image.new('RGBA',(4*36*4,36*4),(40,40,40,255))
  for f in range(4):
    cell=c.crop((16,32-2,16+32,32+32+2)).copy()
    cell=Image.new('RGBA',(32,36)); cell.alpha_composite(c.crop((16,30,48,66)),(0,0)); cell.alpha_composite(fog.crop((f*32,0,f*32+32,32)),(0,2))
    strip.alpha_composite(cell.resize((128,144),0),(f*144,0))
  B=Image.new('RGBA',(big.size[0],big.size[1]+150),(40,40,40,255)); B.alpha_composite(big,(0,0)); B.alpha_composite(strip,(0,big.size[1]+6)); big=B
big.save(dst)
