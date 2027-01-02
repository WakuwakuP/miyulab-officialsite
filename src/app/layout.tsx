import '../styles/globals.css'

import { SpeedInsights } from '@vercel/speed-insights/next'
import { CategoriesDropdown } from 'components/containers/CategoriesDropdown/CategoriesDropdown'
import Footer from 'components/containers/Footer'
import Header from 'components/containers/Header'
import Main from 'components/containers/Main'
import { GoogleAnalytics } from 'libs/gtag'
import { type Metadata } from 'next'
import { type ReactNode } from 'react'

// Handle missing environment variables gracefully during build
const BASE_URL = process.env.BASE_URL || 'localhost:3000'
const SITE_TITLE = process.env.SITE_TITLE || 'MiyuLab Official Site'
const SITE_DESCRIPTION = process.env.SITE_DESCRIPTION
const SITE_NAME = process.env.SITE_NAME ?? SITE_TITLE
const TWITTER_HANDLE = process.env.TWITTER_HANDLE
const TWITTER_SITE = process.env.TWITTER_SITE
// A standalone Next server doesn't serve the Vercel Insights endpoint.
const hasSpeedInsights =
  process.env.NODE_ENV === 'development' ||
  process.env.VERCEL === '1' ||
  Boolean(
    process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH ||
      process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG,
  )

export const revalidate = 600

export const metadata: Metadata = {
  description: SITE_DESCRIPTION,
  openGraph: {
    description: SITE_DESCRIPTION,
    images: [{ url: `https://${BASE_URL}/img/ogp.png` }],
    siteName: SITE_NAME,
    title: SITE_TITLE,
    type: 'website',
    url: `https://${BASE_URL}`,
  },
  title: { default: `Home | ${SITE_NAME}`, template: `%s | ${SITE_NAME}` },
  twitter: {
    card: 'summary_large_image',
    creator: TWITTER_HANDLE,
    site: TWITTER_SITE,
  },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="ja">
      <head>
        {Boolean(process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT_TOKEN) && (
          <script
            async={true}
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT_TOKEN}`}
          />
        )}
        <GoogleAnalytics />
      </head>
      <body>
        <Header categoriesDropdown={<CategoriesDropdown />} />
        <Main>{children}</Main>
        <Footer />
        {hasSpeedInsights ? <SpeedInsights /> : null}
      </body>
    </html>
  )
}
