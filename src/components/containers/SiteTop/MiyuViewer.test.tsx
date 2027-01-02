import { expect, jest, test } from '@jest/globals'
import { act, render, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import { type MiyuHandle, MiyuViewer } from './MiyuViewer'
import { type MiyuModel } from './miyuModel'

const mockCreate = jest.fn<() => Promise<MiyuModel>>()
jest.mock('./miyuModel', () => ({ createMiyuModel: mockCreate }))

test('starts one model at the latest scroll position and falls back on context loss', async () => {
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
    WebGL2RenderingContext: class {},
  })
  const model = {
    dispose: jest.fn<() => void>(),
    seek: jest.fn<(time: number) => void>(),
  }
  const pending = Promise.withResolvers<MiyuModel>()
  mockCreate.mockReturnValue(pending.promise)
  const ref = createRef<MiyuHandle>()
  const { container, rerender } = render(<MiyuViewer ref={ref} scene="top" />)
  const canvas = container.querySelector('canvas')
  await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1))
  ref.current?.seek(1)
  rerender(<MiyuViewer ref={ref} scene="latest" />)
  expect(container.querySelector('img')?.getAttribute('src')).toBe(
    '/img/miyu/palm.webp',
  )
  expect(container.querySelector('source')?.getAttribute('srcset')).toBe(
    '/img/miyu/palm-mobile.webp',
  )
  await act(async () => {
    pending.resolve(model)
    await pending.promise
  })
  expect(model.seek.mock.calls).toEqual([[1]])
  ref.current?.seek(2)
  rerender(<MiyuViewer ref={ref} scene="profile" />)
  expect(container.querySelector('canvas')).toBe(canvas)
  expect(mockCreate).toHaveBeenCalledTimes(1)
  expect(model.seek).toHaveBeenLastCalledWith(2)
  act(() => {
    canvas?.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
  })
  expect(model.dispose).toHaveBeenCalledTimes(1)
  expect(container.querySelector('img')?.getAttribute('src')).toBe(
    '/img/miyu/look-up.webp',
  )
})
