# Transport only: sends each plan file's pixels to the Aseprite MCP server (create_canvas, set_palette, add_layer, draw_pixels,
# export_sprite) and checks that the export matches the plan exactly. Run from podcast-studio: python .../draw.py PIXEL_MCP_EXE
import json, os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import mistmere as M
class Mcp:
    def __init__(self, exe):
        self.p = subprocess.Popen([exe], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL); self.n = 0
        self.rpc('initialize', dict(protocolVersion='2024-11-05', capabilities={}, clientInfo=dict(name='mistmere', version='1')))
        self.send(dict(jsonrpc='2.0', method='notifications/initialized'))
    def send(self, o): self.p.stdin.write((json.dumps(o) + '\n').encode()); self.p.stdin.flush()
    def rpc(self, method, params):
        self.n += 1; self.send(dict(jsonrpc='2.0', id=self.n, method=method, params=params))
        while True:
            ln = self.p.stdout.readline().decode()
            if not ln: raise RuntimeError('the server stopped')
            if not ln.startswith('{'): continue            # its log lines
            o = json.loads(ln)
            if o.get('id') == self.n:
                if 'error' in o or o['result'].get('isError'): raise RuntimeError(str(o)[:600])
                return o['result']
    def tool(self, name, **a):
        r = self.rpc('tools/call', dict(name=name, arguments=a))
        return r.get('structuredContent') or json.loads(r['content'][0]['text'])
OUT = {'prop_stone_ring': 'prop_stone_ring', 'ground/marsh': 'marsh', 'ground/marsh_fill': 'marsh_fill', 'ground/boardwalk': 'boardwalk', 'ground/boardwalk_fill': 'boardwalk_fill'}
def main(exe):
    m = Mcp(exe)
    for n, (im, _) in M.build().items():
        hx = lambda p: '#%02x%02x%02x' % p[:3] + ('' if p[3] == 255 else '%02x' % p[3])
        path = m.tool('create_canvas', width=im.width, height=im.height, color_mode='rgb')['file_path']
        px = [(x, y, im.getpixel((x, y))) for y in range(im.height) for x in range(im.width)]
        m.tool('set_palette', sprite_path=path, colors=sorted({'#%02x%02x%02x' % p[:3] for _, _, p in px if p[3]}))
        for layer, want in (('shadow', lambda a: 0 < a < 255), ('art', lambda a: a == 255)):
            pts = [dict(x=x, y=y, color=hx(p)) for x, y, p in px if want(p[3])]
            if not pts: continue
            m.tool('add_layer', sprite_path=path, layer_name=layer)
            m.tool('draw_pixels', sprite_path=path, layer_name=layer, frame_number=1, pixels=pts)
        m.tool('delete_layer', sprite_path=path, layer_name='Layer 1')
        src, png = os.path.abspath('game/art-src/adventure/%s.aseprite' % OUT[n]), os.path.abspath(M.T + OUT[n] + '.png')
        shutil.copyfile(path, src); os.remove(path)
        m.tool('export_sprite', sprite_path=src, output_path=png, format='png', frame_number=1)
        got = Image.open(png).convert('RGBA')
        bad = sum(got.getpixel((x, y)) != p for x, y, p in px if p[3] or got.getpixel((x, y))[3]) if got.size == im.size else -1
        print(OUT[n], got.size, 'pixels off the plan:', bad)
    m.p.stdin.close(); m.p.wait(10)
if __name__ == '__main__': main(sys.argv[1])
