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
def folder(name):
    return M.T if name.startswith(('ground/', 'prop_', 'decal_')) else 'web/game-art/adventure/' + ('fx/' if name in ('fog_tile', 'wisps') else 'things/')
def main(exe, only):
    only = [n.split('/')[-1] for n in only]
    m = Mcp(exe)
    for n, (im, _) in M.build().items():
        out = n.split('/')[-1]
        if only and out not in only: continue
        hx = lambda p: '#%02x%02x%02x' % p[:3] + ('' if p[3] == 255 else '%02x' % p[3])
        cs = M.cells(n, im); w, h = cs[0].size
        path = m.tool('create_canvas', width=w, height=h, color_mode='rgb')['file_path']
        m.tool('set_palette', sprite_path=path, colors=sorted({'#%02x%02x%02x' % p[:3] for p in im.get_flattened_data() if p[3]}))
        for _ in cs[1:]: m.tool('add_frame', sprite_path=path, duration_ms=200 if "water" in n else 140)
        for layer, want in (('soft', lambda a: 0 < a < 255), ('art', lambda a: a == 255)):       # soft: the see-through shadows and glows
            if not any(want(p[3]) for p in im.get_flattened_data()): continue
            m.tool('add_layer', sprite_path=path, layer_name=layer)
            for f, c in enumerate(cs):
                pts = [dict(x=x, y=y, color=hx(c.getpixel((x, y)))) for y in range(h) for x in range(w) if want(c.getpixel((x, y))[3])]
                if pts: m.tool('draw_pixels', sprite_path=path, layer_name=layer, frame_number=f + 1, pixels=pts)
        m.tool('delete_layer', sprite_path=path, layer_name='Layer 1')
        src, png = os.path.abspath('game/art-src/adventure/%s.aseprite' % out), os.path.abspath(folder(n) + out + '.png').replace(chr(92), '/')
        shutil.copyfile(path, src); os.remove(path)
        if len(cs) == 1: m.tool('export_sprite', sprite_path=src, output_path=png, format='png', frame_number=1)
        else: m.tool('export_spritesheet', sprite_path=src, output_path=png, layout='horizontal', padding=0, include_json=False)
        if os.path.exists(png[:-4] + '.json'): os.remove(png[:-4] + '.json')      # the sheet export leaves one behind
        got = Image.open(png).convert('RGBA')
        bad = sum(a != b for a, b in zip(got.get_flattened_data(), im.get_flattened_data()) if a[3] or b[3]) if got.size == im.size else -1
        print(out, got.size, 'pixels off the plan:', bad, flush=True)
    m.p.stdin.close(); m.p.wait(10)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
