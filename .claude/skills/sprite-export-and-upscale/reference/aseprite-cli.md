# Exporting with the Aseprite CLI (no MCP needed)

Aseprite runs headless with `-b` (batch). Paths: Windows
`"C:\Program Files\Aseprite\Aseprite.exe"` (Steam: `...\steamapps\common\Aseprite\Aseprite.exe`),
macOS `/Applications/Aseprite.app/Contents/MacOS/aseprite`, Linux `aseprite`. LibreSprite
accepts most of the same flags. Order matters: options apply to the files that follow them.

| Goal | Command |
|---|---|
| PNG of frame 1, 4x | `aseprite -b in.aseprite --frame-range 0,0 --scale 4 --save-as out.png` |
| Every frame as a PNG | `aseprite -b in.aseprite --save-as out_{frame}.png` (`{frame}` 0-based; `{frame01}` pads) |
| One tag only | `aseprite -b in.aseprite --tag run --save-as run_{frame}.png` |
| One layer | `aseprite -b --layer "Body" in.aseprite --save-as body.png` |
| Each layer separately | `aseprite -b --split-layers in.aseprite --save-as {layer}.png` |
| Hide a layer | `--ignore-layer "Guides"` |
| Animated GIF (timing from timeline) | `aseprite -b in.aseprite --scale 2 --save-as out.gif` |
| GIF of one tag | `aseprite -b in.aseprite --tag idle --save-as idle.gif` |
| Horizontal strip + JSON | `aseprite -b in.aseprite --sheet s.png --sheet-type horizontal --data s.json --format json-array --list-tags` |
| Grid | `--sheet-type rows --sheet-columns 4` (or `columns --sheet-rows N`) |
| One file per tag | `aseprite -b in.aseprite --split-tags --save-as {tag}_{frame}.png` (one sheet per tag: Lua below). Flags vary by version - check `aseprite --help` |
| Packed + trimmed | `--sheet-type packed --trim --data s.json --format json-hash` |
| Padding | `--shape-padding 1` (between), `--border-padding 1` (edge), `--inner-padding 1` (around each) |
| Drop empty / duplicate frames | `--ignore-empty`, `--merge-duplicates` |
| Layers/slices into JSON | `--list-layers --list-slices` |
| Template frame names | `--filename-format "{title}_{tag}_{frame}.png"` |

JSON: `json-array` gives `frames: [...]`; `json-hash` gives `frames: {name: ...}`
(the TexturePacker "JSON Hash" shape Phaser loads). Both carry `frame`, `rotated`,
`trimmed`, `spriteSourceSize`, `sourceSize`, `duration` (ms) and `meta.frameTags`.

Lua scripting (`aseprite -b --script export.lua`) covers anything the flags do not,
e.g. exporting each tag to its own sheet in one run:

```lua
local spr = app.activeSprite or app.open(app.params.file)
for _, tag in ipairs(spr.tags) do
  app.command.ExportSpriteSheet{ ui=false, type=SpriteSheetType.HORIZONTAL, tag=tag.name,
    textureFilename=tag.name .. ".png", dataFilename=tag.name .. ".json",
    dataFormat=SpriteSheetDataFormat.JSON_ARRAY, shapePadding=1, listTags=true }
end
```

Run: `aseprite -b --script-param file=hero.aseprite --script export.lua`.

Verify after any CLI export with Pillow: `python -c "from PIL import Image; im=Image.open('s.png'); print(im.size, getattr(im,'n_frames',1))"`.
