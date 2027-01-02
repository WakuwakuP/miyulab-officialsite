'use client'

import { type PointerEvent, type Ref } from 'react'
import styles from 'styles/components/containers/SiteTop.module.css'
import { type MiyuHandle, MiyuViewer } from './MiyuViewer'
import { type Scene } from './motion'

const viewportCenter = 0.5

interface SiteTopProps {
  className?: string
  scene?: Scene
  viewerRef?: Ref<MiyuHandle>
}

export const SiteTop = ({ className = '', scene, viewerRef }: SiteTopProps) => {
  const current = scene ?? 'top'

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.buttons) return
    const target = event.currentTarget
    const x = event.clientX / window.innerWidth - viewportCenter
    const y = event.clientY / window.innerHeight - viewportCenter
    target.style.setProperty('--x', String(x))
    target.style.setProperty('--y', String(y))
  }
  const recenter = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty('--x')
    event.currentTarget.style.removeProperty('--y')
  }

  return (
    <div
      className={`${className} ${styles.siteTop}`}
      onPointerLeave={recenter}
      onPointerMove={followPointer}
    >
      <div aria-hidden="true" className={styles.backdrop}>
        <div className={styles.field} />
        <div className={styles.ring} />
        <div className={styles.bubbles} />
        <svg aria-hidden="true" className={styles.spark} viewBox="0 0 144 142">
          <path
            d="M76 6Q65 66 7 82Q60 77 56 136Q72 79 124 67Q68 68 76 6Z"
            fill="var(--primary-color)"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="6"
          />
          <path
            d="M124 0Q119 23 96 29Q117 28 114 52Q121 32 144 24Q121 24 124 0"
            fill="currentColor"
          />
        </svg>
        <svg
          aria-hidden="true"
          className={styles.impact}
          fill="currentColor"
          viewBox="0 0 100 100"
        >
          <path d="M56 72 0 49 9 31ZM76 55 40 8 59 1ZM91 53 90 22 100 23Z" />
        </svg>
        <div className={styles.barcode} />
      </div>

      <h2 className={styles.title}>MiyuLab</h2>

      <MiyuViewer ref={viewerRef} scene={current} />
    </div>
  )
}
