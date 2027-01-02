import { expect, jest, test } from '@jest/globals'
import { render } from '@testing-library/react'

let mockPathname = '/products'
jest.mock('next/navigation', () => ({ usePathname: () => mockPathname }))

test('the shared logo switches to a local fragment after navigating home', async () => {
  const { HomeLink } = await import('./index')
  const { getByRole, rerender } = render(<HomeLink>MiyuLab</HomeLink>)
  const link = () => getByRole('link', { name: 'MiyuLab' })
  expect(link().getAttribute('href')).toBe('/')

  mockPathname = '/'
  rerender(<HomeLink>MiyuLab</HomeLink>)
  expect(link().getAttribute('href')).toBe('#')
})
