'use client'

import SiteTop from 'components/containers/SiteTop'
import { type MiyuHandle } from 'components/containers/SiteTop/MiyuViewer'
import {
  approach,
  atTarget,
  cues,
  framingTime,
  layoutTime,
  panelsFit,
  type Scene,
  sceneAt,
  scrollTime,
  stackedLayout,
} from 'components/containers/SiteTop/motion'
import { HomeLink } from 'components/parts/HomeLink'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { LuArrowDown, LuArrowUp } from 'react-icons/lu'
import styles from 'styles/components/templates/Home.module.css'

const hashDelay = 140

interface HomeSectionsProps {
  latest: ReactNode
  profile: ReactNode
}

export const HomeSections = ({ latest, profile }: HomeSectionsProps) => {
  const [scene, setScene] = useState<Scene>('top')
  const home = useRef<HTMLDivElement>(null)
  const viewer = useRef<MiyuHandle>(null)
  const latestRef = useRef<HTMLElement>(null)
  const profileRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = home.current
    const articles = latestRef.current
    const bio = profileRef.current
    const controller = viewer.current
    if (!(root && articles && bio && controller)) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const layout = window.matchMedia(stackedLayout)
    const viewport = window.visualViewport
    let viewportHeight = 0
    // Safari can resize just the visible area as its bars move. Measure it
    // before any anchor jump so CSS and the scroll timeline agree.
    const updateViewportHeight = () => {
      const height =
        (viewport?.scale === 1 && viewport.height) ||
        document.documentElement.clientHeight ||
        window.innerHeight
      if (height === viewportHeight) return
      viewportHeight = height
      root.style.setProperty('--viewport-height', `${height}px`)
    }
    updateViewportHeight()

    let current = 0
    let target = 0
    let frame = 0
    let previous = 0
    let active: Scene = 'top'
    let shortcut: number | undefined

    // One playhead drives the backdrop, camera framing, and the rig. Only
    // crossing a section boundary needs a React update.
    const frameLayout = () => {
      root.style.setProperty(
        '--progress',
        String(layoutTime(framingTime(current, layout.matches))),
      )
    }
    const paint = (time: number) => {
      current = time
      frameLayout()
      root.style.setProperty('--motion', String(time))
      controller.seek(time)
      const next = sceneAt(time)
      if (active !== next) {
        active = next
        setScene(next)
      }
    }
    const animate = (now: number) => {
      const dt = Math.max(0, now - previous)
      paint(approach(current, target, dt, layout.matches))
      previous = now
      frame = atTarget(current, target) ? 0 : requestAnimationFrame(animate)
    }
    // Keep the current pose while the reader scrolls through a tall panel.
    const measure = () =>
      scrollTime(
        articles.getBoundingClientRect().top,
        bio.getBoundingClientRect().top,
        Math.min(articles.offsetTop || viewportHeight, viewportHeight),
      )
    const sync = (immediate = false) => {
      target = shortcut ?? measure()
      if (immediate || reduced.matches) {
        cancelAnimationFrame(frame)
        frame = 0
        paint(reduced.matches ? cues[sceneAt(target)] : target)
      } else if (!(frame || atTarget(current, target))) {
        previous = performance.now()
        frame = requestAnimationFrame(animate)
      }
    }
    // Preserve query parameters and Next's history state. Manual scrolling
    // should not add an entry per section or interrupt a native anchor jump.
    let hashTimer = 0
    const recordPosition = () => {
      shortcut = undefined
      sync()
      const section = sceneAt(target)
      const url = new URL(window.location.href)
      url.hash = section === 'top' ? '' : section
      if (url.href !== window.location.href) {
        window.history.replaceState(window.history.state, '', url)
      }
    }
    const onScroll = () => {
      sync()
      if ('onscrollend' in document) return
      window.clearTimeout(hashTimer)
      hashTimer = window.setTimeout(recordPosition, hashDelay)
    }
    const restore = () => {
      if (reduced.matches) shortcut = undefined
      root.toggleAttribute(
        'data-snap',
        panelsFit(
          viewportHeight,
          articles.offsetTop,
          articles.offsetHeight,
          bio.offsetHeight,
        ),
      )
      sync()
    }
    const onResize = () => {
      // Keep the last unzoomed height while the reader pinches to zoom.
      if (viewport && viewport.scale !== 1) return
      updateViewportHeight()
      restore()
    }
    // A native anchor scroll physically crosses the article panel. Lock
    // the intended destination until scrolling ends, even on a long frame.
    const jumpTo = (to: 'profile' | 'top') => {
      if (reduced.matches || active === 'latest' || active === to) return
      shortcut = cues[to]
      sync()
    }
    const onHashChange = () => {
      if (window.location.hash === '#profile') jumpTo('profile')
      if (!window.location.hash) {
        // At the top there is no scroll event to clean up an empty fragment.
        if (window.scrollY === 0) recordPosition()
        else jumpTo('top')
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key === 'Home') jumpTo('top')
      if (event.key === 'End') jumpTo('profile')
    }
    const initial = [articles, bio].find(
      (section) => window.location.hash === `#${section.id}`,
    )
    if (initial && window.scrollY === 0)
      initial.scrollIntoView({ behavior: 'instant' })
    sync(true)
    if (window.location.hash === '#top') recordPosition()
    // Fonts and card sizes can change after the initial layout.
    const panels = new ResizeObserver(restore)
    panels.observe(articles, { box: 'border-box' })
    panels.observe(bio, { box: 'border-box' })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('scrollend', recordPosition)
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    viewport?.addEventListener('resize', onResize)
    layout.addEventListener('change', frameLayout)
    reduced.addEventListener('change', restore)
    return () => {
      panels.disconnect()
      cancelAnimationFrame(frame)
      window.clearTimeout(hashTimer)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('scrollend', recordPosition)
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
      viewport?.removeEventListener('resize', onResize)
      layout.removeEventListener('change', frameLayout)
      reduced.removeEventListener('change', restore)
    }
  }, [])

  return (
    // biome-ignore lint/correctness/useUniqueElementIds: Public navigation anchor on the single homepage.
    <div className={styles.home} data-miyu-home={scene} id="top" ref={home}>
      <div className={styles.topArea}>
        <SiteTop scene={scene} viewerRef={viewer} />
        {scene === 'top' && (
          <a aria-label="Scroll" className={styles.scroll} href="#latest">
            <LuArrowDown aria-hidden="true" />
            Scroll
          </a>
        )}
      </div>
      {/* biome-ignore lint/correctness/useUniqueElementIds: Linked from the homepage navigation. */}
      <section className={styles.latest} id="latest" ref={latestRef}>
        <div className={styles.panel}>{latest}</div>
        {scene === 'latest' && (
          <a aria-label="Profile" className={styles.scroll} href="#profile">
            <LuArrowDown aria-hidden="true" />
            Profile
          </a>
        )}
      </section>
      {/* biome-ignore lint/correctness/useUniqueElementIds: Linked from the homepage navigation. */}
      <section className={styles.profile} id="profile" ref={profileRef}>
        <div className={styles.panel}>{profile}</div>
        {scene === 'profile' && (
          <HomeLink aria-label="Top" className={styles.scroll}>
            <LuArrowUp aria-hidden="true" />
            Top
          </HomeLink>
        )}
      </section>
    </div>
  )
}
