import { flights } from './waters/flight.js'
import { perches } from './waters/perches.js'
import { banks } from './waters/banks.js'
import { pool } from './waters/pool.js'
import { globe } from './waters/globe.js'
export function waters(scene) {
  globe(scene)
  pool(scene)
  banks(scene)
  perches(scene)
  flights(scene)
}
