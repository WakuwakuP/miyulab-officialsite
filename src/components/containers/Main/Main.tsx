'use client'

import {
  type MutationCallback,
  useMutationObserver,
} from 'hooks/useMutationObserver'
import { type ReactNode, type RefObject, useEffect, useRef } from 'react'

interface MainProps {
  children: ReactNode
}

export const Main = ({ children }: MainProps) => {
  const elemMain = useRef<HTMLElement>(null)

  // The header and hero only need Latin. Load the larger unicode-range
  // tables after hydration so they don't block the initial paint.
  useEffect(() => {
    void import('@fontsource/m-plus-1p/400.css')
    void import('@fontsource/m-plus-1p/700.css')
  }, [])

  const handleUnsetStyling: MutationCallback = (mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.target instanceof HTMLElement) {
        mutation.target.setAttribute('style', '')
      }
    })
  }

  // AdSense writes inline styles onto the ancestors of its ad slots.
  useMutationObserver([elemMain as RefObject<Element>], handleUnsetStyling, {
    attributeFilter: ['style'],
    attributes: true,
  })

  return (
    <main className="container" ref={elemMain}>
      {children}
    </main>
  )
}
