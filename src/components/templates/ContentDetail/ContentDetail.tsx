'use client'

import Toc from 'components/containers/Toc'
import AdSense from 'components/parts/AdSense'
import PageTitle from 'components/parts/PageTitle'
import {
  type MutationCallback,
  useMutationObserver,
} from 'hooks/useMutationObserver'
import Link from 'next/link'
import { type RefObject, useEffect, useRef } from 'react'
import { preinit } from 'react-dom'
import styles from 'styles/components/templates/ContentDetail.module.css'
import { type Category, type ContentModify } from 'types'

import 'highlight.js/styles/github-dark.css'

export interface ContentDetailProps {
  content: ContentModify
  toc: {
    id: string
    text: string
    name: string
  }[]
  nextContent?: ContentModify | null
  previousContent?: ContentModify | null
}

export const ContentDetail = ({
  content,
  toc,
  nextContent,
  previousContent,
}: ContentDetailProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const elemMainarea = useRef<HTMLDivElement>(null)
  const elemToc = useRef<HTMLDivElement>(null)
  const elemTocWrapper = useRef<HTMLDivElement>(null)
  const elemTocArea = useRef<HTMLDivElement>(null)

  const handleUnsetStyling: MutationCallback = (mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.target instanceof HTMLElement) {
        mutation.target.setAttribute('style', '')
      }
    })
  }

  useMutationObserver(
    [elemMainarea, elemToc, elemTocWrapper, elemTocArea].map(
      (ref) => ref as RefObject<Element>,
    ),
    handleUnsetStyling,
    {
      attributeFilter: ['style'],
      attributes: true,
    },
  )

  useEffect(() => {
    if (!content.content.includes('twitter-')) return
    const article = ref.current
    if (
      !article?.querySelector(
        '.twitter-tweet, .twitter-timeline, .twitter-video, .twitter-follow-button, .twitter-share-button',
      )
    )
      return
    // widgets.js scans the document on first load. Later navigations only
    // need to refresh the newly inserted article.
    if (window.twttr?.widgets) {
      window.twttr.widgets.load(article)
    } else {
      preinit('https://platform.twitter.com/widgets.js', { as: 'script' })
    }
  }, [content.content])

  return (
    <>
      <PageTitle bgText="blog">{content.title}</PageTitle>
      {content.publishedAt ? <p>{content.publishedAt}</p> : null}
      <ul>
        {content.category.map((category: Category) => (
          <li key={category.id}>
            <Link href={`/content/category/${category.id}`}>
              #{category.name}
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.mainarea} ref={elemMainarea}>
        <div className={styles.content}>
          <div
            // biome-ignore lint/security/noDangerouslySetInnerHtml: Content from trusted microCMS source
            dangerouslySetInnerHTML={{
              __html: `${content.content}`,
            }}
            ref={ref}
          />
          <div className={styles.contentsLink}>
            {previousContent ? (
              <Link
                href={`/content/detail/${previousContent.id}`}
                style={{ width: '50%' }}
              >
                <div>Previous</div>
                <div>{previousContent.title}</div>
              </Link>
            ) : (
              <div style={{ width: '50%' }} />
            )}
            {nextContent ? (
              <Link
                href={`/content/detail/${nextContent.id}`}
                style={{ width: '50%' }}
              >
                <div>Next</div>
                <div>{nextContent.title}</div>
              </Link>
            ) : (
              <div style={{ width: '50%' }} />
            )}
          </div>
        </div>

        <div className={styles.toc} ref={elemToc}>
          <div className={styles.tocWrapper} ref={elemTocWrapper}>
            <div className={styles.tocArea} ref={elemTocArea}>
              {toc.length > 0 && <Toc toc={toc} />}
              {process.env.NODE_ENV !== 'development' && (
                <AdSense adSlot="3817713745" />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
