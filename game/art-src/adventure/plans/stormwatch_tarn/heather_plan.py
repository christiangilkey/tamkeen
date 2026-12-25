# Stormwatch tarn: heather (heather.png 64 x 64 corner sheet, heather_fill.png 64 x 16), typed by hand.
# The edges (the blades that poke out, the dark underside, the soft shadow) are the original tall grass's own, in heather
# colours: TALL maps its nine shades. The inside is heather cushions, set one by one: CLUMPS (their pixels), SHARED (the
# ones every tile has, so tiles join) and OWN (the ones that make the four fill tiles differ).
TALL = {'#0b1e22': '#2e222f', '#12302c': '#313638', '#1a442e': '#45293f', '#235a32': '#374e4a', '#307238': '#547e64',
        '#43893e': '#6b3e75', '#62a447': '#6b3e75', '#8ec25a': '#905ea9', '#c0dc78': '#eaaded'}
KEY = {'k': '#2e222f', 'd': '#313638', 's': '#374e4a', 'g': '#547e64', 'o': '#676633', 'v': '#45293f', 'p': '#6b3e75',
       'q': '#905ea9', 'm': '#753c54', 'r': '#a24b6f', 'w': '#eaaded', 'l': '#a884f3', 'e': '#92a984', 'G': '#165a4c', 'b': '#4c3e24'}
# '.' leaves what is under it; the ground between the cushions is GROUND, 16 x 16
GROUND = [
    'sGGsssGgsGGssGds', 'GGsssbsssGGGsgss', 'gsssGGGssbssssss', 'sssgsGGsssssGGss', 'GdssssGsgssGGbds', 'GGssssGGsssssssG',
    'sssgssssGGGssgss', 'dsGGsssssGGsssss', 'ssGGsbsgsssssGGs', 'ssgsssGGsssgsGGG', 'sssssGGGGssssbss', 'GGssgsGGsssGGssg',
    'sGGssssssgsGGsss', 'ssssGbsssssssGds', 'sgssGGGsdssgssss', 'ssssGGssssGGssss']
CLUMPS = dict(
    big=['...qq....', '.qlqpqp..', 'qqpqppgp.', 'pqgpppvpp', 'vpppvpgvv', '.vgvvpvs.', '..dvd.d..'],
    wide=['...qp.....', '.qqpp.qp..', 'qlpqppppp.', 'pqppgpvppv', 'vpvppvpgv.', '.gvdvvdv..', '...d..d...'],
    mid=['..qq...', '.qlpqp.', 'qppgppv', 'vpppvpv', '.vgvvg.', '..d.d..'],
    small=['.qq..', 'qlpp.', 'ppgpv', 'vpvvg', '.dvd.'],
    lone=['.q.', 'qpp', 'vpv', '.d.'],
    tuft=['.g.e', 'g.g.', '.gg.', '.dd.'],
    grass=['..g.', 'g.g.', '.gdg', '..d.'],
    bloom=['.w.', 'qrq', 'prp', '.v.'],
    stalk=['r..', 'pr.', 'op.', '.o.', '.d.'])
SHARED = [('small', -2, 4), ('grass', 6, -2), ('mid', 10, 13)]
OWN = [
    [('big', 2, 7), ('small', 8, 2), ('grass', 3, 3)],
    [('wide', 5, 3), ('lone', 3, 11), ('bloom', 8, 9), ('tuft', 1, 8)],
    [('mid', 2, 1), ('big', 7, 6), ('stalk', 3, 9)],
    [('small', 3, 5), ('mid', 9, 1), ('lone', 9, 9), ('grass', 5, 11), ('bloom', 1, 10)],
]
