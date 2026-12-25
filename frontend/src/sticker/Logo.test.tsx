import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { Logo } from './Logo'

afterEach(cleanup)

it('名稱可以報讀，三個 o 各是一種顏色的點', () => {
  render(<Logo size={26} />)

  const dots = screen.getByRole('img', { name: 'dotdotmove' }).querySelectorAll('[data-dot]')
  expect(new Set([...dots].map((dot) => dot.getAttribute('fill'))).size).toBe(3)
})
