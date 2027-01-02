// biome-ignore-all lint/style/noMagicNumbers: Sample viewport dimensions and playhead times.
import { expect, test } from '@jest/globals'
import {
  approach,
  atTarget,
  cues,
  framingTime,
  layoutTime,
  panelsFit,
  sceneAt,
  scrollTime,
} from './motion'

test('snap tolerates rounding but never traps taller panels or a hidden stage', () => {
  expect(panelsFit(1366, 1366, 1366, 1366)).toBe(true)
  expect(panelsFit(1366, 1367, 1367, 1367)).toBe(true)
  expect(panelsFit(1366, 1368, 1366, 1366)).toBe(false)
  expect(panelsFit(1366, 1366, 1368, 1366)).toBe(false)
  expect(panelsFit(1366, 1366, 1366, 1368)).toBe(false)
  expect(panelsFit(1366, 0, 720, 720)).toBe(false)
})

test('scroll progress holds the article pose until a tall panel clears', () => {
  const height = 800
  expect(scrollTime(810, 1800, height)).toBe(0)
  expect(scrollTime(400, 1400, height)).toBe(0.5)
  expect(scrollTime(0, 1000, height)).toBe(1)
  expect(scrollTime(-200, 800, height)).toBe(1)
  expect(scrollTime(-600, 400, height)).toBe(1.5)
  expect(scrollTime(-1010, -10, height)).toBe(2)
  expect([0, 0.5, 1, 1.5, 2].map(sceneAt)).toEqual([
    'top',
    'latest',
    'latest',
    'profile',
    'profile',
  ])
})

test('subpixel offsets at the section boundaries resolve to exact still frames', () => {
  expect(scrollTime(843.75, 1693.25, 844)).toBe(0)
  expect(scrollTime(0.25, 843.75, 844)).toBe(1)
  expect(scrollTime(-849, 0.359375, 844)).toBe(2)
})

test.each([
  [0, 1, 0],
  [1, 2, 1],
  [2, 0, 2],
  [0, 2, 3],
  [2, 1, 4],
  [1, 0, 5],
])('pose %i to %i plays its own forward shot at %is', (start, end, shot) => {
  let time = start
  const frames: number[] = []
  for (let i = 0; i < 100 && time !== end; i++) {
    time = approach(time, end, 16)
    if (time !== end) frames.push(time)
  }
  expect(time).toBe(end)
  expect(frames.length).toBeGreaterThan(30)
  expect(frames.every((t) => Math.floor(t) === shot)).toBe(true)
  expect(frames.every((t, i) => !i || t > frames[i - 1])).toBe(true)
  expect(new Set(frames.map(sceneAt))).toEqual(
    new Set([sceneAt(start), sceneAt(end)]),
  )
})

test('return shots settle sooner than their forward counterparts', () => {
  function duration(from: number, to: number) {
    let time = from
    for (let ms = 16; ms <= 1600; ms += 16) {
      time = approach(time, to, 16)
      if (time === to) return ms
    }
    throw new Error('Motion did not settle')
  }
  for (const [from, to] of [
    [0, 1],
    [1, 2],
    [0, 2],
  ]) {
    expect(duration(to, from)).toBeLessThan(duration(from, to))
  }
})

test('the camera holds while the saluting hand reaches the brow', () => {
  expect(framingTime(2)).toBe(2)
  expect(framingTime(2.6)).toBeLessThan(3)
  for (let frame = 18; frame <= 24; frame++) {
    expect(framingTime(2 + frame / 24)).toBe(3)
  }
})

test.each([0, 1, 4, 5])(
  'shot %i keeps its lead-in and holds the framing during recovery',
  (shot) => {
    expect(framingTime(shot + 0.5)).toBe(shot + 0.5)
    const times = Array.from({ length: 101 }, (_, i) =>
      framingTime(shot + i / 100),
    )
    expect(times.every((t, i) => !i || t >= times[i - 1])).toBe(true)
    expect(times[88]).toBe(shot + 1)
    expect(times[100]).toBe(shot + 1)
  },
)

test('the hair sweep follows the playhead all the way to profile', () => {
  for (const phase of [0.5, 0.8, 0.92, 0.99]) {
    expect(framingTime(3 + phase)).toBe(3 + phase)
  }
})

test('only returns to the top keep their recovery on stacked layouts', () => {
  for (const shot of [0, 1, 3, 4]) {
    for (const phase of [0.5, 0.8, 0.92, 0.99]) {
      expect(framingTime(shot + phase, true)).toBe(shot + phase)
    }
  }
  for (const shot of [2, 5]) {
    expect(framingTime(shot + 0.9, true)).toBe(shot + 1)
    expect(approach(shot + 0.85, cues.top, 16, true)).toBeCloseTo(
      approach(shot + 0.85, cues.top, 16),
    )
  }
  expect(approach(4.85, cues.latest, 16, true)).toBeGreaterThan(
    approach(4.85, cues.latest, 16),
  )
})

test('the salute slows only after contact, even across a long frame', () => {
  const lift = approach(2.76, cues.top, 16)
  const contact = approach(lift, cues.top, 16)
  const recoil = approach(contact, cues.top, 16)
  expect(approach(2.76, cues.top, 32)).toBeCloseTo(contact)
  expect(lift).toBeLessThan(2 + 19 / 24)
  expect(contact).toBeGreaterThan(2 + 19 / 24)
  expect(recoil - contact).toBeGreaterThan(0)
  expect(recoil - contact).toBeLessThan((lift - 2.76) * 0.6)
})

test.each([40, 80, 250])(
  'frames %i ms apart still show the turn, salute and recoil',
  (dt) => {
    for (const [start, end, key] of [
      [0, 1, 0.855],
      [1, 2, 1.58],
      [1, 2, 1.866],
      [2, 0, 2.69],
      [2, 0, 2.875],
      [0, 2, 3.878],
      [2, 1, 4.848],
      [1, 0, 5.842],
    ]) {
      const frames = []
      let time = start
      while (time !== end && frames.length < 40) {
        time = approach(time, end, dt)
        frames.push(time)
      }
      expect(frames.some((t) => Math.abs(t - key) < 0.03)).toBe(true)
      expect(time).toBe(end)
    }
  },
)

test('small scroll corrections keep the current shot and stop at fractional targets', () => {
  let time = cues.profile
  for (const target of [1.713, 1.377, 1.42, 1.04, 1]) {
    for (let i = 0; i < 100 && !atTarget(time, target); i++) {
      time = approach(time, target, 16)
    }
    expect(atTarget(time, target)).toBe(true)
    expect(layoutTime(time)).toBeCloseTo(target)
    if (target !== 1) expect(Math.floor(time)).toBe(4)
  }
  expect(time).toBe(cues.latest)
})

test('a direct jump can be interrupted without snapping to the destination', () => {
  const jump = approach(cues.top, cues.profile, 900)
  expect(jump).toBeGreaterThan(3)
  expect(jump).toBeLessThan(3.2)
  const cancelled = approach(jump, cues.top, 16)
  expect(cancelled).toBeGreaterThan(3)
  expect(cancelled).toBeLessThan(jump)
  let time = approach(cues.profile, cues.top, 16)
  for (let i = 0; i < 100; i++) time = approach(time, cues.latest, 16)
  expect(time).toBe(cues.latest)
})
