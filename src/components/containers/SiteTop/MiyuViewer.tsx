'use client'

import Image, { getImageProps } from 'next/image'
import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import styles from 'styles/components/containers/SiteTop.module.css'
import { createMiyuPlayer } from './miyuPlayer'
import { type Scene, sceneAt, stackedLayout } from './motion'

const posters = {
  latest: { label: '新着記事を紹介する', name: 'palm' },
  profile: { label: '胸に手を添えてこちらを見上げる', name: 'look-up' },
  top: { label: '右手を額に当てて敬礼', name: 'salute' },
}

// The stacked figure is 85% of a stage that's at least 540px tall.
// Use vh in sizes so the mobile preload scanner and layout pick the same file.
const stackedSizes = 'max(459px, 85vh)'
const stackedPoster = (name: string) =>
  getImageProps({
    alt: '',
    height: 1280,
    sizes: stackedSizes,
    src: `/img/miyu/${name}.webp`,
    width: 1280,
  }).props.srcSet

const stackedPosters = {
  latest: stackedPoster('palm-mobile'),
  profile: stackedPoster('look-up'),
  top: stackedPoster('salute-mobile'),
}

export interface MiyuHandle {
  seek: (time: number) => void
}

interface ViewerProps {
  ref?: Ref<MiyuHandle>
  scene: Scene
}

export const MiyuViewer = ({ ref, scene }: ViewerProps) => {
  const layer = useRef<HTMLDivElement>(null)
  const model = useRef<MiyuHandle | null>(null)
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
    const target = layer.current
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
      model.current = null
      setFirstFrame(null)
    }
    const sync = () => {
      if (reduced.matches) {
        reset()
      } else if (visible && !document.hidden && !request) {
        request = new AbortController()
        model.current = createMiyuPlayer(target, {
          onFailure: reset,
          onReady: (drawn) =>
            setFirstFrame(drawn ? sceneAt(position.current) : null),
          signal: request.signal,
        })
        model.current.seek(position.current)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(target)
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
      reset()
    }
  }, [])

  return (
    <div className={styles.actor}>
      <div className={styles.figure} data-chromatic="ignore" data-ready={ready}>
        <picture>
          <source
            media={stackedLayout}
            sizes={stackedSizes}
            srcSet={stackedPosters[poster]}
          />
          <Image
            alt={ready ? '' : label}
            className={styles.poster}
            draggable={false}
            fetchPriority="high"
            height={1280}
            loading="eager"
            sizes="min(80vw, max(540px, 100vh))"
            src={`/img/miyu/${posters[poster].name}.webp`}
            width={1280}
          />
        </picture>
        <div
          aria-hidden={!ready}
          aria-label={label}
          className={styles.model}
          ref={layer}
          role="img"
        />
      </div>
    </div>
  )
}
