import { Matrix4 } from 'three'
import { bay, react as huff } from './bay.js'
import { bearer } from './bearer.js'
import { bear } from './balance.js'
import { ivorySteed, react as neigh } from './ivory.js'
import { front } from './front.js'
import { back } from './back.js'
import { dun, react as bray } from './dun.js'
import { fowler } from './fowler.js'
import { hart, react as call } from './hart.js'
import { reed } from './reed.js'
import { ivoryBird } from './ivoryBird.js'

// Follow the actual plane of the wickerwork, including the rider's roll.
// The head basis is in units of metres. Feet on the perch, beak forward.
function perch(w, rider, group) {
  const a = rider.actor,
    { face } = a.body
  const bird = ivoryBird(w)
  group.add(bird)
  const rest = face.frame
    .clone()
    .multiply(new Matrix4().makeTranslation(0, 1.19 * face.h, -0.057 * face.h))
  rest.multiply(new Matrix4().makeRotationY(-Math.PI / 2))
  const pose = new Matrix4()
  const balance = () => {
    pose.multiplyMatrices(rider.matrix, a.b[face.slot]).multiply(rest)
    pose.decompose(bird.position, bird.quaternion, bird.scale)
    bird.scale.setScalar(0.552)
    bird.updateWorldMatrix(false, false)
  }
  balance()
  const act = a.update
  a.update = (actor, t, eye, d) => {
    act(actor, t, eye, d)
    balance()
  }
}

const inner = [
  { name: 'Единорог с серебряной гривой', finish: ivorySteed, react: neigh, ahead: front, behind: back },
  { name: 'Гнедая со звездой', finish: bay, react: huff, ahead: bearer, offering: bear },
  { name: 'Светлый осёл с крестом на спине', finish: dun, react: bray, ahead: fowler, offering: perch },
  { name: 'Олень с белой проточиной', finish: hart, react: call, ahead: reed },
]
export const train = [inner, []]
