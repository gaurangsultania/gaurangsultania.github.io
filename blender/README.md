# The room

The 3D room behind the door, made in **Blender 5.2 LTS**. Open `room.blend`.

| Folder | What's in it |
|---|---|
| `room.blend` | the room: walls, window, lights, camera, and where everything stands |
| `assets/` | one file per object (`bass.blend`, `bed.blend`, `speaker.blend`…) |
| `surfaces/` | pictures shown on things: posters, screens, the city outside and, in `photos/`, the photo wall |
| `textures/` | wood, plaster and fabric |
| `scripts/` | renders the pictures and tells the website where things are |
| `ASSETS.md` | where downloaded files came from |

## Day, sunset and night

The file holds three scenes: `Day`, `Sunset` and `Night`. Switch between them with the scene menu at the top right of Blender.

They share the same furniture, so **moving something in one moves it in all three**. Each has its own:

- `Lights_Day`, `Lights_Sunset`, `Lights_Night`: the light from the window, the lamps, and the glow of the screens
- `Outside_Day`, `Outside_Sunset`, `Outside_Night`: the city, a picture standing far behind the window
- exposure, and two numbers in Scene Properties → Custom Properties: `lamps` and `screens`, which set how brightly the bulbs and screens themselves shine (0 is off)

The lamps are only on at night. At sunset all the light comes from the window.

The website fades between the three pictures, so keep the cameras the same in all of them. There are two: `Camera_Wide` for computers and `Camera_Tall` for phones. To look through the other one, select it and press Ctrl + Numpad 0.

## Changing things

- **Move something:** open `room.blend`, select it, move it, save. Objects are grouped by corner: Music, Photos, Reading, Product and Technology (Technology & Games on the site). Clicking anything in a group opens that corner. Things in Extras, like the plants, aren't clickable.
- **Change an object itself:** open its file in `assets/`, edit, save. `room.blend` picks it up the next time it opens. The gaming chair and the speaker are each used twice.
- **Change a screen or poster:** replace the picture in `surfaces/`, keeping its name and shape.
- **Swap a photo on the wall:** replace its file in `surfaces/photos/`, keeping its name and shape. The website's Photos panel uses its own copies, in `public/room/photos/`, with captions in `src/data/photos.json`.
- **Change the night colours:** `Sign_Light_Night` and `Street_Light_Night` are the coral and teal light falling into the room.
- **Change the sun:** `Sun_Day` and `Sun_Sunset`. Rotating one moves its light and shadows across the room; Angle sets how soft the shadow edges are.
- **Change how dark the shadows are:** `Room_Fill_Day`, `Room_Fill_Sunset` and `Room_Fill_Night` are the soft light from the side of the room you can't see. More power makes the shadows lighter.
- **Change the light from the window:** `Window_Haze_*` is the glow it gives the room, and `Window_Reflection_*` is how it shows in shiny things. Keep both in the same place.
- **Change the dust in the sunset light:** the `dust` number in the Sunset scene's Custom Properties. 0 is none. A little goes a long way.
- **Change the city:** `surfaces/city-day.exr`, `city-sunset.exr` and `city-night.exr`. For its brightness, use *City brightness* in the `City_View_*` materials.
- **Change the rug:** open `assets/rug.blend`. Its colours are in *Wool colours*, in the `Rug_Pile` material.
- **Change the brightness:** Render Properties → Color Management → Exposure, for each scene.
- **The glow around bright things:** the Glare node in the Compositor, one for each scene.

`room.blend` is the master. Nothing regenerates it, so your changes are never overwritten.

## Rendering

```bash
npm run room:preview
```

A quick look at all three, saved as `blender/preview-day.png`, `preview-sunset.png` and `preview-night.png`. For just one:

```bash
npm run room:preview -- sunset
```

And for the upright picture that phones get:

```bash
npm run room:preview -- sunset tall
```

If Blender isn't found, set `BLENDER` to its full path.

## Putting your changes on the website

First, the ten full pictures. This is slow without a good graphics card. They are saved in `blender/`, for example:

- `room-day.png`: for computers
- `room-day-tall.png`: for phones
- `room-day-close.png`: the part of the phone picture people see, twice as sharp, for when they zoom in
- `room-sunset-clear.png`: sunset without the dust. Dust gives the light its haze but leaves a faint mottling, so sunset is made both ways and the next step joins them

```bash
npm run room:render
```

If it stops halfway, this makes only the pictures that are left:

```bash
npm run room:render -- continue
```

Then this makes them small enough for the web and works out the click areas again, so they always match the picture. For sunset, everything comes from the picture without dust, and only the soft haze is added from the dusty one. `HAZE` at the top of `scripts/export.py` sets how strong it is. Your full-size pictures aren't changed. It takes a few minutes.

```bash
npm run room:export
```

Look at the result with `npm run dev`. Adding `?time=18:30` to the address shows any time of day. Then commit and push.
