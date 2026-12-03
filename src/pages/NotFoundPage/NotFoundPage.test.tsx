import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ROUTES } from '@/shared/lib/constants'
import NotFoundPage from './index'

describe('NotFoundPage', () => {
  it('отображает заголовок, описание и иллюстрацию', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument()

    expect(
      screen.getByText(
        'К сожалению, эта страница недоступна. Вернитесь на главную страницу или попробуйте позже',
      ),
    ).toBeInTheDocument()

    expect(screen.getByRole('img', { name: 'Ошибка 404' })).toBeInTheDocument()
  })

  it('отображает обе кнопки', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: 'Сообщить об ошибке' })).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'На главную' })).toBeInTheDocument()
  })

  it('переходит на главную страницу при нажатии кнопки', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/unknown-page']}>
        <Routes>
          <Route path={ROUTES.HOME} element={<h1>Каталог</h1>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'На главную' }))

    expect(await screen.findByRole('heading', { name: 'Каталог' })).toBeInTheDocument()
  })
})
