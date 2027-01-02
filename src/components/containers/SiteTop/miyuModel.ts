import {
  AnimationMixer,
  type Group,
  type MeshBasicMaterial,
  NoColorSpace,
  PerspectiveCamera,
  ShaderMaterial,
  SkinnedMesh,
  Vector2,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { frameShot } from './camera'
import { createHairMotion } from './hair'
import { frameFade, miyuFragment, miyuVertex, surfaces } from './miyuShader'
import { stackedLayout } from './motion'

export interface MiyuModel {
  dispose: () => void
  seek: (time: number) => void
}

const maxSize = 1280
const touchSize = 768
const movingSize = 640
const stillDelay = 100
const pixelRatioLimit = 1.5
const second = 1000
const minFrameMs = 15
const idleSize = 960
const idleCycle = 4700
const breezeDuration = 3100
const blinkStart = 1850
const blinkDuration = 160

function prepareMeshes(scene: Group) {
  const meshes: SkinnedMesh[] = []
  const materials = new Set<MeshBasicMaterial>()
  const fade = new Vector2()
  scene.traverse((mesh) => {
    if (!(mesh instanceof SkinnedMesh)) return
    const material = mesh.material as MeshBasicMaterial
    const map = material.map
    if (!map) throw new Error('Missing Miyu texture')
    materials.add(material)
    map.colorSpace = NoColorSpace
    mesh.frustumCulled = false
    // Draw the lashes over the liner. The transparent parts of either texture
    // must leave the other eye layers visible, including during a blink.
    mesh.renderOrder =
      material.name === 'Lashes' ? meshes.length + 2 : meshes.length
    mesh.material = new ShaderMaterial({
      depthWrite: !material.transparent,
      forceSinglePass: true,
      fragmentShader: miyuFragment,
      side: material.side,
      transparent: material.transparent,
      uniforms: {
        fade: { value: fade },
        illustration: { value: map },
        overlay: { value: material.transparent },
        surface: { value: surfaces[material.name] ?? 0 },
      },
      vertexShader: miyuVertex,
    })
    meshes.push(mesh)
  })

  return {
    blink(value: number) {
      for (const mesh of meshes) {
        const index = mesh.morphTargetDictionary?.Blink
        if (index !== undefined && mesh.morphTargetInfluences) {
          mesh.morphTargetInfluences[index] = value
        }
      }
    },
    dispose() {
      for (const material of materials) {
        material.map?.dispose()
        const image = material.map?.image
        if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap)
          image.close()
        material.dispose()
      }
      for (const mesh of meshes) {
        mesh.geometry.dispose()
        mesh.skeleton.dispose()
        if (mesh.material instanceof ShaderMaterial) mesh.material.dispose()
      }
    },
    fade,
  }
}

export async function createMiyuModel(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<MiyuModel> {
  // Keep a single drawing buffer through the entire transition on tablets.
  // Reallocating the multisampled canvas stalls the first and last frames.
  const touch = window.matchMedia(
    '(any-pointer: coarse) and (min-resolution: 1.5dppx)',
  ).matches
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas,
    powerPreference: 'low-power',
  })
  const camera = new PerspectiveCamera()
  const layout = window.matchMedia(stackedLayout)
  let meshes: ReturnType<typeof prepareMeshes> | undefined
  let timer = 0
  let frame = 0
  let observer: ResizeObserver | undefined
  const pause = () => {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
  }
  const dispose = () => {
    pause()
    observer?.disconnect()
    meshes?.dispose()
    renderer.dispose()
  }
  try {
    const response = await fetch('/models/miyu.glb', { signal })
    if (!response.ok) throw new Error('Could not load Miyu')
    const { scene, animations } = await new GLTFLoader().parseAsync(
      await response.arrayBuffer(),
      '',
    )
    meshes = prepareMeshes(scene)
    const { fade } = meshes
    signal.throwIfAborted()
    const mixer = new AnimationMixer(scene)
    const actions = animations.map((clip) => mixer.clipAction(clip))
    let action = actions[0]
    let size = 0
    let position = 0
    if (renderer.extensions.has('KHR_parallel_shader_compile')) {
      await renderer.compileAsync(scene, camera)
      signal.throwIfAborted()
    }

    const render = (limit = maxSize) => {
      const resolution = touch ? size : Math.min(size, limit)
      if (!resolution) return
      if (canvas.width !== resolution || canvas.height !== resolution) {
        renderer.setSize(resolution, resolution, false)
      }
      frameFade(fade, position, layout.matches, resolution)
      renderer.render(scene, camera)
    }
    const measure = () =>
      Math.min(
        touch ? touchSize : maxSize,
        Math.ceil(
          canvas.clientHeight *
            Math.min(window.devicePixelRatio, pixelRatioLimit),
        ),
      )
    size = measure()
    observer = new ResizeObserver(() => {
      const nextSize = measure()
      if (size === nextSize) return
      size = nextSize
      render()
    })
    observer.observe(canvas)

    const hair = createHairMotion(scene)
    let settledAt = 0

    // Keep the spring and the blink on the display clock. Sleep between
    // gusts, and give the scroll timeline exclusive control during movement.
    let lastDraw = 0
    const wake = () => {
      frame = requestAnimationFrame(idle)
    }
    function idle(now: number) {
      if (document.hidden) return
      if (now - lastDraw < minFrameMs) {
        wake()
        return
      }
      lastDraw = now
      const phase = (now - settledAt) % idleCycle
      const blowing = phase < breezeDuration
      const breeze = blowing
        ? Math.sin((Math.PI * phase) / breezeDuration) ** 2
        : 0
      hair(now / second, position, breeze)
      const blink = Math.max(
        0,
        1 - Math.abs((2 * (phase - blinkStart)) / blinkDuration - 1),
      )
      meshes?.blink(Math.sin((blink * Math.PI) / 2))
      render(blowing ? idleSize : maxSize)
      if (blowing) wake()
      else timer = window.setTimeout(wake, idleCycle - phase)
    }
    const resume = () => {
      pause()
      if (!document.hidden) wake()
    }
    document.addEventListener('visibilitychange', resume)
    const seek = (time: number) => {
      position = time
      pause()
      const stacked = layout.matches
      const next = actions[stacked ? 1 : 0]
      if (action !== next) {
        action.stop()
        action = next
      }
      action.play()
      action.paused = true
      action.time = time
      mixer.update(0)
      frameShot(camera, time, stacked)
      meshes?.blink(0)
      settledAt = performance.now()
      hair(settledAt / second, time, 0)
      render(Number.isInteger(time) ? maxSize : movingSize)
      timer = window.setTimeout(wake, stillDelay)
    }
    const reframe = () => seek(position)
    layout.addEventListener('change', reframe)
    return {
      dispose() {
        document.removeEventListener('visibilitychange', resume)
        layout.removeEventListener('change', reframe)
        dispose()
      },
      seek,
    }
  } catch (error) {
    dispose()
    throw error
  }
}
