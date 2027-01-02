import { expect, test } from '@jest/globals'
import { render, screen, waitFor } from '@testing-library/react'
import { Main } from './Main'

test('clears inline styles written onto the main element and keeps its children', async () => {
  render(
    <Main>
      <p>content</p>
    </Main>,
  )
  const main = screen.getByRole('main')
  main.setAttribute('style', 'height: auto !important')
  expect(main.getAttribute('style')).toBe('height: auto !important')
  await waitFor(() => expect(main.getAttribute('style')).toBe(''))
  expect(main.contains(screen.getByText('content'))).toBe(true)
})
