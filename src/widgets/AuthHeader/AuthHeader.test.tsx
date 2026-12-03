import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import AuthHeader from './AuthHeader'

function renderWithRoutes() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<AuthHeader />} />
        <Route path="/" element={<div>Home page stub</div>} />
      </Routes>
    </MemoryRouter>,
  )
  return { user: userEvent.setup() }
}

describe('AuthHeader', () => {
  it('отображает логотип и кнопку закрытия', () => {
    renderWithRoutes()

    expect(screen.getByRole('img', { name: 'SkillSwap' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Закрыть' })).toBeInTheDocument()
  })

  it('кнопка закрытия ведёт на главную', async () => {
    const { user } = renderWithRoutes()

    await user.click(screen.getByRole('button', { name: 'Закрыть' }))

    expect(screen.getByText('Home page stub')).toBeInTheDocument()
  })

  it('логотип ведёт на главную', async () => {
    const { user } = renderWithRoutes()

    await user.click(screen.getByRole('img', { name: 'SkillSwap' }))

    expect(screen.getByText('Home page stub')).toBeInTheDocument()
  })
})
