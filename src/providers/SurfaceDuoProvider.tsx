'use client'

import {
  type MutationCallback,
  useMutationObserver,
} from 'hooks/useMutationObserver'
import dynamic from 'next/dynamic'
import {
  type ReactNode,
  type RefObject,
  useRef,
  useSyncExternalStore,
} from 'react'

const SiteTop = dynamic(() => import('components/containers/SiteTop'))
const screenQuery = '(horizontal-viewport-segments: 2)'
const watchScreens = (update: () => void) => {
  const media = window.matchMedia(screenQuery)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}
const hasSecondScreen = () => window.matchMedia(screenQuery).matches
const singleScreen = () => false

export default function SurfaceDuoProvider({
  children,
  header,
  footer,
}: {
  children: ReactNode
  header: ReactNode
  footer: ReactNode
}) {
  const isDuo = useSyncExternalStore(
    watchScreens,
    hasSecondScreen,
    singleScreen,
  )
  const elemSurfaceDuoLeft = useRef<HTMLDivElement>(null)
  const elemContainer = useRef<HTMLDivElement>(null)

  const handleUnsetStyling: MutationCallback = (mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.target instanceof HTMLElement) {
        mutation.target.setAttribute('style', '')
      }
    })
  }

  useMutationObserver(
    [elemSurfaceDuoLeft, elemContainer].map((ref) => ref as RefObject<Element>),
    handleUnsetStyling,
    {
      attributeFilter: ['style'],
      attributes: true,
    },
  )

  return (
    <>
      <div className="surface-duo-left" ref={elemSurfaceDuoLeft}>
        <div>
          {header}
          <main className="container">{children}</main>
          {footer}
        </div>
      </div>
      <div className="surface-duo-right">{isDuo && <SiteTop />}</div>
    </>
  )
}
