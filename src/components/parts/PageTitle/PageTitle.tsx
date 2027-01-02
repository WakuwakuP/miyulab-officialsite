import '@fontsource/m-plus-1p/400.css'
import '@fontsource/m-plus-1p/700.css'

import { type ReactNode } from 'react'

import styles from 'styles/components/parts/PageTitle.module.css'

interface PageTitleProps {
  bgText: 'blog' | 'products' | undefined
  children: ReactNode
}

export const PageTitle = ({ bgText, children }: PageTitleProps) => (
  <>
    <div className={`${styles.title} ${bgText ? styles[bgText] : ''}`}>
      <div>{children}</div>
    </div>
  </>
)
