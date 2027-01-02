// biome-ignore-all lint/style/noMagicNumbers: Sample times and angles during the spin.
import { expect, test } from '@jest/globals'
import { Bone, Group, MathUtils, PerspectiveCamera, Vector2 } from 'three'
import { frameShot } from './camera'
import { createHairMotion } from './hair'
import { frameFade } from './miyuShader'
import { cues } from './motion'

test.each([
  [1, 0.13, 0.36],
  [1.5, 0.07, 0.275],
  [2, 0.01, 0.19],
  [4, 0.01, 0.19],
  [5, 0.13, 0.36],
])('the stacked canvas matches the poster fade at %s', (time, bottom, top) => {
  for (const size of [640, 768, 1280]) {
    const fade = frameFade(new Vector2(), time, true, size)
    expect(fade.x / size).toBeCloseTo(bottom)
    expect((fade.x + 1 / fade.y) / size).toBeCloseTo(top)
  }
})

test('the salute and landscape frames stay opaque to the bottom edge', () => {
  for (const time of [0, 1, 2, 3]) {
    const fade = frameFade(new Vector2(), time, false, 768)
    expect(-fade.x * fade.y).toBeGreaterThanOrEqual(1)
  }
  for (const time of [0, 2.9, 3]) {
    const fade = frameFade(new Vector2(), time, true, 768)
    expect(-fade.x * fade.y).toBeCloseTo(1)
  }
})

test.each([false, true])(
  'the camera rises without orbiting the spinning rig (stacked: %s)',
  (stacked) => {
    const camera = new PerspectiveCamera()
    for (let frame = 0; frame <= 60; frame++) {
      frameShot(camera, cues.latest + frame / 60, stacked)
      const yaw = Math.atan2(camera.position.x, camera.position.z)
      expect(Math.abs(MathUtils.radToDeg(yaw))).toBeLessThan(5)
    }
    expect(camera.position.y).toBeGreaterThan(1.5)
  },
)

test('the spin keeps baked hair poses and hands off to the breeze at rest', () => {
  const scene = new Group()
  const head = new Bone()
  head.name = 'C_Head'
  const tip = new Bone()
  tip.name = 'Hair_5_6'
  scene.add(head)
  head.add(tip)
  const hair = createHairMotion(scene)
  hair(0, cues.latest, 0)
  tip.rotation.set(0.3, 0, -0.2)
  hair(0.016, 1.6, 0)
  expect(tip.rotation.x).toBeCloseTo(0.3)
  expect(tip.rotation.z).toBeCloseTo(-0.2)
  hair(0.032, cues.profile, 0)
  expect(tip.rotation.z).toBeCloseTo(0)
  hair(0.048, cues.profile, 1)
  expect(tip.rotation.z).not.toBeCloseTo(0, 4)
})

test('the brushing hand controls only the two locks at the right temple', () => {
  const head = new Bone()
  head.name = 'C_Head'
  const locks = [1, 2, 3, 4].map((strand) => {
    const lock = new Bone()
    lock.name = `Hair_${strand}_1`
    lock.rotation.set(0.3, 0, -0.2)
    head.add(lock)
    return lock
  })
  const hair = createHairMotion(head)
  hair(0.016, 3.48, 1)
  expect(locks.map((lock) => lock.rotation.x === 0.3)).toEqual([
    false,
    true,
    true,
    false,
  ])
  hair(0.032, cues.profile, 0)
  for (const lock of locks) expect(lock.rotation.z).toBeCloseTo(0)
})
