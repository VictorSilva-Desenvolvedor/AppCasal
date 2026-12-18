-- Whole-sprite Lua template: build the entire sprite in ONE Aseprite batch run,
-- save the editable .aseprite, export a flat PNG, an 8x preview and a sheet + JSON.
--
-- With mattt/aseprite-mcp:   pass this file's text as `script` to execute_lua
--                            (the server sets app.params["aseprite_mcp_workspace"]).
-- Without any MCP (Aseprite 1.3+ CLI):
--   aseprite -b --script-param out=<dir> --script-param name=hero --script build_sprite.lua
--   (Windows: "C:\Program Files\Aseprite\Aseprite.exe" -b ...; Steam builds live under
--    steamapps\common\Aseprite; macOS: /Applications/Aseprite.app/Contents/MacOS/aseprite)
-- Then look at <name>_8x.png and run scripts/sprite_verify.py on <name>.png / the sheet.
--
-- Edit only the GRID, LEGEND and FRAMES below; keep the save/export/report tail.

local dir = app.params["aseprite_mcp_workspace"] or app.params["out"] or "."
local name = app.params["name"] or "sprite"

-- One character per pixel; "." is transparent. Same shape as pixel_grid.py grids.
local LEGEND = {
  O = { 43, 29, 46 },     -- outline
  B = { 200, 60, 60 },    -- body
  L = { 240, 140, 110 },  -- light
}
local GRID = {
  "..OOOO..",
  ".OBBLLO.",
  "OBBBBLLO",
  "OBBBBBBO",
  "OBBBBBBO",
  ".OBBBBO.",
  "..OOOO..",
  "........",
}
-- Frames: vertical offset per frame (a 2-frame bob) and duration in seconds.
local FRAMES = { { dy = 0, dur = 0.20 }, { dy = 1, dur = 0.20 } }

local W, H = #GRID[1], #GRID
for i, row in ipairs(GRID) do
  assert(#row == W, ("row %d is %d wide, expected %d"):format(i, #row, W))
  for ch in row:gmatch(".") do
    assert(ch == "." or LEGEND[ch], ("row %d: glyph %q not in LEGEND"):format(i, ch))
  end
end

local ok, err = pcall(function()
  local s = Sprite(W, H, ColorMode.RGB)
  app.transaction("build " .. name, function()
    for f = 2, #FRAMES do s:newEmptyFrame() end
    for f, spec in ipairs(FRAMES) do
      s.frames[f].duration = spec.dur
      local cel = s.layers[1]:cel(f) or s:newCel(s.layers[1], s.frames[f])
      local img = cel.image
      cel.position = Point(0, 0)
      if img.width ~= W or img.height ~= H then
        img = Image(W, H, ColorMode.RGB); cel.image = img
      end
      img:clear()
      for y, row in ipairs(GRID) do
        local x = 0
        for ch in row:gmatch(".") do
          local c = LEGEND[ch]
          local ty = y - 1 + spec.dy
          if c and ty >= 0 and ty < H then
            img:drawPixel(x, ty, app.pixelColor.rgba(c[1], c[2], c[3], 255))
          end
          x = x + 1
        end
      end
    end
    s.layers[1].name = "base"
    local tag = s:newTag(1, #FRAMES); tag.name = "idle"; tag.aniDir = AniDir.FORWARD
  end)

  s:saveAs(dir .. "/" .. name .. ".aseprite")        -- editable source
  s:saveCopyAs(dir .. "/" .. name .. ".png")          -- flat 1x (frame 1)
  local preview = Sprite(s)                           -- clone; nearest-neighbour resize
  preview:resize(W * 8, H * 8)
  preview:saveCopyAs(dir .. "/" .. name .. "_8x.png")
  preview:close()
  app.command.ExportSpriteSheet{
    ui = false,
    type = SpriteSheetType.HORIZONTAL,
    textureFilename = dir .. "/" .. name .. "_sheet.png",
    dataFilename = dir .. "/" .. name .. "_sheet.json",
    dataFormat = SpriteSheetDataFormat.JSON_ARRAY,
    listTags = true,
  }
  print(("saved %s.aseprite, %s.png, %s_8x.png, %s_sheet.png/json (%dx%d, %d frames)")
    :format(name, name, name, name, W, H, #FRAMES))
end)
if not ok then
  io.stderr:write("failed: " .. tostring(err) .. "\n")
  os.exit(1)
end
