-- Saves one painted piece as its .aseprite source (Resurrect 64 palette loaded) and exports the game's PNG from it.
-- aseprite -b --script-param png=IN --script-param ase=OUT.aseprite --script-param out=OUT.png --script-param pal=GPL --script to_aseprite.lua
local p = app.params
local s = app.open(p.png)
s:setPalette(Palette{ fromFile = p.pal })
s.layers[1].name = p.layer or "piece"
s:saveAs(p.ase)
s:saveCopyAs(p.out)
s:close()
