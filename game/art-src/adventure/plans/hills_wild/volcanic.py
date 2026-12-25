# The `volcanic` hill set (Ember springs): pale ash over black columns of rock, a seam still glowing deep in one cleft.
# Typed by hand: every row of every column, which row goes on which line, and the stamps (stones, drifts). The back
# and side edges and the one-tile side ramps are the snow set's typed plans in this set's colours.
#   .  lower ground     ~  the hill's own ground under the light top wash
#   rock, dark to light: 0 1 3 4 5 6 7     W w u  ash: lit, in shade, underside     r e o  the glow, deep in a cleft
import snow
from expand import *
KEY = {'0': '#2e222f', '1': '#2e222f', '3': '#45293f', '4': '#3e3546', '5': '#625565', '6': '#7f708a', '7': '#9babb2',
       'W': '#ab947a', 'w': '#966c6c', 'u': '#694f62', 'r': '#6e2727', 'e': '#b33831', 'o': '#ea4f36'}
WASH = ('#ab947a', 74)
SHADOW = '#2e222f'
SHADOW_S = [150, 136, 122, 108, 96, 82, 66, 50, 34, 20]; SHADOW_S_SOLID = 4
SHADOW_E = [130, 108, 88, 66, 44, 26]; SHADOW_E_SOLID = 2

LIP = lines("""
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
WWWWWWWWwWWWWWWWWWWwWWWWWWWWWWWWWWWWWWWWWwWWWWWWWWWWWwWWWWWWWWWW
WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW
wWWWWWWwwWWWWwWwwWWWWWwwWWWWwWWwwWWwWWwwWWWWWWWwwWWWWWwwwWWwWWWw
uwWWwwuuuwwWwuwuuwwWwuuuwWwwuwwuuwuuwwuuwwWWwwuuuwWWwwuuuwwuwWwu
1uwwu11111uwu1u11uuwu111uwu11uu11u11uu11uuwwuu111uwwu1111uu11wu1""")
# the eight columns, left to right: a b c d the plain rows, j a crack across, k the lit edge under it, s in the lip's
# shade, f the dark foot
A = dict(a='655444431', b='665444331', c='654454331', d='555444331', j='543331111', k='766655431', s='311133110', f='333311110')
B = dict(a='5444331', b='4443331', c='5443311', j='3311111', k='6555431', s='3113110', f='3331110')
C = dict(a='65544310', p='65430rer', q='65430ror', t='6540rer0', u='654430r1', v='654430rr', w='654430r0', x='65443000',
         j='54331110', s='51133100', f='33331100')
D = dict(a='65544331', b='66444331', c='65444431', g='r5444331', j='54331111', k='76665431', s='51133110', f='33331110')
E = dict(a='5443331', b='4444331', c='5443311', j='4331111', k='6554431', s='3111310', f='3333110')
F = dict(a='655444431', b='665444331', c='654443331', j='433111111', k='776654431', s='561133110', f='333331110',
         l='WWWWWw431', m='5uuuuu311', n='411111331')
G = dict(a='65543100', b='65543310', c='65433110', j='54311110', k='76654310', s='51131100', f='33311100')
H = dict(a='65544331', b='65444431', c='66443331', j='53311111', k='76655431', s='51133110', f='33331110')
#            top row's last 10 lines | mid row's 16   | foot row's first 15, then the ground line
BODY = beside(
    column(A, 'sabacajkab' 'dacbaadcjkbacada' 'abjkacbaabdabff'),
    column(B, 'sabcaabacb' 'jkacbabacaabcjka' 'bacabacjkabcaff'),
    column(C, 'saaxwvpqpt' 'uppqvwxxwvpptuqp' 'ppvqwvxxaaaaaff'),
    column(D, 'sbacbabgga' 'cgagabacbjkacgga' 'gagbacabjkabcff'),
    column(E, 'sabcjkabca' 'babcacbaabcajkab' 'cabacbabcaabbff'),
    column(F, 'sacbaabcbl' 'mnabacbcaabajkba' 'cabcjkabacbabff'),
    column(G, 'sababcabjk' 'acbabacabcabacba' 'jkabcabacabacff'),
    column(H, 'sacbabacba' 'abcjkabacbacabca' 'babacabcabjkaff'))
BLOCK = """
  6655  
 766554 
76655431
65544311
54433110
"""
CHIP = """
 665  
766541
655310
543110
"""
DRIFT = """
   wWW    
 wWWWWWw  
wWWWWWWWwu
"""
FOOT = [(5, 42, CHIP), (27, 41, BLOCK), (42, 43, DRIFT), (57, 42, CHIP)]
FACE_TALL = text(put(LIP + BODY + ['0' * 64], FOOT))

# the corners the face turns: west lit, east in shade
P = dict(a='056654431', b='056544431', c='055664331', j='054331111', k='057665531', s='051133110',
         x='.05544331', y='.05433111', z='..0433111')
Q = dict(a='6544331', b='5444331', c='6554331', j='4331111', k='7666531', s='5113110', f='3331110')
END_W = lines("""
0566W~~~~~~~~~~~
0566WW~~~WWWWWWW
05566WWWWWWWWWWW
0566uwWWWwwWWWWw
05665uwwwuuwWwwu
056551uu1111uwu1""") + beside(
    column(P, 'sabacabjka' 'bacabacabjkabaca' 'bacabjkabacaxyz'),
    column(Q, 'sabacjkabc' 'abcabacbajkabcab' 'acjkabcabacabff')) + ['...0000000000000']
