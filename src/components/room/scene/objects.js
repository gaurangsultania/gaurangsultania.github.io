export const GLASS = 6 // the window's number in the objects map, after the five corners

// Which object is where, to the pixel: click areas and the hover light come from it.
export function readObjects(img) {
  const { width: w, height: h } = img
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const px = ctx.getImageData(0, 0, w, h).data
  const map = new Uint8Array(w * h)
  for (let i = 0; i < map.length; i++) map[i] = Math.round(px[i * 4] / 36)

  // one object's shape as a picture: r = the shape, g = a soft halo round it
  const shape = (number, canvas, halo) => {
    canvas.width = w
    canvas.height = h
    const out = canvas.getContext('2d')
    const data = out.createImageData(w, h)
    for (let i = 0; i < map.length; i++) {
      if (map[i] !== number) continue
      data.data[i * 4] = 255
      data.data[i * 4 + 3] = 255
    }
    out.putImageData(data, 0, 0)
    // round off the pixel steps along its edge
    out.filter = 'blur(1.5px)'
    out.globalCompositeOperation = 'copy'
    out.drawImage(canvas, 0, 0)
    out.filter = 'none'
    out.globalCompositeOperation = 'source-over'
    if (halo) {
      const soft = document.createElement('canvas')
      soft.width = w
      soft.height = h
      const s = soft.getContext('2d')
      s.filter = `blur(${halo}px)`
      s.drawImage(canvas, 0, 0)
      s.drawImage(canvas, 0, 0)
      s.filter = 'none'
      s.globalCompositeOperation = 'source-in'
      s.fillStyle = '#00ff00'
      s.fillRect(0, 0, w, h)
      out.globalCompositeOperation = 'lighter'
      out.drawImage(soft, 0, 0)
    }
    out.globalCompositeOperation = 'destination-over'
    out.fillStyle = '#000'
    out.fillRect(0, 0, w, h)
  }

  const box = (number) => {
    let [x0, y0, x1, y1] = [w, h, 0, 0]
    for (let i = 0; i < map.length; i++) {
      if (map[i] !== number) continue
      const x = i % w
      const y = (i - x) / w
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
    return [x0 / w, y0 / h, x1 / w, y1 / h]
  }

  // the object at a point, or the nearest one within `reach` (uv, sideways)
  const at = ([u, v], reach = 0) => {
    const cx = Math.round(u * w - 0.5)
    const cy = Math.round(v * h - 0.5)
    const R = Math.round(reach * w)
    let best = 0
    let near = Infinity
    for (let y = Math.max(0, cy - R); y <= Math.min(h - 1, cy + R); y++) {
      for (let x = Math.max(0, cx - R); x <= Math.min(w - 1, cx + R); x++) {
        const n = map[y * w + x]
        if (!n || n === GLASS) continue
        const d = (x - cx) ** 2 + (y - cy) ** 2
        if (d <= R * R && d < near) {
          near = d
          best = n
        }
      }
    }
    return best
  }
  return { shape, box, at }
}
