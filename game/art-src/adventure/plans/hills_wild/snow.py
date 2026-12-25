# The `snow` hill set (High pass): snow top over dark icy rock. Every piece is typed here pixel by pixel; paint.py only
# turns the letters into colours. Light from the top left. Resurrect 64 only.
#   .  lower ground shows (nothing drawn)      ~  the hill's own ground shows, under the light top wash
#   rock, dark to light: 0 1 2 3 4 5 6 7       W  snow   7  snow in shade   6  snow's underside
#   i  ice, I  deep ice                        a b  trodden, frozen earth (the ramps only), light and dark
KEY = {'0': '#2e222f', '1': '#323353', '2': '#3e3546', '3': '#484a77', '4': '#625565', '5': '#7f708a', '6': '#9babb2',
       '7': '#c7dcd0', 'W': '#ffffff', 'i': '#8fd3ff', 'I': '#4d9be6', 'a': '#ab947a', 'b': '#966c6c'}
WASH = ('#ffffff', 120)          # what ~ is painted with (its see-through strength, of 255)
SHADOW = '#323353'               # the shadow's colour: cold, like the original snow's own shadows

# Four faces. Any one may stand beside any other: their first and last columns agree.
FACE = ["""
~~~7~~~~~~~~7~~~
WWWWWWWWWWWWWWWW
WWWWWWWWWWWWWWWW
7WWWWWW7WWWWWWW7
6677WW76677WW766
1166776111667111
4411331065441144
4454331066555444
4554431065554454
4554310665554354
4544310655543554
4354310655443544
4355431065443444
4435431065534434
3313311033331331
0000000000000000
""", """
~~~~~~77~~~~~~~~
WWWWWWWWWWWWWWWW
WWWWWWWWWWWWWWWW
7WWWWWWWWW7WWWW7
677WWW7767667W76
1i667716116i7611
3i116613431i1134
4i3555443i3i5544
44WWWWW7433i3554
4476666661433544
4431111133310664
4455443354310654
4555544443310654
4455444333106554
3333313311033331
0000000000000000
""", """
~~~~7~~~~~~~~7~~
WWWWWWWWWWWWWWWW
WWWWWWWWWWWWWWWW
77WWWWWW77WWWWW7
667WW77667WWW776
1167761116677611
4310661331106644
4310665443106654
4431066554310664
4310665544310654
3106655443106554
3106554543106544
4310655433106554
4310665433106534
3110333331103331
0000000000000000
""", """
~~~~~~~~~77~~~~~
WWWWWWWWWWWWWWWW
WWWWWWWWWWWWWWWW
7WWWWWWWW77WWWW7
67WWWWW7766WWW76
1677WW7661177611
3166i7i611116613
4451iWiI34455114
4555iWi134555444
4554iiI134455544
4545iWi133445544
4455iiI134544554
4543IiI134455444
4443331I7WWW7344
3331317W......73
0000006........0
"""]

# The south face's two ends (its lit west slope, its shaded east slope), and the same for a step in the corner.
FACE_END_W = """
0566W~~~~~~7~~~~
0566WW~~~WWWWWWW
05665WWWWWWWWWWW
056657WWWWWWWWW7
056656777WW77766
0566541667716611
0566544116611334
0565554431155444
05i6555433455544
0566554433445554
0565554443544554
0566544443554444
0565544343455434
.056544343444344
..05333133313313
...0000000000000
"""
FACE_END_E = """
~~~~77~~~~~W7310
WWWWWW~~~~WW7310
WWWWWWWWWWWW7310
7WWWWWWWWWW77310
67WWW77667763310
1667766116611310
4316611331133110
4441155444333110
4555445554333110
4555444554331110
4455443544333110
4445543344333110
4544444354331110
444344435433310.
33133313331110..
0000000000000...
"""
CORNER_SW = """
0566W~~~~~~~7~~~
0566WW~~~~~~~WWW
05667WW~~WWWWWWW
056567WWWWWWWWW7
056656777WWWW776
0566541166776611
0565544311661134
0566555443115544
0565554443455444
05i6554434455544
0566555444354444
0565544354443444
0566544344544444
.056544444544434
..05331333133133
...0000000000000
"""
CORNER_SE = """
~~~7~~~~~~~W7310
WWW~~~~~~~~W7310
WWWWWW~~~WWW7310
7WWWWWWWWWW73310
677WWWWW77663110
1166777661113310
4311666113333110
4455111544433110
4555544455331110
4455543545333110
4445544554333110
4444444543331110
4434544444333110
443454443433310.
33133133331110..
0000000000000...
"""

