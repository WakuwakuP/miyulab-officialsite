// Still poses occupy the first three integer times in both GLB tracks.
export const cues = { latest: 1, profile: 2, top: 0 }
// The two halves meet on the salute.
export const loopEnd = cues.profile + 1
export type Scene = keyof typeof cues

// Same breakpoint as the article grid and the poster's <source>.
export const stackedLayout = '(aspect-ratio < 1/1), (width < 640px)'

const halfway = 0.5
// biome-ignore lint/style/noMagicNumbers: Cubic smoothstep.
const smoothstep = (t: number) => t * t * (3 - 2 * t)
const ease = (top: number, height: number) => {
  // Fractional card heights can leave a snapped section a fraction of a CSS
  // pixel from zero. Use the exact cue so the renderer draws the still frame.
  if (top < 1) return 1
  if (top > height - 1) return 0
  return smoothstep(1 - top / height)
}

// Use the actual section positions so a tall article panel has time to scroll
// past the reader before the second movement starts.
export const scrollTime = (
  latestTop: number,
  profileTop: number,
  height: number,
) => ease(latestTop, height) + ease(profileTop, height)

// The browser rounds the viewport and sections sized with 100svh separately.
// Allow one CSS pixel of drift, but keep taller sections freely scrollable.
export const panelsFit = (
  viewport: number,
  stage: number,
  articles: number,
  profile: number,
) => stage > 0 && Math.max(stage, articles, profile) <= viewport + 1

// The GLB and camera use the same six one-second shots. Each starts at
// its array index. Adjacent shots share an exact pose, including the hands.
const { top, latest, profile } = cues
const settleMs = 68
const returnSettleMs = 34
// Ease the faster return shots from the start of the weight shift. This is
// also the frame where the saluting hand reaches the brow from profile.
// biome-ignore lint/style/noMagicNumbers: Keyframe in the GLB.
const recoilStart = 19 / 24
const shots = [
  { from: top, ms: 720, to: latest },
  { from: latest, ms: 810, to: profile },
  { from: profile, ms: 690, recoilMs: 290, to: top },
  { from: top, ms: 890, to: profile },
  { from: profile, ms: 560, recoilMs: 168, to: latest },
  { from: latest, ms: 540, recoilMs: 176, to: top },
].map((shot) => ({
  ...shot,
  direct: Math.abs(shot.to - shot.from) > 1,
  // A short tail keeps the return gesture and the arriving content together.
  settle: shot.to < shot.from ? returnSettleMs : settleMs,
}))

// Fold only the layout coordinates. The camera and skeleton keep separate
// shots for each direction.
export const layoutTime = (time: number) => Math.min(time, shots.length - time)

// The hair sweep eases directly into profile. On narrow screens only the
// two salutes have a separate recovery after the pose lands.
type Shot = (typeof shots)[number]
const hasRecoil = (shot: Shot, stacked: boolean) =>
  shot.to === top || (!stacked && (shot.from === latest || shot.to === latest))

// Let the body settle against a stationary camera and layout. Keep the wide
// framing through the turn so the tips of the hair stay in view.
const saluteLock = 0.725
const spinFramingStart = 0.665
const spinLock = 0.87
const frameLock = 0.83
export function framingTime(time: number, stacked = false) {
  const index = Math.floor(time)
  const shot = shots[index]
  if (!(shot && hasRecoil(shot, stacked))) return time
  const phase = time - index
  if (index === profile) return profile + Math.min(1, phase / saluteLock)
  const spin = index === latest
  const start = spin ? spinFramingStart : halfway
  const end = spin ? spinLock : frameLock
  if (phase <= start) return time
  if (phase >= end) return index + 1
  // Match the incoming speed and ease to zero at the hold.
  const t = (phase - start) / (end - start)
  return (
    index + start + (1 - start) * smoothstep(t) + (phase - start) * (1 - t) ** 2
  )
}

export const sceneAt = (time: number): Scene => {
  const position = layoutTime(time)
  if (position < halfway || position >= loopEnd - halfway) return 'top'
  return position < latest + halfway ? 'latest' : 'profile'
}

const maxStep = 0.13
const fastTurnStep = 0.055
const epsilon = 0.001
const nearPose = 0.75
const turnStart = 0.22
// Keep small steps through the final dip, even on a slow frame.
const turnEnd = 0.96
const interruptMs = 320

// Scroll targets can be fractional. Wait for the current gesture to reach
// a pose before changing clips so small trackpad corrections stay continuous.
export const atTarget = (time: number, target: number) =>
  Math.abs(layoutTime(time) - target) < Number.EPSILON * shots.length

function departure(time: number, target: number) {
  const destination = Number.isInteger(target)
    ? target
    : time + Math.sign(target - time)
  return shots.findIndex(
    (shot) => shot.from === time && shot.to === destination,
  )
}

function frameLimit(phase: number, dt: number, ms: number, recoilMs?: number) {
  const turning = phase > turnStart && phase < turnEnd
  let step = dt / ms
  if (recoilMs) {
    // Split a frame that straddles the change of pace.
    const lead = Math.max(0, recoilStart - phase)
    const recoil = dt - lead * ms
    if (recoil > 0) step = lead + (recoil / recoilMs) * (1 - recoilStart)
  }
  return Math.min(step, turning ? fastTurnStep : maxStep)
}

function targetPhase(shot: Shot, phase: number, target: number) {
  // A skip across the article panel can be cancelled until its midpoint.
  if (shot.direct) return Number(target === shot.to || phase >= halfway)
  return Math.max(0, Math.min(1, (target - shot.from) / (shot.to - shot.from)))
}

export function approach(
  time: number,
  target: number,
  dt: number,
  stacked = false,
) {
  if (atTarget(time, target) || dt <= 0) return time
  const starting = Number.isInteger(time)
  const index = starting ? departure(time, target) : Math.floor(time)
  const shot = shots[index]
  const phase = starting ? 0 : time - index
  const wanted = targetPhase(shot, phase, target)

  // When the next gesture arrives just before a pose lands, finish the
  // last few frames quickly and depart on the new, independently keyed shot.
  const finish = phase >= nearPose && wanted === 0
  const to = finish ? 1 : wanted
  const remaining = Math.abs(to - phase)
  const interrupted = finish || (shot.direct && to === 0)
  const step = Math.min(
    interrupted ? remaining : remaining * (1 - Math.exp(-dt / shot.settle)),
    frameLimit(
      phase,
      dt,
      interrupted ? interruptMs : shot.ms,
      !interrupted && hasRecoil(shot, stacked) ? shot.recoilMs : undefined,
    ),
  )
  if (remaining - step >= epsilon)
    return index + phase + Math.sign(to - phase) * step
  if (to === 0) return shot.from
  if (to === 1) return shot.to
  return index + to
}
