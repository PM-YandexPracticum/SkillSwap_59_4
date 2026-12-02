import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Header } from './Header'
import { ROUTES } from '@/shared/lib/constants'

const renderWithRoutes = () => {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Header />} />
        <Route path={ROUTES.LOGIN} element={<div>Login page stub</div>} />
        <Route path={ROUTES.REGISTER} element={<div>Register page stub</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Header', () => {
  it('отображает основные элементы', () => {
    renderWithRoutes()

    expect(screen.getByRole('img', { name: 'SkillSwap Logo' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Искать навык')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Войти' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Зарегистрироваться' })).toBeInTheDocument()
  })

  it('при клике на "Войти" происходит переход на страницу входа', () => {
    renderWithRoutes()

    fireEvent.click(screen.getByRole('button', { name: 'Войти' }))

    expect(screen.getByText('Login page stub')).toBeInTheDocument()
  })

  it('при клике на "Зарегистрироваться" происходит переход на страницу регистрации', () => {
    renderWithRoutes()

    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))

    expect(screen.getByText('Register page stub')).toBeInTheDocument()
  })
})
