import Home from 'components/templates/Home'
import { client } from 'libs/client'
import { unstable_cache } from 'next/cache'

export const revalidate = 600

const getLatestArticles = unstable_cache(
  () =>
    client.get({
      endpoint: 'contents',
      queries: {
        filters: 'contentsCategory[contains]article',
        limit: 2,
        orders: '-publishedAt',
      },
    }),
  ['home'],
  { revalidate, tags: ['home'] },
)

export default async function HomePage() {
  const { contents } = await getLatestArticles()
  return <Home contents={contents} />
}