END_W_TALL = text(put(END_W, [(9, 42, CHIP)], wrap=False))
R = dict(a='6544431', b='5444331', c='5544331', j='4331111', k='7666531', s='5113110', f='3331110')
S = dict(a='654433110', b='655433110', c='654333110', j='433311110', k='665443110', s='511331110',
         x='54433110.', y='43331110.', z='3331110..')
END_E = lines("""
~~~~~~~~~~~Ww310
WWWWWWW~~~WWw310
WWWWWWWWWWWWw310
wWWWWwwWWWWwu310
uwWWwuuuwwwu3110
1uwwu11uwwu31110""") + beside(
    column(R, 'sabcabacab' 'cajkabacbabcabac' 'babcabjkabcabff'),
    column(S, 'sacbajkbac' 'abacabcabajkbaca' 'abcabacabjkaxyz')) + ['0000000000000...']
END_E_TALL = text(put(END_E, [(3, 41, BLOCK)], wrap=False))

# the stairs: broad steps cut in the black rock, ash trodden pale on the treads, heavy kerb blocks. Eight lines a step.
STEP = lines("""
w7WWWWWwWWWWWWwWWWWw
wWWWwWWWWWWWWWWWwWWw
wWWWWWWWwWWWWWWWWWww
wwWwWWWWWWWwWWWWWwww
66656666666666666666
55455554555455555455
43444344434444344434
11111111111111111111""")
STEP2 = lines("""
wWWWwWWWWWWWWwWWWWWw
wWWWWWWWWwWWWWWWWWww
wwWWWWWWWWWWWWwWWWWw
wWWwWWWWwWWWWWWWWwww
66656666666666666666
55545555455545555545
44344434443443444344
11111111111111111111""")
KERB_W = lines("""
176651
167661
166551
165541
154431
144310
133110
111110""")
KERB_E = lines("""
177651
167661
166541
165541
155431
154331
143311
111111""")
def stairs(a, b, kw, ke, top):
    steps = (a + b) * 3
    k1, k2 = (kw[4:] + kw[:4]) * 6, (ke[4:] + ke[:4]) * 6
    rows = [l + s + r for l, s, r in zip(k1, steps, k2)]
    return top + rows[len(top):47] + [rows[47].replace('1', '0')]
RAMP_S = stairs(STEP, STEP2, KERB_W, KERB_E, lines("""
~~~~~~wWWWWwWWWWWWwWWWWw~~~~~~~~
WWWWWWWWWwWWWWWWWWWWwWWWWWWWWWWW
WWWWWWWWWWWWWwWWWWWWWWWWWWWWWWWW
wWWWWwwWWwWWWWWWWWwWWWWwwWWWwWWw
uwWWwu66666666666666666666uwWWwu
1uwwu1554555545554555554551uwwu1"""))
RAMP_S_TALL = text(RAMP_S)

# one-tile pieces: the tall ones' lip over their foot; the edges and side ramps from the snow plans, in ash and rock
FACE = tiles(short(lines(FACE_TALL)))
FACE_END_W = CORNER_SW = text(short(END_W)); FACE_END_E = CORNER_SE = text(short(END_E))
_ash = lambda t: swap(t, '7iI2ab', 'w653Ww')
INNER_SW, INNER_SE, INNER_NW, INNER_NE = map(_ash, (snow.INNER_SW, snow.INNER_SE, snow.INNER_NW, snow.INNER_NE))
CORNER_NW, CORNER_NE, RIM_N, RIM_W, RIM_E = map(_ash, (snow.CORNER_NW, snow.CORNER_NE, snow.RIM_N, snow.RIM_W, snow.RIM_E))
RAMP_N, RAMP_W, RAMP_E = map(_ash, (snow.RAMP_N, snow.RAMP_W, snow.RAMP_E))
RAMP_S = text(short(RAMP_S))

# the top's own marks: grains of cinder, a few ripples in the ash, a small stone; four tiles
TOP = """
~~~~~~~~~~~~~~~~~~~~~~~~~W~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~WWw~~~~~~~~~~~~~5~~~~~~~~~~~~~~~~~~W~~~~~~~~~~~~wWWw~~~~~~~~~
~~~~~~~~~~~w~~~~~~~~~~~~~~~~wWWWw~~~~~~~~~~~~~~~~~~~~~~wW~~~~5~~
~~~~~~~~~~~~~~~~~~~~~WWw~~~~~~~~~~~~~~~~~wWWWw~~~~~~~~~~~~~~~~~~
~5~~~~~~~wWWw~~~~~~~~~~~~~~~~~~~~~~5~~~~~~~~~~wW~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~Ww~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~w~~~~~~~wWWw~~
~~~~~~~~~~~~~~~~~~w~~~~~~~66~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~W~~~~~~~~~~~~~~~~~~~~6541~~~~~wWWw~~~~~~~~~~~~~~wWWWw~~~~~~~
~~~~~~~~~~~~~~5~~~~~~~~~~5411~~~~~~~~~Ww~~~~~5~~~~~~~~~~~~~~~~~~
~~wWWWw~~~~~~~~~~~wWWw~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~W~~~
~~~~~~~w~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~5~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~W~~~~~~~~wWWWw~~~~~~~~~~~wWw~~~~~~
~~~~~~~~~~wWWw~~~~~~~5~~~~wWw~~~~~w~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~5~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~wWWw~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~5~~~~~w~~~~~~~~~~~~~~5~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
"""
TOP_TINT = tiles([r.rstrip('~').ljust(64, '~') for r in lines(TOP)])[0]
