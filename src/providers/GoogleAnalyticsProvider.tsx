'use client'

import { existsGaId, GoogleAnalytics, pageView } from 'libs/gtag'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

export const GoogleAnalyticsProvider = () => {
  const router = useRouter()
  useEffect(() => {
    if (!existsGaId) {
      // eslint-disable-next-line no-console
      console.log('GA_ID is not exists.')
      return
    }

    if (!('gtag' in window)) {
      // eslint-disable-next-line no-console
      console.log('gtag is not defined')
      return
    }

    const handleRouteChange = (path: string) => {
      pageView(path)
    }

    router.events.on('routeChangeComplete', handleRouteChange)
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange)
    }
  }, [router.events])
  return (
    <Head>
      <GoogleAnalytics />
    </Head>
  )
}
