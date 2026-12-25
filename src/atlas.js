const clamp = (x, a, b) => Math.min(Math.max(x, a), b)
export function initAtlas() {
  const box = document.querySelector('#tiles'),
    fit = document.querySelector('#fit')
  const cache = new Map(),
    hands = new Map()
  const ratio = 1024 / 1800
  let w,
    h,
    unit,
    scale = 1,
    x = 0,
    y = 0
  function draw() {
    if (!w || !h) return
    const W = unit * scale,
      H = W * ratio
    const dx = Math.abs(w - W) / 2,
      dy = Math.abs(h - H) / 2
    x = W > w ? clamp(x, -dx, dx) : 0
    y = H > h ? clamp(y, -dy, dy) : 0
    const left = (w - W) / 2 + x,
      top = (h - H) / 2 + y
    const visible = new Set()
    for (const n of [2, 4, 8, 16]) {
      const tw = W / n,
        th = H / n
      for (let i = Math.max(0, Math.floor(-left / tw)); i < Math.min(n, (w - left) / tw); i++) {
        for (let j = Math.max(0, Math.floor(-top / th)); j < Math.min(n, (h - top) / th); j++) {
          const id = n * 900 + '-' + (j * n + i)
          visible.add(id)
          if (!cache.has(id)) {
            const img = new Image()
            img.src = './atlas/' + id + '.webp'
            img.alt = ''
            img.style.zIndex = n
            box.append(img)
            cache.set(id, img)
          }
          const style = cache.get(id).style
          style.left = left + i * tw + 'px'
          style.top = top + j * th + 'px'
          style.width = tw + 0.55 + 'px'
          style.height = th + 0.55 + 'px'
        }
      }
      if (tw * Math.min(2, devicePixelRatio) < 900) break
    }
    for (const [id, img] of cache)
      if (!visible.has(id)) {
        img.remove()
        cache.delete(id)
      }
    fit.textContent = Math.round(scale * 100) + '%'
  }
  function zoom(f, px = 0, py = 0) {
    const next = clamp(scale * f, 1, Math.max(12, 14400 / unit))
    x = px + ((x - px) * next) / scale
    y = py + ((y - py) * next) / scale
    scale = next
    draw()
  }
  function focus(u = 0.5, v = 0.5, s = 1) {
    scale = Math.max(1, s)
    x = (0.5 - u) * unit * scale
    y = (0.5 - v) * unit * ratio * scale
    draw()
  }
  new ResizeObserver(() => {
    w = box.clientWidth
    h = box.clientHeight
    unit = Math.min(w * 0.98, h / ratio)
    draw()
  }).observe(box)
  function relative(e) {
    return [e.clientX - w / 2, e.clientY - box.getBoundingClientRect().top - h / 2]
  }
  box.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.0016), ...relative(e))
  }
  box.ondblclick = (e) => zoom(scale > 4 ? 1 / scale : 2, ...relative(e))
  box.onpointerdown = (e) => {
    box.setPointerCapture(e.pointerId)
    hands.set(e.pointerId, relative(e))
  }
  box.onlostpointercapture = (e) => hands.delete(e.pointerId)
  box.onpointermove = (e) => {
    if (!hands.has(e.pointerId)) return
    const [a, b] = hands.get(e.pointerId),
      [c, d] = relative(e)
    hands.set(e.pointerId, [c, d])
    if (hands.size === 1) {
      x += c - a
      y += d - b
      draw()
    } else {
      const [p, q] = [...hands].find(([key]) => key !== e.pointerId)[1]
      zoom(Math.hypot(c - p, d - q) / Math.max(1, Math.hypot(a - p, b - q)), (p + a) / 2, (q + b) / 2)
    }
  }
  for (const b of document.querySelectorAll('[data-zoom]'))
    b.onclick = () => zoom(1.6 ** Number(b.dataset.zoom))
  fit.onclick = () => focus()
  for (const b of document.querySelectorAll('[data-panel]'))
    b.onclick = () => {
      const i = Number(b.dataset.panel)
      focus([0.12, 0.5, 0.88][i], 0.35, Math.max(1.6, w / (unit * (i === 1 ? 0.52 : 0.25))))
    }
  return focus
}
