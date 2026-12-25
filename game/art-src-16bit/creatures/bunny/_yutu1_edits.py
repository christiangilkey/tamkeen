"""Yutu v1: today's Clover hare plan (_ff2.txt) with hand-placed additions. Transport only:
every pixel below is typed by hand. Writes _yutu1.txt. The moon disc behind the head made a sickle shape, so the moon is the chest pendant."""
L = [list(r) for r in open('_ff2.txt').read().split('\n')[:64]]
def put(x, y, s):
    for i, ch in enumerate(s):
        if ch != ' ': L[y][x + i] = ch

# 1. the old circuit arc on the haunch goes back to fur
put(24, 46, '2'); put(21, 47, '222222'); put(19, 48, '23'); put(26, 48, '223')
put(28, 49, '3'); put(29, 50, '3'); put(30, 51, '3')
# 2. carved spiral of light on the haunch (a = jade light)
put(21, 46, 'aaaa')
put(20, 47, 'a')
put(19, 48, 'a'); put(22, 48, 'aa'); put(26, 48, 'a')
put(18, 49, 'a'); put(21, 49, 'a'); put(24, 49, 'aa'); put(27, 49, 'a')
put(18, 50, 'a'); put(21, 50, 'a'); put(23, 50, 'a'); put(27, 50, 'a')
put(19, 51, 'a'); put(22, 51, 'a'); put(26, 51, 'a')
put(20, 52, 'a'); put(25, 52, 'a')
put(21, 53, 'aaaa')
# 3. the moon: a pale moon orb under the collar, glowing softly in the chest
put(42, 31, 'rar')
put(41, 32, 'raWar')
put(41, 33, 'aWWPa')
put(41, 34, 'raPar')
put(42, 35, 'rar')
# 4. mortar (pale moon stone: W P Q V u) with a wooden pestle (g) by the front paw
put(55, 49, '4')
put(54, 50, '4g4')
put(53, 51, '4g4')
put(53, 52, '4g4')
put(53, 53, '4g4')
put(51, 54, '44g44')
put(50, 55, '4PgNNQ4')
put(49, 56, '4PPNNNQQ4')
put(49, 57, '4WPPPPQV4')
put(50, 58, '4PPQQV4')
put(50, 59, '4PQQVu4')
put(51, 60, '4QVu4')
put(50, 61, '4444444')
open('_yutu1.txt', 'w', newline='\n').write('\n'.join(''.join(r) for r in L) + '\n' + '.' * 64 + '\n' if len(L) == 63 else '\n'.join(''.join(r) for r in L) + '\n')
