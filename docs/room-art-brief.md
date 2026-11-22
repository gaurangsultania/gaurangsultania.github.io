# Room art brief

The room behind the door is **one painting brought to life in code**. You make
the painting (with AI tools); the site adds the depth, the moving sky, the
light, the live screens and the clickable objects.

## Where it stands

Your first painting is live in `public/room/art/room.webp` and traced in
`src/components/room/scene/scene.json`. What would make it better, in order:

1. **An upscaled copy (3840 px wide or more).** The current one is 1672 px,
   so it looks soft on big or retina screens. Any AI upscaler works; keep the
   exact same framing, then replace `room.webp` with it and set `size` in
   `scene.json` to the new pixel size. Every coordinate scales by the same factor,
   so either send it to me or re-trace in the editor.
2. **A real depth map** (section 3). The current `depth.webp` is a rough
   hand-made one, so the parallax is subtle by design.
3. **Optional: you in the room.** A version with you at the music desk (back
   to the viewer), with your head and body cut out as `char-head.png` /
   `char-body.png` (section 2), brings back the lo-fi character nodding along.

Plants and curtains already sway, the window's sky and city are animated, the
tea steams and the screens have small live touches, all without cut-outs.

The sections below are the full guide for a new or replacement painting.

---

## 1. The painting

**Look:** lo-fi anime interior at dusk, painterly, cinematic, warm lamp light
against a cool blue/purple evening, screens glowing softly, lots of lived-in
detail (plants, cables, posters, books).

**Camera:** standing in the doorway, eye level, one-point perspective,
**16:9 wide**. The room should run off the edges of the frame, like a photo
taken from inside the room, not a cut-away model.

**Layout:** keep these zones roughly where they are in the placeholder. They
must not overlap each other.

| Where | What | Opens |
|---|---|---|
| Left wall | music desk: laptop with a DAW, MIDI keyboard, two monitor speakers, mic on an arm. **You** in a hoodie + headphones, back to the viewer | Music |
| Back wall, left of the window | cork pinboard with polaroids, string lights above | Photos |
| Back wall, centre | a big window onto a city at dusk | (animated) |
| Right wall | work desk: big monitor (+ whiteboard of sticky notes above it), second screen, chai cup | Product / Technology |
| Foreground, centre-right | reading corner: armchair, knitted blanket, floor lamp, stacks of books | Reading |
| Anywhere | hanging plants, potted plants, a bed in the back corner | (they sway) |

Keep important objects out of the outer ~10% of the frame (phones crop it).
Leave the **screens plain or softly lit, with no readable content**; the site
puts live content on them.

### Prompt (Midjourney / Niji; adapt for Gemini or ChatGPT)

```
cozy lo-fi anime bedroom studio at dusk, view from the doorway, one-point
perspective, wide cinematic interior. left wall: music production desk with a
laptop, MIDI keyboard, two studio monitor speakers and a microphone on a boom
arm, a young man in a hoodie wearing headphones sitting with his back to the
viewer. back wall: a large window overlooking a city skyline at dusk, purple
and blue sky, a cork pinboard with polaroid photos beside it, warm string
lights. right wall: a work desk with a large monitor and a second screen, a
whiteboard with colourful sticky notes, a chai cup. foreground: a reading
corner with an armchair, knitted blanket, a floor lamp casting warm light,
stacks of books. hanging plants, potted plants, cables, posters, lived-in.
warm lamp light against cool blue dusk, soft screen glow, painterly, highly
detailed, atmospheric, lo-fi aesthetic --ar 16:9 --niji 6
```

Avoid: `text, letters, watermark, logo, fisheye, people facing the camera`.
Describe yourself (hair, hoodie colour) in the prompt. Generate a lot of
versions; pick the one with the clearest zones.

**Size:** at least **3840 × 2160**. Upscale (2×–4×) if your tool makes smaller images.

---

## 2. The layers that move

Open the painting in **Photopea** (free, in the browser) or Photoshop.

For each thing that should move:

1. Select it (Magic Wand / Object Selection / Lasso) and **copy it to a new layer**.
2. On the painting layer underneath, **fill the hole** it leaves (Content-Aware / Generative Fill), so nothing doubles up when it sways.
3. Export the layer as a **transparent PNG at the full canvas size** (same width × height as the painting; don't crop it).

| File | What | How it moves |
|---|---|---|
| `char-head.png` | your head + headphones | nods to the beat |
| `char-body.png` | your body / hoodie | breathes |
| `plant-*.png` | each plant you want alive | sways from its pot / hook |
| `curtain-*.png` | curtains, if any | drift |

Anything you don't cut out simply stays still, which is fine.

Then save the painting itself (with the holes filled) as `room.png`.

---

## 3. The depth map

This is what makes the room feel 3D when you move the mouse.

1. Go to a free **Depth Anything** web demo (search "Depth Anything V2 Hugging Face").
2. Upload `room.png` and download the grayscale result.
3. **White = near, black = far.** If yours is the other way round, invert it.
4. Save it as `depth.png` (any size; it gets scaled).

---

## 4. Hand it over

Send me `room.png`, `depth.png` and any `char-*` / `plant-*` / `curtain-*`
layers. A first batch of just `room.png` + `depth.png` is enough to see it live.

### Or drop it in yourself

1. Put the files in `public/room/art/` (WebP is smaller; PNG works too).
2. In `src/components/room/scene/scene.json`, point `textures.base`, `textures.depth` and each `layers[].src` at them, and set `size` to the painting's pixel size.
3. Run `npm run dev` and open `http://localhost:5173/#/?edit=1`. In the editor, trace:
   - each **hotspot** (the clickable outline of an object) and drag its round tag to where the label should sit,
   - the **window panes** (the glass shows the live sky),
   - the **screens** (four corners each),
   - the **glows** (lamp, screens, string lights),
   - the **layer pivots** (where each moving layer is anchored).
4. Press **Copy scene JSON** and paste it over `scene.json`.
