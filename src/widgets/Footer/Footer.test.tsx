import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ROUTES } from '@/shared/lib/constants'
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

  it('переходит на страницу проекта по ссылке «О проекте»', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={[ROUTES.HOME]}>
        <Routes>
          <Route path={ROUTES.HOME} element={<Footer />} />
          <Route path={ROUTES.ABOUT} element={<h1>Страница проекта</h1>} />
        </Routes>
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'О проекте' })

    expect(link).toHaveAttribute('href', ROUTES.ABOUT)

    await user.click(link)

    expect(screen.getByRole('heading', { name: 'Страница проекта' })).toBeInTheDocument()
  })

  it('переходит на страницу всех навыков по ссылке «Все навыки»', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={[ROUTES.HOME]}>
        <Routes>
          <Route path={ROUTES.HOME} element={<Footer />} />
          <Route path={ROUTES.ALL_SKILLS} element={<h1>Страница всех навыков</h1>} />
        </Routes>
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'Все навыки' })

    expect(link).toHaveAttribute('href', ROUTES.ALL_SKILLS)

    await user.click(link)

    expect(screen.getByRole('heading', { name: 'Страница всех навыков' })).toBeInTheDocument()
  })
})
