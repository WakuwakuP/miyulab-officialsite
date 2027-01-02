import { type MiyuModel } from './miyuModel'
import { stackedLayout } from './motion'

const maxSize = 1280
const touchSize = 768
const pixelRatioLimit = 1.5

interface PlayerOptions {
  onReady: (drawn: boolean) => void
  onFailure: () => void
  signal: AbortSignal
}

export function createMiyuPlayer(
  layer: HTMLElement,
  { onReady, onFailure, signal }: PlayerOptions,
) {
  const layout = window.matchMedia(stackedLayout)
  // Keep a single drawing buffer through the entire transition on tablets.
  const touch = window.matchMedia(
    '(any-pointer: coarse) and (min-resolution: 1.5dppx)',
  ).matches
  const measure = () =>
    Math.min(
      touch ? touchSize : maxSize,
      Math.ceil(
        layer.clientHeight * Math.min(window.devicePixelRatio, pixelRatioLimit),
      ),
    )
  let time = 0
  let size = measure()
  let model: MiyuModel | undefined
  const draw = () => {
    model?.draw({
      hidden: document.hidden,
      size,
      stacked: layout.matches,
      time,
      touch,
    })
  }
  const observer = new ResizeObserver(() => {
    const next = measure()
    if (next === size) return
    size = next
    draw()
  })
  observer.observe(layer)
  layout.addEventListener('change', draw, { signal })
  document.addEventListener('visibilitychange', draw, { signal })
  signal.addEventListener('abort', () => {
    observer.disconnect()
    model?.dispose()
    layer.replaceChildren()
  })

  // Transferred canvases cannot be reused on the main thread.
  const newCanvas = () => {
    const canvas = document.createElement('canvas')
    layer.replaceChildren(canvas)
    return canvas
  }
  const loadLocal = async () => {
    const canvas = newCanvas()
    let lost = false
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault()
        lost = true
        model?.dispose()
        model = undefined
        onReady(false)
      },
      { signal },
    )
    canvas.addEventListener('webglcontextrestored', fallback, {
      once: true,
      signal,
    })
    const { createMiyuModel } = await import('./miyuModel')
    if (signal.aborted) return
    const local = await createMiyuModel(canvas, signal)
    if (signal.aborted || lost) {
      local.dispose()
      return
    }
    model = local
    draw()
    onReady(true)
  }
  const fallback = () => {
    if (signal.aborted) return
    model?.dispose()
    model = undefined
    onReady(false)
    loadLocal().catch(() => {
      if (!signal.aborted) onFailure()
    })
  }

  if (
    typeof Worker !== 'undefined' &&
    'transferControlToOffscreen' in HTMLCanvasElement.prototype
  ) {
    try {
      const worker = new Worker(new URL('./miyu.worker.ts', import.meta.url))
      model = {
        dispose: () => {
          worker.onmessage = null
          worker.onerror = null
          worker.terminate()
        },
        draw: (view) => worker.postMessage(view),
      }
      worker.onerror = fallback
      worker.onmessage = ({ data }) => {
        if (data === 'ready') onReady(true)
        else fallback()
      }
      const canvas = newCanvas().transferControlToOffscreen()
      worker.postMessage(canvas, [canvas])
    } catch {
      fallback()
    }
  } else {
    fallback()
  }
  return {
    seek(position: number) {
      time = position
      draw()
    },
  }
}
