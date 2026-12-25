-- Transport only, for Aseprite's command line: puts each plan's pixels on the canvas, one dot at a time, saves the .aseprite
-- and exports the PNG. Its list comes from draw_batch.py: "sprite W H FRAMES MS SRC PNG", then a line "f x y rrggbbaa" for each pixel.
local list = io.open(app.params["list"], "r")
local spr, cel, src, png, seen
local function done()
  if not spr then return end
  spr:saveAs(src)
  app.command.ExportSpriteSheet{ ui = false, askOverwrite = false, type = SpriteSheetType.HORIZONTAL, textureFilename = png }
  spr:close()
end
for line in list:lines() do
  local w, h, n, ms, s, p = line:match("^sprite (%d+) (%d+) (%d+) (%d+) (%S+) (%S+)$")
  if w then
    done()
    spr = Sprite(tonumber(w), tonumber(h), ColorMode.RGB); src, png = s, p
    spr.layers[1].name = "art"
    for i = 2, tonumber(n) do spr:newEmptyFrame(i) end
    for i = 1, tonumber(n) do spr.frames[i].duration = tonumber(ms) / 1000 end
    cel, seen = {}, {}
    for i = 1, tonumber(n) do cel[i] = Image(tonumber(w), tonumber(h), ColorMode.RGB) end
  elseif line == "end" then
    for i = 1, #cel do spr:newCel(spr.layers[1], i, cel[i], Point(0, 0)) end
    local pal = Palette(#seen); for i, c in ipairs(seen) do pal:setColor(i - 1, c) end
    spr:setPalette(pal)
  else
    local f, x, y, r, g, b, a = line:match("^(%d+) (%d+) (%d+) (%x%x)(%x%x)(%x%x)(%x%x)$")
    local c = Color{ r = tonumber(r, 16), g = tonumber(g, 16), b = tonumber(b, 16), a = tonumber(a, 16) }
    cel[tonumber(f)]:drawPixel(tonumber(x), tonumber(y), c)
    if not seen[r .. g .. b] then seen[r .. g .. b] = true; seen[#seen + 1] = c end
  end
end
done()
