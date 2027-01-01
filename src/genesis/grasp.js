import { Quaternion } from 'three'
import { blessing } from './gesture.js'

// The two wrists form a single gesture in the coordinate system of the panel.
// Move them together. Independent breathing is absorbed at the elbows by IK.
export function grasp({ q, arm, t, role, span, axis, v }) {
  if (role === 'adam') return
  const creator = role === 'creator'
  const lift = 1.4 * blessing(t)
  if (creator) {
    arm('Left', [636, 302.4 - lift, 106], [622, 248, 24], [0.79, -0.55, 0.17], [0.32, -0.91, -0.1])
    // Share pronation across the nearly extended arm. Rotating around each
    // segment's rest axis preserves the elbow and wrist anchors.
    q.LeftArm.multiply(axis(span('LeftArm', 'LeftForeArm'), 0.7))
    q.LeftForeArm.multiply(axis(span('LeftForeArm', 'LeftHand'), 0.7))
  } else {
    arm('Right', [659, 332 - lift, 90], [720, 317, 27], [-0.62, -0.78, 0.63], [-0.87, 0.35, -0.39])
    q.RightForeArm.multiply(axis(span('RightForeArm', 'RightHand'), 0.22))
  }

  // Aim each phalanx from the same palm frame, preserving the native
  // metacarpal fan and lengths. The Creator's thumb passes behind Eve's wrist.
  const hand = creator ? 'LeftHand' : 'RightHand'
  const aim = (key, end, next) => {
    const from = span(key, end).applyQuaternion(q[hand]).normalize()
    q[key] = new Quaternion().setFromUnitVectors(from, next.normalize()).multiply(q[hand])
  }
  if (creator) {
    aim(hand + 'Thumb1', hand + 'Thumb2', v(0.32, -0.06, -0.95))
    aim(hand + 'Thumb2', hand + 'Thumb3', v(0.54, -0.4, -0.76))
    aim(hand + 'Thumb3', hand + 'ThumbEnd', v(0.78, -0.78, -0.01))
  } else {
    aim(hand + 'Thumb1', hand + 'Thumb2', v(-0.63, -0.45, 0.76))
    aim(hand + 'Thumb2', hand + 'Thumb3', v(-0.68, -0.48, 0.72))
    aim(hand + 'Thumb3', hand + 'ThumbEnd', v(-0.76, -0.27, 0.74))
  }

  // Eve's fingers open slightly in response to the blessing.
  const release = 0.075 * blessing(t - 1.52)
  for (const [i, finger] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) {
    const n = hand + finger
    for (let k = 0; k < 3; k++) {
      const to = creator
        ? v(
            [0.81, 0.57, 0.26][k],
            -0.42 - 0.055 * k - [0.035, 0.013, -0.032, 0.123][i],
            -0.52 - 0.43 * k - 0.004 * i
          )
        : v(
            -0.31 - 0.18 * k - [0.03, 0.13, 0.1, 0.14][i],
            -0.82 + 0.14 * k - release,
            0.29 + 0.11 * k - release
          )
      aim(n + (k + 2), n + (k === 2 ? 'End' : k + 3), to)
    }
  }
}
