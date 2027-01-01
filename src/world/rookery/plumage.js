// Undersides and backs have no source pixels. Colours are sampled by feather
// tract, so a crest, mask or stripe continues around a head in three dimensions.
import { clamp, mix } from '../../paint.js'
import { coverts } from './coverts.js'
import { sheet, perch } from './register.js'

const bands = {
  finch: (x, y) =>
    x < 842
      ? y < 980
        ? 0x302b1e
        : 0xc6ae72
      : y < 761 && x < 1070
        ? 0x756643
        : y < 840
          ? 0xd1bc91
          : 0xe5dab7,
  mantle: (x, y) => (y < 839 && x > 928 ? 0x867351 : y > 939 && x > 803 ? 0xd3b95b : 0x211f1c),
  mask: (x, y) =>
    x < 1103
      ? y > 700
        ? 0x7f693e
        : 0x191710
      : y > 722 || (x < 1128 && y > 675)
        ? 0xe2d4b0
        : y < 611
          ? 0x422314
          : 0xa13914,
  emerald: (x, y) => (x < 789 ? 0xc5b784 : y < 1086 ? 0x38441c : 0x2c2f16),
  mallard: (x, y) => (x > 703 ? 0x80633e : y > 1119 ? 0xb7ac90 : y < 1040 ? 0x816743 : 0x5d4728),
  drake: (x, y) =>
    y < 1049 ? 0x83643e : y < 1081 || x > 595 ? 0x58401d : y < 1106 ? 0x272419 : 0xc9b992,
  king: (x, y) => (x < 278 || y > 951 ? 0x12526a : y < 736 ? 0xe5b878 : 0xc08243),
  cobalt: (x, y) => (x < 240 ? 0x134962 : x < 285 ? 0x11586c : x < 317 ? 0x485322 : 0x6f7721),
  cap: (x, y) => (y < 618 ? 0x13200e : y < 660 && x < 325 ? 0x4c5c28 : y < 694 ? 0xeee0b3 : 0xca995d),
  honey: (x, y) => (x < 457 || y > 694 ? 0x79632a : x > 666 ? 0xefe1b5 : 0xc7b251),
  cinnamon: (x, y) =>
    y < 331 || (x < 680 && y < 359) ? 0xa53a1c : y < 359 ? 0xb27c3d : x < 674 ? 0xb7ab50 : 0xe9debb,
  tawny: (x, y) => (y > 770 && x > 608 ? 0xd4c3a1 : x > 615 ? 0xc69a63 : 0x80694e),
  buff: (x, y) => (x < 779 && y < 594 ? 0x88785e : x > 824 && y > 561 ? 0xebd5a6 : 0xd0a064),
  hoopoe: (x, y) =>
    y < 481 ? 0x827052 : y < 584 ? 0xb3a382 : y < 666 ? 0x676552 : y < 782 ? 0x25221b : 0x181716,
  crest: (x, y) => (y < 432 ? 0x8e774f : y > 465 ? 0xd8c9a6 : 0x8e8562),
  shadow: (x, y) => (y < 204 ? 0x2c2313 : y < 300 ? 0x685537 : 0x45351d),
  teal: (x, y) => (y < 335 ? 0x736247 : y < 437 ? 0x98815a : y < 641 ? 0x603919 : 0x382c1f),
  owl: (x, y) => (y < 1156 ? 0x3f2c18 : y < 1272 ? 0x785629 : 0x59431d),
  ruff: (x, y) => (x > 41 && x < 196 && y < 1420 ? 0x8d724f : 0x574326),
}
const small = new Set(['cap', 'mask', 'emerald', 'buff', 'cinnamon', 'crest', 'owl'])
const hidden = (name, u, v, z) => {
  switch (name) {
    case 'king':
      return Math.min(clamp((u - 285) / 68), clamp((966 - v) / 54))
    case 'finch':
      return Math.max(clamp((u - 922) / 48), clamp((v - 963) / 24))
    case 'mallard':
      return clamp((v - 936) / 66)
    case 'owl':
    case 'ruff':
      return clamp(z * 3)
    case 'teal':
    case 'shadow':
      return clamp((u - 11) / 29) * clamp(v / 30)
    case 'hoopoe':
      return Math.max(clamp((611 - v) / 44), clamp((195 - u) / 32) * clamp((625 - v) / 33))
    default:
      return 1
  }
}
export function plume(s, name, axis, rows, c, segments = 32, remap = null) {
  const skin = s.loft(axis, rows, c, segments, remap)
  const g = s.shapes.at(-1)
  const { position, normal, dye, brush, uv } = g.attributes
  const bill = typeof name === 'number',
    quill = name === 'quill'
  const fine = small.has(name)
  const loops = bill ? 1 : quill ? 1 : fine ? 5 : 6
  let length = 0
  for (let i = 0; i < position.count; i++) {
    const ring = i % (segments + 1)
    const j = (i - ring) / (segments + 1)
    if (!ring && j) {
      const k = i - segments - 1
      const mid = (i, f) => (f.call(position, i) + f.call(position, i + segments / 2)) * 0.5
      length += Math.hypot(
        ...[position.getX, position.getY, position.getZ].map((f) => mid(i, f) - mid(k, f))
      )
    }
    const [u, v] = [uv.getX(i) * sheet[0], (1 - uv.getY(i)) * sheet[1]]
    const z = Math.sin((Math.PI * 2 * ring) / segments)
    const x = position.getX(i),
      y = position.getY(i) - perch.y,
      d = position.getZ(i) - perch.z
    const incidence =
      Math.abs(normal.getX(i) * x + normal.getY(i) * y + normal.getZ(i) * d) / Math.hypot(x, y, d)
    if (!quill) {
      const feather = bill ? name : bands[name](u, v)
      const cut = clamp((incidence - 0.065) / 0.46) * clamp((Math.abs(z) - 0.06) / 0.36)
      const keep = (bill ? 0.69 : hidden(name, u, v, z)) * cut * clamp(dye.getW(i) + 0.04)
      const tint = (shift, old) => mix(((feather >> shift) & 255) / 255, old, 0.19 * (1 - dye.getW(i)))
      dye.setXYZW(i, tint(16, dye.getX(i)), tint(8, dye.getY(i)), tint(0, dye.getZ(i)), keep)
    }
    // Integral repeats around each ring keep the join continuous. Use the
    // distance along the spine instead of the projected pixel spacing.
    const width = (ring / segments) * loops
    const along = length * (fine ? 2.32 : bill ? 1.2 : 1.16) * (axis === 'x' ? -1 : 1)
    brush.setXYZW(i, width, along, bill || quill ? 2 : 1, fine ? 0.88 : 1)
  }
  coverts(
    s,
    g,
    name,
    segments,
    ['drake', 'cobalt', 'mantle'].includes(name) &&
      rows[0][3] > { drake: 7.14, cobalt: 6.97, mantle: 9.12 }[name]
  )
  return skin
}
