import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { Footer } from './Footer'

describe('Footer', () => {
  it('отображает логотип SkillSwap', () => {
    render(<Footer />, { wrapper: MemoryRouter })
    expect(screen.getByAltText('SkillSwap Logo')).toBeInTheDocument()
    expect(screen.getByText('SkillSwap')).toBeInTheDocument()
  })

  it('отображает все ссылки в подвале', () => {
    render(<Footer />, { wrapper: MemoryRouter })

    const linkTexts = [
      'О проекте',
      'Все навыки',
      'Контакты',
      'Блог',
      'Политика конфиденциальности',
      'Пользовательское соглашение',
    ]

    linkTexts.forEach((text) => {
      expect(screen.getByRole('link', { name: text })).toBeInTheDocument()
    })
  })
})
