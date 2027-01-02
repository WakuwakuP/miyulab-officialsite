import { MathUtils, type Object3D, Vector3 } from 'three'
import { cues, layoutTime, loopEnd } from './motion'

const strandName = /^Hair_(\d+)_(\d+)$/
const sideLocks = 4
const rightTemple = new Set(['Hair_2_1', 'Hair_3_1'])
const maxDelta = 0.18
const simulationHz = 120
const maxStep = 1 / simulationHz
const stiffness = 185
const damping = 14
const travel = 0.26
const turnRadius = 0.1
const maxSwing = 0.115
const windStrength = 0.038
const windFrequency = 3.8
const phaseDelay = 0.32
const lift = 0.34

interface HairJoint {
  atTemple: boolean
  bone: Object3D
  segment: number
  strand: number
  x: number
  speed: number
}

function follow(joint: HairJoint, target: number, dt: number) {
  if (!dt || dt > maxDelta) {
    joint.x = target
    joint.speed = 0
    return
  }
  const lag = 1 + joint.segment * phaseDelay
  for (let left = dt; left > 0; left -= maxStep) {
    const step = Math.min(maxStep, left) / lag
    joint.speed +=
      ((target - joint.x) * stiffness - joint.speed * damping) * step
    joint.x += joint.speed * step
  }
}

// The clip animates the roots of the long hair. Each successive joint follows
// with more lag. Side locks have a single joint, close to the face.
export function createHairMotion(scene: Object3D) {
  const head = scene.getObjectByName('C_Head')
  const joints: HairJoint[] = []
  scene.traverse((bone) => {
    const match = strandName.exec(bone.name)
    if (!match) return
    const strand = Number(match[1])
    const segment = Number(match[2])
    if (strand > sideLocks && segment === 1) return
    const atTemple = rightTemple.has(bone.name)
    joints.push({ atTemple, bone, segment, speed: 0, strand, x: 0 })
  })
  const point = new Vector3()
  const facing = new Vector3()
  let previous: number | undefined

  return (now: number, time: number, breeze: number) => {
    if (!head) return
    // During the spin the GLB owns every hair joint. Reset the spring so
    // the last turn cannot kick the hair again when the profile settles.
    if (time > cues.latest && time < cues.profile) {
      previous = undefined
      return
    }
    head.getWorldPosition(point)
    head.getWorldDirection(facing)
    const target =
      point.x -
      facing.x * turnRadius -
      travel * Math.max(0, 1 - Math.abs(layoutTime(time) - 1))
    const dt = previous === undefined ? 0 : now - previous
    previous = now
    const brushing = time > loopEnd && time < loopEnd + 1
    for (const joint of joints) {
      const { strand, segment, bone } = joint
      // Only the two locks touched by the hand follow the baked sweep.
      if (brushing && joint.atTemple) {
        joint.x = target
        joint.speed = 0
        continue
      }
      follow(joint, target, dt)
      const wave = Math.sin(
        now * windFrequency - phaseDelay * (segment + strand),
      )
      const swing = MathUtils.clamp(joint.x - target, -maxSwing, maxSwing)
      const wind = windStrength * breeze * wave
      const angle = swing + wind
      bone.rotation.set(-Math.abs(angle) * lift, 0, angle)
    }
  }
}
