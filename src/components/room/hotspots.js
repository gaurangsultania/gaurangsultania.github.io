import { MusicCorner, ProductCorner, TechCorner, ReadingCorner, PhotoCorner } from './art/Corners'

// The clickable corners, in paint order (back to front).
// `anchor` is where the label sits, in the room's SVG coordinates.
export const HOTSPOTS = [
  { id: 'photos', label: 'Photos', caption: 'through my lens', anchor: [531, 258], Art: PhotoCorner },
  { id: 'music', label: 'Music', caption: 'songs I make', anchor: [452, 672], Art: MusicCorner },
  { id: 'product', label: 'Product', caption: 'case studies', anchor: [1050, 592], Art: ProductCorner },
  { id: 'tech', label: 'Technology', caption: "things I've built", anchor: [1218, 668], Art: TechCorner },
  { id: 'reading', label: 'Reading', caption: "books I've read", anchor: [690, 812], Art: ReadingCorner },
]

// where the room should start scrolled to on a narrow screen (SVG x)
export const MOBILE_FOCUS_X = 1000

export const VIEWBOX = { x: 170, y: 20, w: 1260, h: 950 }
