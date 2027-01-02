'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ComponentProps } from 'react'

// On the homepage a native fragment keeps the query string and the mounted
// viewer, and tells the scene controller that the destination is the top.
export const HomeLink = (props: Omit<ComponentProps<'a'>, 'href'>) => {
  const path = usePathname()
  if (path === '/') {
    // biome-ignore lint/a11y/useValidAnchor: An empty fragment links to the top of the document.
    return <a {...props} href="#" />
  }
  return <Link {...props} href="/" />
}
