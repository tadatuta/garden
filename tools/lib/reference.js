import { panels } from '../../src/world/marks.js'

// Fetch just the visible tiles of the source. Zoom about the cursor.
export function reference(canvas, key) {
  const [, u, v] = panels.flatMap(([, marks]) => marks).find(([name]) => name === key)
  const cache = new Map()
  const ctx = canvas.getContext('2d')
  let x = u,
    y = v,
    span = key === 'throne' ? 232 : 285
  function draw() {
    const w = (canvas.width = canvas.clientWidth),
      h = (canvas.height = canvas.clientHeight)
    if (!w || !h) return
    const scale = h / span,
      n = scale > 4 ? 16 : scale > 2 ? 8 : 4
    const dx = 1800 / n,
      dy = 1024 / n
    for (let i = 0; i < n * n; i++) {
      const l = Math.round(w / 2 + ((i % n) * dx - x) * scale),
        t = Math.round(h / 2 + (Math.floor(i / n) * dy - y) * scale)
      if (l > w || t > h || l + dx * scale < 0 || t + dy * scale < 0) continue
      const src = './atlas/' + 900 * n + '-' + i + '.webp'
      if (!cache.has(src)) {
        const img = new Image()
        cache.set(src, img)
        img.onload = draw
        img.src = src
      }
      const img = cache.get(src)
      if (img.naturalWidth) canvas.dataset.loaded = 'yes'
      if (img.naturalWidth) ctx.drawImage(img, l, t, Math.ceil(dx * scale) + 1, Math.ceil(dy * scale) + 1)
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    const next = Math.min(1024, Math.max(40, span * Math.exp(e.deltaY * 0.001)))
    x += ((e.offsetX - canvas.width / 2) * (span - next)) / canvas.height
    y += ((e.offsetY - canvas.height / 2) * (span - next)) / canvas.height
    span = next
    draw()
  }
  canvas.onpointermove = (e) => {
    if (e.buttons) {
      x -= (e.movementX * span) / canvas.height
      y -= (e.movementY * span) / canvas.height
      draw()
    }
  }
  new ResizeObserver(draw).observe(canvas)
}
