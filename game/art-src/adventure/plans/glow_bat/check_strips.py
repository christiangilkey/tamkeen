from PIL import Image
import sys
names=['idle','move','warn','attack','hurt','leave']
O=(0x2e,0x22,0x2f)
soft={(0xc7,0xdc,0xd0),(0x9b,0xab,0xb2),(0x7f,0x70,0x8a),(0xa8,0x84,0xf3),(0xea,0xad,0xed),(0x8f,0xf8,0xe2),(0x30,0xe1,0xb9)}
d=sys.argv[1] if len(sys.argv)>1 else 'strips'
for n in names:
  s=Image.open('%s/%s.png'%(d,n)).convert('RGBA')
  for i in range(s.width//32):
    f=s.crop((i*32,0,i*32+32,32)); P=lambda x,y: f.getpixel((x,y)) if 0<=x<32 and 0<=y<32 else (0,0,0,0)
    gaps=[(x,y) for y in range(32) for x in range(32) if P(x,y)[3] and P(x,y)[:3]!=O and P(x,y)[:3] not in soft and any(P(x+dx,y+dy)[3]==0 for dx,dy in((1,0),(-1,0),(0,1),(0,-1)))]
    cl=[(x,y) for y in range(31) for x in range(31) if all(P(a,b)[3] and P(a,b)[:3]==O for a,b in((x,y),(x+1,y),(x,y+1),(x+1,y+1)))]
    if gaps or cl: print(n,i,'gaps',gaps[:6],'clumps',cl[:4])
print('checked')
