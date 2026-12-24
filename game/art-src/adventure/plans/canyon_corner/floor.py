# Preview only: the approved Cibola floor (red earth with paler patches), laid the way the game lays corner sheets
# (dual grid: each cell drawn where four tiles meet, corner mask NW1 NE2 SW4 SE8, tile i at column i%4, row i//4).
from PIL import Image
T = 'web/game-art/battle/terrain/'
def sheet(n): return Image.open(T + n + '.png').convert('RGBA')
def fills(n):
    f = Image.open(T + n + '_fill.png').convert('RGBA'); return [f.crop((i*16, 0, i*16+16, 16)) for i in range(f.width // 16)]
PALE = [  # hand-typed patches of the paler earth (P), 20 x 14 tiles
 "....................",
 "....................",
 "....................",
 "....................",
 "....................",
 "..PP............PP..",
 ".PPPP..........PPP..",
 "..PPP...........P...",
 "...P.......PP.......",
 "..........PPPP......",
 "...........PPP...PP.",
 "....PP......P...PPP.",
 "...PPP...........P..",
 "....P...............",
]
def floor(pale=PALE, W=20, H=14):
    base, bf = sheet('red_earth'), fills('red_earth')
    ps, pf = sheet('red_earth_pale'), fills('red_earth_pale')
    im = Image.new('RGBA', (W*16, H*16))
    for y in range(H):
        for x in range(W): im.alpha_composite(bf[(x*7 + y*13 + x*y) % len(bf)], (x*16, y*16))
    P = lambda x, y: pale[min(max(y,0),H-1)][min(max(x,0),W-1)] == 'P'
    cell = Image.new('RGBA', ((W+1)*16, (H+1)*16))
    for cy in range(H+1):
        for cx in range(W+1):
            m = P(cx-1,cy-1)*1 + P(cx,cy-1)*2 + P(cx-1,cy)*4 + P(cx,cy)*8
            if not m: continue
            t = pf[(cx*5 + cy*3) % len(pf)] if m == 15 else ps.crop(((m % 4)*16, (m // 4)*16, (m % 4)*16+16, (m // 4)*16+16))
            cell.alpha_composite(t, (cx*16, cy*16))
    im.alpha_composite(cell.crop((8, 8, 8 + W*16, 8 + H*16)))
    return im
if __name__ == '__main__':
    import sys
    f = floor(); f.save(sys.argv[1]); f.resize((f.width*3, f.height*3), 0).save(sys.argv[1].replace('.png', '_x3.png'))
