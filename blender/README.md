# The room

The 3D room behind the door, made in **Blender 5.2 LTS**. Open `room.blend`.

| Folder | What's in it |
|---|---|
| `room.blend` | the room: walls, window, lights, camera, and where everything stands |
| `assets/` | one file per object (`bass.blend`, `bed.blend`, `chair.blend`…) |
| `surfaces/` | pictures shown on things: posters, laptop screens, the monitor's slide |
| `textures/` | wood, plaster and fabric |
| `scripts/` | renders the picture |
| `ASSETS.md` | where downloaded files came from |

## Changing things

- **Move something:** open `room.blend`, select it, move it, save. Objects are grouped by corner: Music, Photos, Reading, Product, Technology.
- **Change an object itself:** open its file in `assets/`, edit, save. `room.blend` picks it up the next time it opens. The gaming chair and the speaker are each used twice.
- **Change a screen or poster:** replace the picture in `surfaces/`, keeping its name and shape.
- **Change the city:** the `Outside` collection. `Sign_Light` and `Street_Light` in `Lights` are its coral and teal light falling into the room.
- **Change the rug:** its colour is the `Rug_Pile` material; its thickness is the `Pile` modifier on `Rug`.
- **Change the light:** the `Lights` collection. Overall brightness is Render Properties → Color Management → Exposure.
- **The painted look:** the `Painted_Finish` node group in the Compositor.

`room.blend` is the master. Nothing regenerates it, so your changes are never overwritten.

## Rendering

```bash
npm run room:preview
```

A quick look, saved as `blender/preview.png`.

```bash
npm run room:render
```

The full picture, saved as `blender/room.png`. This is slow without a good graphics card.
If Blender isn't found, set `BLENDER` to its full path.

The website doesn't use this room yet: it still shows `public/room/art/room.webp`.
