import { expect, jest, test } from '@jest/globals'
import { render } from '@testing-library/react'
import { ContentDetail } from './ContentDetail'

const renderArticle = (html: string) => (
  <ContentDetail
    content={{
      category: [],
      content: html,
      contentsCategory: [],
      createdAt: '',
      id: 'article',
      revisedAt: '',
      title: 'Test',
      updatedAt: '',
    }}
    toc={[]}
  />
)

test('only loads widgets for embedded tweets and refreshes them on navigation', () => {
  const widgets = 'script[src="https://platform.twitter.com/widgets.js"]'
  const { container, rerender } = render(
    renderArticle('<a href="https://twitter.com/waku_P">X</a>'),
  )
  expect(document.querySelector(widgets)).toBeNull()
  rerender(
    renderArticle('<blockquote class="twitter-tweet">First</blockquote>'),
  )
  expect(document.querySelectorAll(widgets)).toHaveLength(1)

  const load = jest.fn()
  window.twttr = { widgets: { load } }
  try {
    rerender(
      renderArticle('<blockquote class="twitter-tweet">Second</blockquote>'),
    )
    expect(load).toHaveBeenCalledWith(
      container.querySelector('blockquote')?.parentElement,
    )
    rerender(renderArticle('<p>Plain text</p>'))
    expect(load).toHaveBeenCalledTimes(1)
    expect(document.querySelectorAll(widgets)).toHaveLength(1)
  } finally {
    window.twttr = undefined
  }
})
