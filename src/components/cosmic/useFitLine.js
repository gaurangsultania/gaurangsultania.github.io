import { useLayoutEffect } from 'react'

// Keeps a line of text on one line, whatever the screen, the font or the
// visitor's text size. It measures the letters and the room there is. If they
// don't fit, the letters first move closer together, from `loose` down to `tight`
// (em), and then get smaller. The parent should centre it, e.g. flex + items-center.
export default function useFitLine(ref, { loose = 0, tight = loose } = {}) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const parent = el.parentElement
    const { style } = el
    style.maxWidth = 'none'
    style.textAlign = 'center'

    // the space after the last letter is taken back, or the line sits off centre
    const space = (em) => {
      style.letterSpacing = `${em}em`
      style.marginRight = `${-em}em`
    }
    const width = (em) => {
      space(em)
      return el.getBoundingClientRect().width + parseFloat(getComputedStyle(el).marginRight)
    }

    const fit = () => {
      const box = getComputedStyle(parent)
      const room = parent.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight)
      if (room <= 0) return
      style.whiteSpace = 'nowrap'
      style.width = 'max-content'
      style.fontSize = el.dataset.size
      const wide = width(loose)
      if (wide <= room) return
      const narrow = width(tight)
      if (narrow <= room) return space(tight + ((room - narrow) / (wide - narrow)) * (loose - tight))
      style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * room) / narrow}px`
      // a browser can be set to refuse small letters: then two lines beat a cut-off one
      if (width(tight) > room + 1) {
        space(tight)
        style.whiteSpace = 'normal'
        style.width = '100%'
        style.marginRight = '0'
      }
    }

    el.dataset.size ??= style.fontSize
    fit()
    // the parent for a new screen size, the line itself for a new text size
    let next = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(next)
      next = requestAnimationFrame(fit)
    })
    ro.observe(parent)
    ro.observe(el)
    let gone = false
    document.fonts?.ready.then(() => gone || fit())
    return () => {
      gone = true
      cancelAnimationFrame(next)
      ro.disconnect()
    }
  }, [ref, loose, tight])
}
