-- Draws flat pixel plans (SIZE, letter=#colour, rows) into Aseprite files, one pixel at a time, and exports a PNG of each.
-- Run without add-ons:  ASEPRITE_USER_FOLDER=<empty folder> Aseprite.exe --batch --script-param jobs="plan|out.aseprite|out.png;..." --script draw_plan.lua
for job in string.gmatch(app.params["jobs"], "[^;]+") do
  local plan, ase, png = job:match("([^|]+)|([^|]+)|([^|]+)")
  local pal, rows, w, h = {}, {}, 0, 0
  for line in io.lines(plan) do
    line = line:gsub("\r", "")
    if line:sub(1, 1) == "#" or line == "" then
    elseif line:sub(1, 4) == "SIZE" then
      w, h = line:match("SIZE (%d+) (%d+)"); w = tonumber(w); h = tonumber(h)
    elseif line:sub(2, 3) == "=#" then
      pal[line:sub(1, 1)] = line:sub(4)
    else
      rows[#rows + 1] = line
    end
  end
  local spr = Sprite(w, h, ColorMode.RGB)
  local keys = {}
  for k in pairs(pal) do keys[#keys + 1] = k end
  table.sort(keys)
  local p = Palette(#keys + 1)
  p:setColor(0, Color{ r = 0, g = 0, b = 0, a = 0 })
  for i, k in ipairs(keys) do
    local hex = pal[k]
    p:setColor(i, Color{ r = tonumber(hex:sub(1, 2), 16), g = tonumber(hex:sub(3, 4), 16), b = tonumber(hex:sub(5, 6), 16), a = 255 })
  end
  spr:setPalette(p)
  local img = Image(w, h, ColorMode.RGB)
  for y, row in ipairs(rows) do
    for x = 1, #row do
      local hex = pal[row:sub(x, x)]
      if hex then
        img:drawPixel(x - 1, y - 1, app.pixelColor.rgba(tonumber(hex:sub(1, 2), 16), tonumber(hex:sub(3, 4), 16), tonumber(hex:sub(5, 6), 16), 255))
      end
    end
  end
  spr.cels[1].image = img
  spr.layers[1].name = "stand"
  spr:saveAs(ase)
  spr:saveCopyAs(png)
  spr:close()
end
