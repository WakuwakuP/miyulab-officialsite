'use client'

import Image from 'next/image'
import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import styles from 'styles/components/containers/SiteTop.module.css'
import { type MiyuModel } from './miyuModel'
import { type Scene, sceneAt, stackedLayout } from './motion'

const posters = {
  latest: { label: '新着記事を紹介する', name: 'palm' },
  profile: { label: '胸に手を添えてこちらを見上げる', name: 'look-up' },
  top: { label: '右手を額に当てて敬礼', name: 'salute' },
}

export interface MiyuHandle {
  seek: (time: number) => void
}

interface ViewerProps {
  ref?: Ref<MiyuHandle>
  scene: Scene
}

export const MiyuViewer = ({ ref, scene }: ViewerProps) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const model = useRef<MiyuModel | null>(null)
  const position = useRef(0)
  // Freeze the hidden poster to avoid fetching more images after the first draw.
  const [firstFrame, setFirstFrame] = useState<Scene | null>(null)
  const ready = firstFrame !== null
  const poster = firstFrame ?? scene
  const label = `みゆ（${posters[scene].label}）`

  useImperativeHandle(
    ref,
    () => ({
      seek(time) {
        position.current = time
        model.current?.seek(time)
      },
    }),
    [],
  )

  useEffect(() => {
    const target = canvas.current
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection
    if (!target || connection?.saveData || !window.WebGL2RenderingContext)
      return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let request: AbortController | undefined
    let visible = false
    const reset = () => {
      request?.abort()
      request = undefined
      model.current?.dispose()
      model.current = null
      setFirstFrame(null)
    }
    const load = async (signal: AbortSignal) => {
      try {
        const { createMiyuModel } = await import('./miyuModel')
        if (signal.aborted) return
        const player = await createMiyuModel(target, signal)
        if (signal.aborted) {
          player.dispose()
          return
        }
        model.current = player
        // Scrolling may continue while the rig loads and shaders compile.
        player.seek(position.current)
        setFirstFrame(sceneAt(position.current))
      } catch {
        // Leave the current section's poster in place on failure.
        if (!signal.aborted) reset()
      }
    }
    const sync = () => {
      if (reduced.matches) {
        reset()
      } else if (visible && !document.hidden && !request) {
        request = new AbortController()
        void load(request.signal)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(target)
    const onLost = (event: Event) => {
      event.preventDefault()
      reset()
    }
    target.addEventListener('webglcontextlost', onLost)
    target.addEventListener('webglcontextrestored', sync)
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      target.removeEventListener('webglcontextlost', onLost)
      target.removeEventListener('webglcontextrestored', sync)
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
      reset()
    }
  }, [])

  return (
    <div className={styles.actor}>
      <div className={styles.figure} data-chromatic="ignore" data-ready={ready}>
        <picture>
          {poster !== 'profile' && (
            <source
              media={stackedLayout}
              srcSet={
                poster === 'top'
                  ? '/img/miyu/salute-mobile.webp'
                  : '/img/miyu/palm-mobile.webp'
              }
            />
          )}
          <Image
            alt={ready ? '' : label}
            className={styles.poster}
            draggable={false}
            fetchPriority="high"
            height={1280}
            loading="eager"
            src={`/img/miyu/${posters[poster].name}.webp`}
            unoptimized={true}
            width={1280}
          />
        </picture>
        <canvas
          aria-label={ready ? label : undefined}
          className={styles.model}
          ref={canvas}
        />
      </div>
    </div>
  )
}
