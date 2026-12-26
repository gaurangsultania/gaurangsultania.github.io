# Your room: photo guide and art brief

The new room starts from **photos of your real room**, painted in the style of an
animated film background. Your layout and your things are what make it look like
yours, so the photos matter more than the prompt.

## 1. Take the photos

Landscape, normal 1x lens (not ultra-wide), phone held level at chest height.

| Shot | How |
|---|---|
| **The main one** | From the doorway at dusk, lamps and screens on, sky still blue. Whole room in frame, with the window visible |
| Same spot, daylight | Lamps off. Shows the real shapes and colours |
| Desk and screens | Close, from the front |
| Music gear | Laptop, keyboard, mic, speakers, guitar |
| Wall or pinboard | Straight on |
| Bed, shelves, books | One each |
| Window view | What you actually see outside |
| 5 to 10 small things | Whatever is only yours: mug, shoes, toys, tickets |

Leave a little mess. A tidy, evenly lit room is what makes AI images look fake.

**Clear these out of view first:** papers, post, addresses, ID cards, medicines,
other people, and private messages on screens.

Try to have these five visible and not overlapping. Each one opens a section:

| Thing | Opens |
|---|---|
| Music gear | Music |
| Photos on a wall or board | Photos |
| Books, or the bed | Reading |
| Main screen or whiteboard | Product |
| Second laptop or screen | Technology |

Keep them away from the outer 10% of the frame, because phones crop it.

## 2. Turn the main photo into a painting

Use a tool that **edits an image you upload** (Gemini, ChatGPT, or Midjourney's
editor). Upload the dusk photo and paste:

```
Repaint this photo as a hand-painted background from a Japanese animated
feature film. Keep the exact camera angle, room layout, proportions and every
object where it is. Do not add, remove, tidy or duplicate anything.

Painted in gouache with visible brushwork and soft edges. No black outlines.
Shapes are defined by light and colour, not lines. Real materials: wood grain,
creased fabric, scuffed paint, dust, worn edges. Dusk outside, one or two warm
lamps inside, believable falloff into dark corners, soft contact shadows.
Muted, natural colours. No neon purple or pink wash, no glow around objects.

Leave every screen, poster, photo, book cover and note as a plain, softly lit
blank surface with no text or pictures. No people. 16:9.
```

The blanks are deliberate. AI fills them with scribbles, so the site puts the real
things there instead.

If the result drifts, ask for one fix at a time:

- "The desk moved. Match the photo's layout exactly."
- "Remove all black outlines."
- "Less saturated. Match the photo's colours."
- "The window view changed. Paint the one in the photo."

Make 6 to 10 versions and keep the best 3 or 4. Choose the one that looks most
like *your room*, not the prettiest.

## 3. Send these

1. The original photos
2. Your best 3 or 4 paintings, at the largest size the tool gives
3. 4 to 12 photos you took, for the pinboard
4. A screenshot of a real music session, for the laptop

Don't upscale or crop anything yet. The final painting should end up at least
3840 px wide, and that comes after one is chosen.

## 4. What happens next

- Real photos, a real slide and the real session go onto the blank surfaces
- Colour and grain are evened out, so it reads as one painting
- A depth map is made, for the 3D effect. Any free Depth Anything demo does it:
  upload the final painting; white is near, black is far
- Objects, window, screens and lights are traced again

For developers: files go in `public/room/art/`, and everything traced lives in
`src/components/room/scene/scene.json`. Run `npm run dev` and open
`http://localhost:5173/#/?edit=1` to trace visually, then use **Copy scene JSON**.
The case study header (`.case-scene` in `src/pages/project-detail.css`) crops the
same painting, so check it as well.
