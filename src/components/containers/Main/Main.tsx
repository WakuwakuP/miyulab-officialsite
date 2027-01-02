'use client'

import {
  type MutationCallback,
  useMutationObserver,
} from 'hooks/useMutationObserver'
import { type ReactNode, type RefObject, useRef } from 'react'

interface MainProps {
  children: ReactNode
}

export const Main = ({ children }: MainProps) => {
  const elemMain = useRef<HTMLElement>(null)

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
