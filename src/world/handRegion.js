import { hands } from './nativeHandData.js'

// Joint weights on the cuff come from the arm. Work backwards from
// the last fingertip, using the actual SOMA chart lengths for this LOD.
const layouts = hands.map(({ base, rim, charts }) => {
  const counts = charts.slice(0, 5).map(([, uv]) => atob(uv).length / 4)
  return { fingers: counts.reduce((a, b) => a + b), thumb: counts[0], palm: base - rim }
})

export function thumbRange(joints, finger) {
  let end = joints.count
  while (end && joints.getY(end - 1) !== finger) end--
  let first = end
  while (first && joints.getY(first - 1) === finger) first--
  const layout = layouts.find(({ palm, fingers }) => end - first === palm + fingers)
  if (!layout) throw new Error('Unrecognised SOMA digit layout: ' + (end - first))
  const start = end - layout.fingers
  return (i) => i >= start && i < start + layout.thumb
}
