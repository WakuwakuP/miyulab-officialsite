// biome-ignore-all lint/style/noMagicNumbers: Authored camera keyframes.
import {
  CubicInterpolant,
  MathUtils,
  type PerspectiveCamera,
  ZeroSlopeEnding,
} from 'three'
import { framingTime, loopEnd } from './motion'

// Camera keys share the rig's timeline. The first shot is nearly orthographic.
// Follow the wave around the shoulder, then rise above the returning hand.
// Interpolate inverse distance so perspective can change without a zoom pulse.
function interpolate(shots: number[][]) {
  const spline = new CubicInterpolant(
    new Float32Array(shots.map(([time]) => time)),
    new Float32Array(shots.flatMap((shot) => shot.slice(1))),
    shots[0].length - 1,
  )
  spline.settings = { endingEnd: ZeroSlopeEnding, endingStart: ZeroSlopeEnding }
  return spline
}

// Each move has its own spline with a resting tangent at either end.
// Keep yaw continuous within each shot. -4° and 356° meet at the profile.
function path(portrait: boolean) {
  // time, yaw, elevation, roll, inverse distance, visible span, framing x/y, target height
  const salute = portrait
    ? [0, 0, 0, 0, 1 / 14, 0.94, 0.485, 0.285, 1.137]
    : [0, 0, 0, 0, 1 / 14, 0.75, 0.5, 0.36, 1.137]
  const palm = portrait
    ? [1, 0, 0, 0, 1 / 1.2, 0.81, 0.398, 0.38, 1.135]
    : [1, 4, -7, 0, 1 / 1.1, 0.82, 0.433, 0.38, 1.125]
  const profile = [2, 356, 46, -3, 1 / 0.7, 0.618, 0.48, 0.474, 1.105]
  const home = [loopEnd, 360, ...salute.slice(2)]
  const overhead = [4, ...profile.slice(1)]
  const offer = [5, palm[1] + 360, ...palm.slice(2)]
  type Framing = [span: number, x: number, y: number]
  const crop = (wide: Framing, tall: Framing) => (portrait ? tall : wide)
  return [
    // Set the shoulder back before following the open hand to the left.
    interpolate([
      salute,
      portrait
        ? [0.16, 7, 4, -5, 1 / 5.3, 0.917, 0.493, 0.305, 1.138]
        : [0.16, 7, 4, -5, 1 / 5.3, 0.751, 0.506, 0.366, 1.138],
      portrait
        ? [0.32, -16, 5, -1, 1 / 2.26, 0.886, 0.52, 0.331, 1.136]
        : [0.32, -19, 7, 1, 1 / 2.26, 0.754, 0.515, 0.377, 1.136],
      portrait
        ? [0.49, -35, -2, 6, 1 / 1.54, 0.842, 0.531, 0.334, 1.131]
        : [0.49, -60, -2, 9, 1 / 1.54, 0.763, 0.524, 0.381, 1.131],
      portrait
        ? [0.66, -20, -9, 1, 1 / 1.36, 0.822, 0.46, 0.358, 1.129]
        : [0.66, -31, -10, 1, 1 / 1.36, 0.79, 0.478, 0.374, 1.129],
      portrait
        ? [0.83, -1, -8, -4, 1 / 1.25, 0.813, 0.404, 0.377, 1.127]
        : [0.83, -1, -8, -4, 1 / 1.25, 0.811, 0.422, 0.375, 1.127],
      palm,
    ]),
    // The rig turns through 360° while the camera rises to meet the eyes.
    // Leave room for the trailing hair as the shoulders settle in portrait.
    // biome-ignore format: One camera key per row, with landscape and portrait crops.
    interpolate([
      palm,
      [1.18, 2, -4, 2, 1 / 1.04, 0.805, 0.425, 0.41, 1.123],
      [1.34, 0, -2, 5, 1 / 0.99, 0.782, 0.438, 0.424, 1.122],
      [1.475, 0, 9, 7, 1 / 0.927, 0.758, 0.474, 0.429, 1.12],
      [1.58, 0, 20, 3, 1 / 0.872, 0.732, 0.515, 0.447, 1.117],
      [1.69, -2, 34, -4, 1 / 0.791, ...crop([0.688, 0.461, 0.467], [0.694, 0.475, 0.467]), 1.113],
      [1.835, -4, 45, -5, 1 / 0.719, ...crop([0.635, 0.484, 0.472], [0.645, 0.502, 0.472]), 1.106],
      [profile[0], profile[1] - 360, ...profile.slice(2)],
    ]),
    // Profile to salute: level out early and leave room for the raised hand.
    // biome-ignore format: One camera key per row, with landscape and portrait crops.
    interpolate([
      profile,
      [2.29, 352, 35, -3, 1 / 0.778, ...crop([0.651, 0.495, 0.455], [0.697, 0.54, 0.426]), 1.113],
      [2.575, 349, 15, -2, 1 / 1.104, ...crop([0.698, 0.504, 0.413], [0.828, 0.517, 0.354]), 1.128],
      [2.82, 356, 3, -1, 1 / 2.65, ...crop([0.738, 0.503, 0.372], [0.921, 0.494, 0.301]), 1.136],
      home,
    ]),
    // Stay on the brushing hand's side, then rise with the returning gaze.
    // biome-ignore format: One camera key per row, with landscape and portrait crops.
    interpolate([
      home,
      [3.16, 354, 1, -2, 1 / 3.1, ...crop([0.735, 0.49, 0.375], [0.90, 0.498, 0.302]), 1.14],
      [3.32, 340, 4, -5, 1 / 1.45, ...crop([0.666, 0.492, 0.405], [0.78, 0.515, 0.355]), 1.142],
      [3.49, 331, 11, -3, 1 / 1.04, ...crop([0.618, 0.52, 0.43], [0.709, 0.528, 0.386]), 1.137],
      [3.625, 335, 22, 2, 1 / 0.874, ...crop([0.608, 0.536, 0.455], [0.678, 0.542, 0.421]), 1.129],
      [3.805, 347, 39, 1, 1 / 0.735, ...crop([0.616, 0.502, 0.473], [0.635, 0.504, 0.465]), 1.112],
      overhead,
    ]),
    // Profile to articles: lower to eye level as the palm opens.
    // biome-ignore format: One camera key per row, with landscape and portrait crops.
    interpolate([
      overhead,
      [4.25, 349, 39, -1, 1 / 0.738, ...crop([0.657, 0.489, 0.465], [0.666, 0.487, 0.461]), 1.11],
      [4.54, 346, 14, 3, 1 / 0.86, ...crop([0.75, 0.479, 0.416], [0.78, 0.445, 0.415]), 1.122],
      [4.8, 359, -3, 1, 1 / 1.035, ...crop([0.813, 0.463, 0.387], [0.8, 0.411, 0.384]), 1.128],
      offer,
    ]),
    // Articles to salute: follow the shoulder, keeping the face in frame.
    // biome-ignore format: One camera key per row, with landscape and portrait crops.
    interpolate([
      offer,
      [5.23, 372, -2, -2, 1 / 1.22, ...crop([0.806, 0.465, 0.376], [0.847, 0.459, 0.362]), 1.131],
      [5.5, 382, 6, -4, 1 / 1.63, ...crop([0.778, 0.506, 0.373], [0.923, 0.515, 0.329]), 1.136],
      [5.755, 368, 2, -1, 1 / 3.48, ...crop([0.761, 0.496, 0.365], [0.953, 0.493, 0.298]), 1.137],
      [6, ...home.slice(1)],
    ]),
  ]
}

const landscape = path(false)
const portrait = path(true)
const center = 0.5

export function frameShot(
  camera: PerspectiveCamera,
  playhead: number,
  stacked: boolean,
) {
  const time = framingTime(playhead, stacked)
  const paths = stacked ? portrait : landscape
  const path = paths[Math.min(Math.floor(time), paths.length - 1)]
  const [yaw, elevation, roll, inverseDistance, span, x, y, height] =
    path.evaluate(time)
  camera.rotation.set(
    MathUtils.degToRad(-elevation),
    MathUtils.degToRad(yaw),
    MathUtils.degToRad(-roll),
    'YXZ',
  )
  camera.position.set(0, height, 0)
  camera.translateZ(1 / inverseDistance)
  camera.fov = MathUtils.radToDeg(2 * Math.atan((span * inverseDistance) / 2))
  camera.setViewOffset(1, 1, center - x, center - y, 1, 1)
}
