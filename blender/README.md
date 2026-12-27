# The room

The 3D room behind the door, made in **Blender 5.2 LTS**. Open `room.blend`.

| Folder | What's in it |
|---|---|
| `room.blend` | the room: walls, window, lights, camera, and where everything stands |
| `assets/` | one file per object (`bass.blend`, `bed.blend`, `speaker.blend`…) |
| `surfaces/` | pictures shown on things: posters and screens |
| `textures/` | wood, plaster and fabric |
| `scripts/` | renders the pictures |
| `ASSETS.md` | where downloaded files came from |

## Day, sunset and night

The file holds three scenes: `Day`, `Sunset` and `Night`. Switch between them with the scene menu at the top right of Blender.

They share the same furniture, so **moving something in one moves it in all three**. Each has its own:

- `Lights_Day`, `Lights_Sunset`, `Lights_Night`: the sun or street signs, the lamps, and the glow of the screens
- `Outside_Day`, `Outside_Sunset`, `Outside_Night`: the city
- exposure, and two numbers in Scene Properties → Custom Properties: `lamps` and `screens`, which set how brightly the bulbs and screens themselves shine (0 is off)

The website fades between the three pictures, so keep the camera the same in all of them.

## Changing things

- **Move something:** open `room.blend`, select it, move it, save. Objects are grouped by corner: Music, Photos, Reading, Product, Technology.
- **Change an object itself:** open its file in `assets/`, edit, save. `room.blend` picks it up the next time it opens. The gaming chair and the speaker are each used twice.
- **Change a screen or poster:** replace the picture in `surfaces/`, keeping its name and shape.
- **Change the night colours:** `Sign_Light_Night` and `Street_Light_Night` are the coral and teal light falling into the room.
- **Change the sun:** `Sun_Day` and `Sun_Sunset`. Rotating one moves its light and shadows across the room; Angle sets how soft the shadow edges are.
- **Change the rug:** its colour is the `Rug_Pile` material; its thickness is the `Pile` modifier on `Rug`.
- **Change the brightness:** Render Properties → Color Management → Exposure, for each scene.
- **The painted look:** the `Painted_Finish` node groups in the Compositor, one for each scene.

`room.blend` is the master. Nothing regenerates it, so your changes are never overwritten.

## Rendering

```bash
npm run room:preview
```

A quick look at all three, saved as `blender/preview-day.png`, `preview-sunset.png` and `preview-night.png`. For just one:

```bash
npm run room:preview -- sunset
```

```bash
npm run room:render
```

The full pictures, saved as `blender/room-day.png` and so on. This is slow without a good graphics card.
If Blender isn't found, set `BLENDER` to its full path.

The website doesn't use this room yet: it still shows `public/room/art/room.webp`.
