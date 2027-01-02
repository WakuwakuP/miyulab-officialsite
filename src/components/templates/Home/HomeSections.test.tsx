// biome-ignore-all lint/style/noMagicNumbers: Simulated mobile viewport and section heights.
import { expect, jest, test } from '@jest/globals'
import { act, render } from '@testing-library/react'
import { HomeSections } from './HomeSections'

test('the stage and scroll snap follow Safari bar changes independently of zoom', () => {
  const viewport = Object.assign(new EventTarget(), { height: 664, scale: 1 })
  Object.assign(window, {
    matchMedia: () => Object.assign(new EventTarget(), { matches: true }),
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    visualViewport: viewport,
  })
  const { container, unmount } = render(
    <HomeSections latest="Latest" profile="Profile" />,
  )
  const root = container.querySelector<HTMLElement>('#top')
  const latest = container.querySelector<HTMLElement>('#latest')
  const profile = container.querySelector<HTMLElement>('#profile')
  if (!(root && latest && profile)) throw new Error('Missing home sections')
  const height = () => root.style.getPropertyValue('--viewport-height')
  const resize = (next: number, scale = 1) => {
    Object.assign(viewport, { height: next, scale })
    act(() => {
      viewport.dispatchEvent(new Event('resize'))
    })
  }

  expect(height()).toBe('664px')
  // The article list needs at least 720px even with the browser bars visible.
  jest
    .spyOn(document.documentElement, 'clientHeight', 'get')
    .mockReturnValue(664)
  jest
    .spyOn(latest, 'offsetTop', 'get')
    .mockImplementation(() => viewport.height)
  jest
    .spyOn(latest, 'offsetHeight', 'get')
    .mockImplementation(() => Math.max(720, viewport.height))
  jest
    .spyOn(profile, 'offsetHeight', 'get')
    .mockImplementation(() => viewport.height)
  // 350px is above the midpoint at 744px, but below it at 664px.
  jest
    .spyOn(latest, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 350))
  jest
    .spyOn(profile, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 1070))

  resize(744)
  expect(height()).toBe('744px')
  expect(root.hasAttribute('data-snap')).toBe(true)
  expect(root.dataset.miyuHome).toBe('latest')
  resize(372, 2)
  expect(height()).toBe('744px')
  expect(root.hasAttribute('data-snap')).toBe(true)
  resize(664)
  expect(height()).toBe('664px')
  expect(root.hasAttribute('data-snap')).toBe(false)
  expect(root.dataset.miyuHome).toBe('top')

  unmount()
  resize(744)
  expect(height()).toBe('664px')
})
