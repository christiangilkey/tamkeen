-- plan2ase.lua: TRANSPORT ONLY. Copies a hand-typed plan grid into an .aseprite file, pixel for pixel.
-- It adds nothing, shades nothing and fixes nothing: every pixel it sets is a letter typed in the plan.
-- One Aseprite start per finished picture, add-ons off:
--   ASEPRITE_USER_FOLDER=<an empty folder>  Aseprite.exe --batch --script-param plan=<plan.txt>
--       --script-param out=<file.aseprite> [--script-param frames=<n>] --script plan2ase.lua
-- Plan form: lines starting '#' are notes; 'SIZE w h'; legend lines 'c=#rrggbb'; then h rows of w letters ('.' = empty).
-- frames=n: the grid is a strip of n frames side by side; each becomes one frame of the file.
-- After it: export the file to a PNG and compare with the plan (it must match exactly) before committing.
local plan, out = app.params["plan"], app.params["out"]
local frames = tonumber(app.params["frames"] or "1")
assert(plan and out, "give plan= and out=")
local key, rows, W, H = {}, {}, nil, nil
for line in io.lines(plan) do
  line = line:gsub("\r$", "")
  if line == "" or line:sub(1, 1) == "#" then
    -- a note
  elseif line:sub(1, 5) == "SIZE " then
    local w, h = line:match("^SIZE (%d+) (%d+)")
    W, H = tonumber(w), tonumber(h)
  elseif line:sub(2, 3) == "=#" then
    key[line:sub(1, 1)] = line:sub(3)
  else
    rows[#rows + 1] = line
  end
end
W = W or #rows[1]
H = H or #rows
assert(#rows == H, "the plan has " .. #rows .. " rows, SIZE says " .. H)
assert(W % frames == 0, "the width does not divide into " .. frames .. " frames")
local fw = W // frames
local spr = Sprite(fw, H, ColorMode.RGB)
local layer = spr.layers[1]
for f = 1, frames do
  if f > 1 then spr:newEmptyFrame(f) end
  local img = Image(fw, H, ColorMode.RGB)
  for y = 1, H do
    local row = rows[y]
    assert(#row == W, "row " .. y .. " is " .. #row .. " wide, not " .. W)
    for x = 1, fw do
      local ch = row:sub((f - 1) * fw + x, (f - 1) * fw + x)
      if ch ~= "." then
        local hex = key[ch]
        assert(hex, "row " .. y .. ": letter '" .. ch .. "' has no colour in the legend")
        img:drawPixel(x - 1, y - 1, app.pixelColor.rgba(tonumber(hex:sub(2, 3), 16), tonumber(hex:sub(4, 5), 16), tonumber(hex:sub(6, 7), 16), 255))
      end
    end
  end
  spr:newCel(layer, f, img, Point(0, 0))
end
spr:saveAs(out)
