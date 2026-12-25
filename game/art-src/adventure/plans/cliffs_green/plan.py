# The colours of the hill and cliff tile sets `willow`, `meadow` and `shore` (brief: adventure-verticality-art-brief.md,
# sections 7 and 10). The pictures themselves are typed by hand, one letter a pixel, in <set>.txt and edges.txt;
# paint.py only turns letters into colours. The one thing not typed is willow's top ground ('*'): see `topmap`.
#
# Letters:
#   .  see-through (the lower ground shows)          *  the top's own ground
#   0-7  the set's earth or rock ramp: 0 the outline, 1 deep, 2 shade (willow: the body), ... 5 lit, 6 brightest
#   g G L l  the grass or sand at the edge: dark underside, body, lit, brightest tip     e f  beach grass: lit, dark
#   A B C  root, stone or driftwood step: lit, body, shade     s  the baked corner shadow (#2e222f at 40%)
#   a b c S  loose stone, lightest first             p q h d  the ramp's trodden ground: body, grain, lit, step shadow
#   m k n o u  the typed top ground: body, fleck, darker, lit, tip
SETS = {
    'willow': dict(
        # the original dirt tile's own browns (terrain.py DIRT; not in Resurrect 64, which has no brown between
        # #4c3e24 and the reds). `ramp_r64` is the same drawing inside the palette: swap the two to change it.
        ramp=['#24161e', '#3a2228', '#6c4232', '#52302c', '#52302c', '#88583c', '#a4724a', '#bf8f5e'],
        ramp_r64=['#2e222f', '#45293f', '#4c3e24', '#4c3e24', '#676633', '#966c6c', '#ab947a', '#ab947a'],
        grass=dict(g='#165a4c', G='#239063', L='#1ebc73', l='#91db69'),
        root=dict(A='#ab947a', B='#966c6c', C='#625565'),
        stone=dict(a='#c7dcd0', b='#9babb2', c='#7f708a', S='#625565'),
        path=dict(p='#ab947a', q='#966c6c', h='#b2ba90', d='#4c3e24'),
        fill='moss_grass_fill.png',
        # the level's own moss, a step lighter: the high ground catches the light
        topmap={'#165a4c': '#239063', '#374e4a': '#165a4c', '#239063': '#165a4c', '#547e64': '#374e4a',
                '#313638': '#374e4a', '#676633': '#676633', '#1ebc73': '#1ebc73', '#4c3e24': '#676633',
                '#a2a947': '#a2a947', '#8ff8e2': '#8ff8e2'},
    ),
    'meadow': dict(
        ramp=['#2e222f', '#3e3546', '#625565', '#694f62', '#7f708a', '#9babb2', '#c7dcd0', '#ffffff'], grain=True,
        grass=dict(g='#165a4c', G='#547e64', L='#92a984', l='#b2ba90'),
        root=dict(A='#9babb2', B='#7f708a', C='#625565'),
        stone=dict(a='#c7dcd0', b='#9babb2', c='#7f708a', S='#625565'),
        path=dict(p='#ab947a', q='#966c6c', h='#b2ba90', d='#3e3546'),
        top=dict(m='#547e64', k='#239063', n='#374e4a', o='#92a984', u='#b2ba90'),
    ),
    'shore': dict(
        ramp=['#2e222f', '#625565', '#7f708a', '#7f708a', '#9babb2', '#c7dcd0', '#ffffff', '#ffffff'], grain=True,
        # sand: the original sand tile's own shades, a step lighter than the beach (terrain.py SAND; not in Resurrect
        # 64, whose nearest are peach). `grass_r64`, `path_r64` and `top_r64` are the same inside the palette.
        grass=dict(g='#a0744e', G='#d4ac6a', L='#f2dca2', l='#fbe8e0', e='#a2a947', f='#676633'),
        grass_r64=dict(g='#966c6c', G='#ab947a', L='#fdcbb0', l='#ffffff', e='#a2a947', f='#676633'),
        root=dict(A='#ab947a', B='#966c6c', C='#694f62'),
        stone=dict(a='#ffffff', b='#c7dcd0', c='#9babb2', S='#7f708a'),
        path=dict(p='#e4c482', q='#d4ac6a', h='#f2dca2', d='#a0744e'),
        path_r64=dict(p='#fdcbb0', q='#ab947a', h='#ffffff', d='#966c6c'),
        top=dict(m='#e4c482', n='#d4ac6a', o='#f2dca2', e='#a2a947', f='#676633'),
        top_r64=dict(m='#fdcbb0', n='#ab947a', o='#ffffff', e='#a2a947', f='#676633'),
    ),
}
