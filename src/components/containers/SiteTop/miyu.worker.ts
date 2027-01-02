import { createMiyuModel, type MiyuFrame, type MiyuModel } from './miyuModel'

let model: MiyuModel | undefined
let latest: MiyuFrame | undefined
let pending = false
let ready = false

// Only draw the latest pose if loading or the GPU fell behind the scroll.
function schedule() {
  if (!(model && latest) || pending) return
  pending = true
  requestAnimationFrame(() => {
    pending = false
    if (!(model && latest)) return
    model.draw(latest)
    if (!(ready || latest.hidden) && latest.size) {
      ready = true
      postMessage('ready')
    }
  })
}

async function start(canvas: OffscreenCanvas) {
  canvas.addEventListener('webglcontextlost', () => postMessage('failed'))
  model = await createMiyuModel(canvas)
  schedule()
}

self.onmessage = ({ data }: MessageEvent<OffscreenCanvas | MiyuFrame>) => {
  if (data instanceof OffscreenCanvas) {
    start(data).catch(() => postMessage('failed'))
  } else {
    latest = data
    schedule()
  }
}
