"""The shirt fabrics on the game's 68 colours, as the art session drew them (parts/tools/fabrics.py, 2026-12-28; copied as
they are, without the emblem way of placing the argyle, which the approved sheets do not use). The ids are ITEMS.shirt's.
A fabric is a pattern, pat(u, v) -> a key, and for each key three colours, [dark, middle, light]. u runs along the body
from the neck line to the hem, v from the back down, both in pixels. tools/game_art/shirts.py writes them for the game
(web/js/game/cloth.js); a new fabric is one more line here."""
H=lambda s:tuple(int(s[i:i+2],16) for i in (0,2,4))
RAMP=dict(lemon=['f9c22b','fbff86','fbff86'],hi=['fdcbb0','ffffff','ffffff'],lilac=['905ea9','a884f3','eaaded'],spot=['2e222f','2e222f','4c3e24'],ice=['4d9be6','8fd3ff','8fd3ff'],red=['6e2727','ae2334','e83b3b'],cream=['fca790','fdcbb0','ffffff'],blue=['484a77','4d65b4','4d9be6'],sky=['4d65b4','4d9be6','8fd3ff'],
 teal=['0b5e65','0b8a8f','0eaf9b'],mint=['0eaf9b','30e1b9','8ff8e2'],navy=['2e222f','323353','484a77'],purple=['6b3e75','905ea9','a884f3'],
 plum=['45293f','6b3e75','905ea9'],pink=['c32454','f04f78','ed8099'],rose=['cf657f','ed8099','eaaded'],yellow=['f79617','f9c22b','fbff86'],
 gold=['cd683d','f79617','f9c22b'],orange=['9e4539','cd683d','e6904e'],amber=['e6904e','fbb954','f9c22b'],green=['165a4c','239063','1ebc73'],
 lime=['1ebc73','91db69','cddf6c'],brown=['4c3e24','855341','d4ac6a'],tan=['855341','d4ac6a','fdcbb0'],white=['9babb2','c7dcd0','ffffff'],
 black=['2e222f','313638','3e3546'],night=['323353','484a77','484a77'],blush=['ed8099','eaaded','ffffff'],bark=['2e222f','4c3e24','855341'],dark=['2e222f','3e3546','625565'])
def tile(rows,key):
    """rows: list of strings, one char per pixel; key: char -> ramp name. Repeats in both directions."""
    h=len(rows); w=len(rows[0]); assert all(len(r)==w for r in rows),rows
    return (lambda u,v:rows[int(v)%h][int(u)%w]),{c:[H(x) for x in RAMP[n]] for c,n in key.items()}
def make(i,title,pat,ramps,ground,trim=None):
    g=ramps[ground]; return dict(name=i,title=title,pat=pat,ramps=ramps,solid=g,trim=[H(x) for x in RAMP[trim]] if trim else [g[0],g[2],g[2]])
