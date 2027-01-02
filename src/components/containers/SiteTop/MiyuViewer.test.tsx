import { beforeEach, expect, jest, test } from '@jest/globals'
import { act, render, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import { type MiyuHandle, MiyuViewer } from './MiyuViewer'
import { type MiyuFrame, type MiyuModel } from './miyuModel'

const mockCreate = jest.fn<() => Promise<MiyuModel>>()
jest.mock('./miyuModel', () => ({ createMiyuModel: mockCreate }))

beforeEach(() => {
  mockCreate.mockReset()
  Object.assign(window, {
    IntersectionObserver: class {
      constructor(
        private notify: (entries: { isIntersecting: boolean }[]) => void,
      ) {}
      observe() {
        this.notify([{ isIntersecting: true }])
      }
      disconnect() {}
    },
    matchMedia: () => new EventTarget(),
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    WebGL2RenderingContext: class {},
  })
})

test('starts one model at the latest scroll position and falls back on context loss', async () => {
  const model = {
    dispose: jest.fn<() => void>(),
    draw: jest.fn<(frame: MiyuFrame) => void>(),
  }
  const pending = Promise.withResolvers<MiyuModel>()
  mockCreate.mockReturnValue(pending.promise)
  const ref = createRef<MiyuHandle>()
  const { container, getByRole, rerender } = render(
    <MiyuViewer ref={ref} scene="top" />,
  )
  const canvas = container.querySelector('canvas')
  const source = container.querySelector('source')
  const poster = container.querySelector('img')
  expect(getByRole('img')).toBe(poster)
  expect(source?.sizes).toContain('85vh')
  expect(decodeURIComponent(source?.srcset ?? '')).toContain(
    '/img/miyu/salute-mobile.webp&w=750',
  )
  expect(poster?.getAttribute('fetchpriority')).toBe('high')
  await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1))
  ref.current?.seek(1)
  rerender(<MiyuViewer ref={ref} scene="latest" />)
  expect(decodeURIComponent(poster?.src ?? '')).toContain('/img/miyu/palm.webp')
  expect(decodeURIComponent(source?.srcset ?? '')).toContain(
    '/img/miyu/palm-mobile.webp',
  )
  await act(async () => {
    pending.resolve(model)
    await pending.promise
  })
  expect(model.draw.mock.calls).toEqual([
    [expect.objectContaining({ time: 1 })],
  ])
  expect(getByRole('img')).toBe(canvas?.parentElement)
  expect(poster?.alt).toBe('')
  ref.current?.seek(2)
  rerender(<MiyuViewer ref={ref} scene="profile" />)
  expect(getByRole('img').getAttribute('aria-label')).toContain(
    '胸に手を添えて',
  )
  expect(container.querySelector('canvas')).toBe(canvas)
  expect(mockCreate).toHaveBeenCalledTimes(1)
  expect(model.draw).toHaveBeenLastCalledWith(
    expect.objectContaining({ time: 2 }),
  )
  act(() => {
    canvas?.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
  })
  expect(model.dispose).toHaveBeenCalledTimes(1)
  expect(getByRole('img')).toBe(poster)
  expect(poster?.alt).toContain('胸に手を添えて')
  expect(decodeURIComponent(poster?.src ?? '')).toContain(
    '/img/miyu/look-up.webp',
  )
  const replacement = { dispose: jest.fn<() => void>(), draw: jest.fn() }
  mockCreate.mockResolvedValueOnce(replacement)
  act(() => {
    canvas?.dispatchEvent(new Event('webglcontextrestored'))
  })
  await waitFor(() =>
    expect(replacement.draw).toHaveBeenCalledWith(
      expect.objectContaining({ time: 2 }),
    ),
  )
  const current = container.querySelector('canvas')
  expect(current).not.toBe(canvas)
  act(() => {
    canvas?.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
  })
  expect(replacement.dispose).not.toHaveBeenCalled()
  expect(getByRole('img')).toBe(current?.parentElement)
})

test('recovers when a pending load rejects after context loss', async () => {
  const pending = Promise.withResolvers<MiyuModel>()
  const replacement = { dispose: jest.fn<() => void>(), draw: jest.fn() }
  mockCreate
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(replacement)
  const { container, getByRole } = render(<MiyuViewer scene="top" />)
  await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1))
  const canvas = container.querySelector('canvas')
  await act(async () => {
    canvas?.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    pending.reject(new Error('Context lost during load'))
  })
  expect(getByRole('img')).toBe(container.querySelector('img'))
  act(() => {
    canvas?.dispatchEvent(new Event('webglcontextrestored'))
  })
  await waitFor(() => expect(replacement.draw).toHaveBeenCalledTimes(1))
  expect(getByRole('img')).toBe(
    container.querySelector('canvas')?.parentElement,
  )
})

test('keeps the poster until the worker draws and releases it on reduced motion', () => {
  const reduced = Object.assign(new EventTarget(), { matches: false })
  window.matchMedia = jest
    .fn<typeof window.matchMedia>()
    .mockReturnValue(reduced as MediaQueryList)
  const postMessage = jest.fn()
  const terminate = jest.fn()
  const offscreen = {}
  let notify: (message: { data: string }) => void
  class WorkerStub {
    postMessage = postMessage
    terminate = terminate
    set onmessage(listener: typeof notify) {
      notify = listener
    }
  }
  Object.assign(window, { Worker: WorkerStub })
  Object.assign(HTMLCanvasElement.prototype, {
    transferControlToOffscreen: () => offscreen,
  })
  try {
    const ref = createRef<MiyuHandle>()
    const { container } = render(<MiyuViewer ref={ref} scene="top" />)
    const figure = container.querySelector('[data-ready]')
    expect(figure?.getAttribute('data-ready')).toBe('false')
    expect(postMessage).toHaveBeenCalledWith(offscreen, [offscreen])
    ref.current?.seek(1)
    expect(postMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({ time: 1 }),
    )
    act(() => notify({ data: 'ready' }))
    expect(figure?.getAttribute('data-ready')).toBe('true')
    act(() => {
      reduced.matches = true
      reduced.dispatchEvent(new Event('change'))
    })
    expect(terminate).toHaveBeenCalledTimes(1)
    expect(figure?.getAttribute('data-ready')).toBe('false')
    expect(container.querySelector('canvas')).toBeNull()
    expect(mockCreate).not.toHaveBeenCalled()
  } finally {
    Reflect.deleteProperty(window, 'Worker')
    Reflect.deleteProperty(
      HTMLCanvasElement.prototype,
      'transferControlToOffscreen',
    )
  }
})