# The step's inner corners: the edge turns round the hill's own ground.
INNER_SW = """
~~~~~~~~~~~~~~~~
WWW~~~~~~~~~~~~~
WWWWW~~~~~~~~~~~
77WWWW~~~~~~~~~~
6677WWW~~~~~~~~~
11567WW~~~~~~~~~
43566WW~~~~~~~~~
43566W~~~~~~~~~~
43566WW~~~~~~~~~
43i66W~~~~~~~~~~
43566W~~~~~~~~~~
43566WW~~~~~~~~~
33566W~~~~~~~~~~
31566WW~~~~~~~~~
31566W~~~~~~~~~~
0566W~~~~~~~~~~~
"""
INNER_SE = """
~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~WWW
~~~~~~~~~~~WWWWW
~~~~~~~~~~WWWW77
~~~~~~~~~WWW7766
~~~~~~~~~WW76611
~~~~~~~~~~WW7314
~~~~~~~~~~W73104
~~~~~~~~~WW73104
~~~~~~~~~~W73104
~~~~~~~~~~W73103
~~~~~~~~~~W73104
~~~~~~~~~WW73104
~~~~~~~~~~W73104
~~~~~~~~~~W73103
~~~~~~~~~~~W7310
"""
INNER_NW = """
0566W~~~~~~~~~~~
6667WW~~~~~~~~~~
777WW~~~~~~~~~~~
WWWW~~~~~~~~~~~~
~~W~~~~~~~~~~~~~
""" + "~~~~~~~~~~~~~~~~\n" * 11
INNER_NE = """
~~~~~~~~~~~W7310
~~~~~~~~~~WW7766
~~~~~~~~~~~WWW77
~~~~~~~~~~~~WWWW
~~~~~~~~~~~~~W~~
""" + "~~~~~~~~~~~~~~~~\n" * 11

# The back's outer corners.
CORNER_NW = """
.....00000000000
...0066666666666
..0665777777W777
.0565WWWWWWWWWWW
.056WWWW~~~WW~~~
0566WW~~~~~~~~~~
0656WW~~~~~~~~~~
0566W~~~~~~~~~~~
05667W~~~~~~~~~~
0656WW~~~~~~~~~~
0566WW~~~~~~~~~~
05i6W~~~~~~~~~~~
0566W~~~~~~~~~~~
0656WW~~~~~~~~~~
0566WW~~~~~~~~~~
0566W~~~~~~~~~~~
"""
CORNER_NE = """
00000000000.....
6666666666600...
777W77777776100.
WWWWWWWWWWW77310
~~~WW~~~WWWW7310
~~~~~~~~~~WW7110
~~~~~~~~~~~W7310
~~~~~~~~~~W77310
~~~~~~~~~~WW7110
~~~~~~~~~~~W7310
~~~~~~~~~~~W7310
~~~~~~~~~~~W7110
~~~~~~~~~~W77310
~~~~~~~~~~~W7310
~~~~~~~~~~~W7310
~~~~~~~~~~~W7310
"""

# The north edge, two tiles: snow curling over, a thin dark line, lower ground beyond.
RIM_N = """
0000...00000000000000000....0000
66660006666666666666666600006666
7WW7666WWW77WWWWWW7WWWWW666677W7
WWWW777WWWWWWWWWWWWWWWWWWW77WWWW
~~WWWWWW~~~~~WWWW~~~~WWWWWWWW~~~
~~~~W~~~~~~~~~~~~~~~~~~~~WW~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
"""

# West and east edges, two tiles tall: only the slope is typed (the rest of the row is ~).
RIM_W = """
0566W
0566WW
0656WW
05i6W
0566W
06567W
05667WW
.0566WW
.0566W
.056WW
05667W
0656WW
05i6WW
0566W
0556W
0566WW
0656WW
05667W
065667W
05i667WW
065667W
05667WW
0566WW
0656W
0566W
.056WW
.0566W
.0566WW
0566WW
0656WW
0566W
0566W
"""
RIM_E = """
W7310
W7310
W7110
WW7310
W77310
W71310
W73110
W7310.
WW710.
W7310.
W77310
WW7110
W7310
W7310
W7110
W7310
WW7310
W77310
W763110
W7i1310
WW763110
W773310
W77110
WW7310
W7310
W7110
W7310
W710.
WW710.
W7310
W7310
W7310
"""

