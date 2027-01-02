import { expect, jest, test } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import { type ReactNode } from 'react'

const get = jest.fn<(options: unknown) => Promise<{ contents: unknown[] }>>()
jest.mock('libs/client', () => ({ client: { get } }))
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
jest.mock('components/templates/Home/HomeSections', () => ({
  HomeSections: ({ latest }: { latest: ReactNode }) => latest,
}))

test('Latest renders the two newest microCMS articles in order with local links', async () => {
  const { default: HomePage } = await import('./page')
  const thumbnail = 'https://images.microcms-assets.io/assets/latest.png'
  get.mockResolvedValueOnce({
    contents: [
      {
        category: [{ id: 'dev', name: '開発' }],
        id: 'newest',
        thumbnail: { height: 360, url: thumbnail, width: 640 },
        title: 'ツールを公開しました',
      },
      { category: [], id: 'previous', title: '開発日記' },
    ],
  })
  render(await HomePage())
  expect(get).toHaveBeenCalledWith({
    endpoint: 'contents',
    queries: {
      filters: 'contentsCategory[contains]article',
      limit: 2,
      orders: '-publishedAt',
    },
  })
  expect(
    screen.getAllByRole('link').map((link) => link.getAttribute('href')),
  ).toEqual([
    '/content/detail/newest',
    '/content/detail/previous',
    '/content/latest',
  ])
  expect(screen.getByText('開発')).toBeTruthy()
  expect(screen.getByText('ツールを公開しました')).toBeTruthy()
  expect(screen.getByText('開発日記')).toBeTruthy()
  expect(
    decodeURIComponent(
      screen.getAllByAltText('thumbnail')[0].getAttribute('src') ?? '',
    ),
  ).toContain(thumbnail)
})

test('Latest keeps the article index available when there are no posts', async () => {
  const { default: HomePage } = await import('./page')
  get.mockResolvedValueOnce({ contents: [] })
  render(await HomePage())
  expect(screen.getByText('現在、公開中の記事はありません。')).toBeTruthy()
  expect(screen.getByRole('link').getAttribute('href')).toBe('/content/latest')
})