def _honey(u,v):
    # six-sided cells 6 px wide with peaked tops (upright sides, two-row slants): dark lines, one cell in five filled lighter
    x,y=int(u)%6,int(v)%10
    if ('o.....','o.....','o.....','.o...o','..o.o.','...o..','...o..','...o..','..o.o.','.o...o')[y][x]=='o': return 'o'
    best=None
    for cx,cy,k in ((3,1,0),(-3,1,0),(9,1,0),(0,6,1),(6,6,1),(3,11,0),(-3,11,0),(9,11,0),(0,-4,1),(6,-4,1)):
        d=(x-cx)**2+(y-cy)**2
        if best is None or d<best[0]: best=(d,(int(u)-x+cx)//6,(int(v)-y+cy)//10,k)
    return 'l' if (best[1]*3+best[2]*2+best[3])%5==0 else 'y'
def _argyle(u,v):
    # light diamonds 7 px wide on blue, one thin gold line running through their middles
    x,y=int(u)%8,int(v)%8
    if (int(u)-int(v))%8==0: return 'g'
    return 's' if abs(x-4)+abs(y-4)<=3 else 'b'
def _camo(u,v):
    # three tones in large soft patches on a 16 px repeat; no splashes
    x,y=u%16,v%16
    def near(cx,cy,rx,ry):
        dx=min(abs(x-cx),16-abs(x-cx)); dy=min(abs(y-cy),16-abs(y-cy)); return (dx/rx)**2+(dy/ry)**2<=1
    if near(4,4,4.2,3) or near(12,12,3.4,4): return 'd'
    if near(12,3,3,2.4) or near(4,12,3.6,2.6): return 'l'
    return 'p'
def _leo():
    # four open rings on a 12 px repeat: two of 5 px, two of 4 px, each open on a different side
    g=[['t']*12 for _ in range(12)]
    def put(rows,x0,y0):
        for y,r in enumerate(rows):
            for x,c in enumerate(r):
                if c!='.': g[(y0+y)%12][(x0+x)%12]=c
    put(['.bbb.','boo.b','boo..','booob','.bbb.'],0,0); put(['.bb.','b.ob','boob','.bb.'],7,1)
    put(['.bb..','..oob','b.oob','booob','.bbb.'],6,6); put(['.bb.','boob','boo.','.bb.'],1,7)
    return [''.join(r) for r in g]
def _f():
    F={}
    def T(i,title,rows,key,ground,trim=None): p,r=tile(rows,key); F[i]=make(i,title,p,r,ground,trim)
    def P(i,title,fn,key,ground,trim=None): F[i]=make(i,title,fn,{c:[H(x) for x in RAMP[n]] for c,n in key.items()},ground,trim)
    P('striped','Striped shirt',lambda u,v:'pppnmmmn'[int(u)%8],dict(p='pink',m='mint',n='navy'),'n','pink')   # the game's own colours: pink and turquoise bands on navy (was red and cream)
    P('plain','Plain shirt',lambda u,v:'t',dict(t='teal'),'t','mint')
    T('dotted','Dotted shirt',['pppppp','pmmppp','pmmppp','pppppp','ppppmm','ppppmm'],dict(p='purple',m='mint'),'p')
    P('checked','Checked shirt',lambda u,v:'abc'[(int(u//4)%2)+(int(v//4)%2)],dict(a='ice',b='sky',c='blue'),'b','ice')   # the approved light and mid blue (fit.py checks); navy squares read as black
    T('star','Star shirt',['nnnnnnnn','nnynnnnn','nyyynnnn','nnynnnnn','nnnnnnnn','nnnnnnkn','nnnnnkkk','nnnnnnkn'],dict(n='night',y='yellow',k='pink'),'n','yellow')   # yellow and pink stars, as in the game
    T('hearts','Hearts shirt',['oooooooo','orrorroo','orrrrroo','oorrrooo','ooorooor','roooooor','rrooooor','rooooooo'],dict(o='blush',r='pink'),'o','pink')   # hot pink hearts on light pink, as in the game
    P('zigzag','Zigzag sweater',lambda u,v:'pyt'[int((v+abs((u%8)-4))//3)%3],dict(p='purple',y='yellow',t='teal'),'p','yellow')
    T('floral','Floral shirt',['tttttttt','ttkktttt','tkyykttt','tkyykttt','ttkktttt','tttttttk','ttttttky','tttttttk'],dict(t='teal',k='pink',y='yellow'),'t','pink')   # pink flowers on teal, as in the game
    T('galaxy','Galaxy shirt',['nnnnnnnnnn','nnwnnnppnn','nnnnnppppn','nnnnpprppn','nnnnnpppnn','nwnnnnnnnn','nnnnnnnnwn','nppnnnnnnn','pprpnnwnnn','nppnnnnnnn'],dict(n='night',w='white',p='purple',r='rose'),'n','purple')
    P('argyle','Argyle sweater',_argyle,dict(b='blue',s='ice',g='gold'),'b','gold')
    P('camo','Camo shirt',_camo,dict(p='purple',d='plum',l='lilac'),'p','plum')
    T('leopard','Leopard print',_leo(),dict(t='tan',b='spot',o='orange'),'t','bark')
    T('cherries','Cherry print',['cccccccccc','ccccggcccc','cccgccgccc','ccgccccgcc','chrrcchrrc','crrrccrrrc','crrrccrrrc','cccccccccc','cccccccccc'],dict(c='cream',g='green',r='red',h='hi'),'c','red')
    T('confetti','Confetti shirt',['nnnnnnnnnnnn','nyynnnnnnnnn','nyynnnnnnnnn','nnnnnnnmmmnn','nnnnnnnnnnnn','nnnnnnnnnnnn','nnnsnnnnnnnn','nnnsnnnnnnnn','nnnsnnnnkknn','nnnnnnnnkknn','nnnnnnnnnnnn','nnnnnnnnnnnn'],dict(n='night',y='yellow',m='mint',k='pink',s='sky'),'n','pink')
    T('sprinkles','Sprinkles shirt',['pppppppppppp','ppppppppyppp','pwwwpppypppp','ppppppyppppp','pppppppppppp','pppppppppppp','ppppmppppppp','ppppmpppbppp','ppppmppppbpp','ppppppppppbp','pppppppppppp','pppppppppppp'],dict(p='pink',w='hi',y='yellow',m='mint',b='sky'),'p','white')
    P('honeycomb','Honeycomb shirt',_honey,dict(y='gold',o='brown',l='lemon'),'y','brown')
    T('cow','Cow spots',['wwwwwwwwwwww','wwkkkwwwwwww','wkkkkkwwwwww','wkkkkkkwwwkk','wwkkkkwwwkkk','wwwkkwwwwwkk','wwwwwwwwwwww','wwwwwwkkwwww','kwwwwkkkkwww','kkwwwkkkkkww','kwwwwwkkkwww','wwwwwwwwwwww'],dict(w='white',k='black'),'w','black')
    T('circuit','Circuit shirt',['dddddddd','dmmmmmdd','dmdddmdd','dmdddmmm','dmmddddd','dddddmmd','mmmddmmd','dddddddd'],dict(d='black',m='mint'),'d','mint')
    return F
FABRICS=_f()
ORDER=['striped','plain','dotted','checked','star','hearts','zigzag','floral','galaxy','argyle','camo','leopard','cherries','confetti','sprinkles','honeycomb','cow','circuit']
def fabric(i): return FABRICS[i]