# The ramps: stone steps with snow at their sides and frozen earth trodden bare down the middle, a kerb of the cliff at each side.
RAMP_S = """
~~~~~~7WWWbbaaabbbaaaWWWW7~~~~~~
WWWWWWWW7baaaabbaaaabb7WWWWWWWWW
WWWWWW777aaabaaaaaabaaa777WWWWWW
7WWWW755545b44455b44b4555467WWW7
677W7122322222322222232222167776
1166107WW7bbbaaabbbbaa7WWW651611
4413103W7baaaaabbaaaab7WWW655134
444310377aaaaaaabaaaaa7777655444
4543103545455b4445b4455454654454
44431022232222223222222322655434
4453103WW7abbbaaaabbbb7WWW654434
4443103WW7baabbbaaaaab7WWW655444
44331037aaaaabaaaaaaaba777654454
4433103454b4455b444b545545655434
33111022222232222222322222653313
00000067..b.ab.ba.b..a.7.6000000
"""
RAMP_N = """
0000006...bba...aab.b...76000000
6666103W7bbaaabbbaaabb7WWW566666
7WW71037baaaabbaaaaabb77WW57WWWW
WWW7103222232222223222222357WWWW
~WW7103W7bbbaaaabbbaaa77WW67WW~~
~~WW61777aaaabbaaaaabb77WW7WW~~~
~~WW7653222222322222223225WWW~~~
~~~WWWWW77aabbbaaaabbb7WWWWW~~~~
~~~~WWW77bbaaaabbaaaaab7WWW~~~~~
~~~~~WW5444344444434444446W~~~~~
~~~~~~WWWW7aaabbbaaab7WWWW~~~~~~
~~~~~~~~WW7bbaa7bbaa7WWWW~~~~~~~
~~~~~~~~~WW7ab7Wab7a7W~W~~~~~~~~
~~~~~~~~~~~W7~~W7~~W~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
"""
RAMP_W = """
0566W~~~~~~~~~~~
0566WWW~~~~~~~~~
05667WWWWWWWWW~~
.0567777WWWWWWWW
.055666677777WWW
..0113316666777W
...01131111666a7
..41133111111166
.457WW457WW457WW
457W7457W7457W77
457aa457bb457aab
.457aa457ba457aa
457ba457aa457abb
457bb457ab457bba
.457ba457ab457ba
.457aa457bb457aa
.457ab457ba457aa
457bb457aa457aab
457ba457aa457abb
457aa457ab457bba
.457aa457bb457aa
457ab457ba457aaa
457bb457aa457abb
.457ba457aa457bb
.457aa457ab457ba
.457W7457W7457W7
457WW457WW457WWW
...00000000044b7
..05666666666666
.05667777777777W
0566WWWWWWWWWWW~
0566W~~~~~~~~~~~
"""
RAMP_E = """
~~~~~~~~~~~W7310
~~~~~~~~~WWW7310
~~WWWWWWWWW77310
WWWWWWWW7777610.
WWW777777666310.
W77766661131110.
7a6661111311100.
6611111111100.4.
7WWW742WW742WW74
WWW742WW742W7742
baa742aa742bb742
aaaa742ab742aa74
aabb742bb742ba74
abb742ba742aa742
bba742aa742ab742
baa742aa742bb742
aaaa742bb742ba74
aaab742ba742aa74
abbb742aa742aa74
bba742aa742ab742
baa742ab742bb742
aaa742bb742ba742
aabb742ba742aa74
abba742aa742ab74
bbaa42aa742bb742
7W7742W7742W7742
WWWW742WW742WW74
7b4400000000000.
66666666666600..
W7777777777610..
~WWWWWWWWWWW7310
~~~~~~~~~~~W7310
"""

# The shadows on the lower ground: strength by row (south) or by column (east), of 255; past the first few it is
# every other pixel.
SHADOW_S = [140, 126, 112, 98, 92, 78, 64, 50, 36, 22]
SHADOW_S_SOLID = 4
SHADOW_E = [124, 100, 84, 62, 42, 24]
SHADOW_E_SOLID = 2
# the top's light wash as its own tile (for the hill's inside), with a few brighter grains
TOP_TINT = """
~~~~~~~~~~~~~~~~
~~~WW~~~~~~~~~~~
~~~~~~~~~~~W~~~~
~~~~~~~~~~~~~~~~
~~~~~~~W~~~~~~~~
W~~~~~~~~~~~~~~W
~~~~~~~~~~~~~~~~
~~~~W~~~~~~WWW~~
~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~
~~WW~~~~~W~~~~~~
~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~W~
~~~~~~WW~~~~~~~~
~~~~~~~~~~~~~~~~
~W~~~~~~~~~W~~~~
"""
