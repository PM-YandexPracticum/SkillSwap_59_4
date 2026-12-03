import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { Header } from './Header'
import authReducer from '@/features/auth/model/authSlice'
import type { AuthUser } from '@/shared/types'
import { ROUTES } from '@/shared/lib/constants'

const makeStore = () => configureStore({ reducer: { auth: authReducer } })

const renderWithRoutes = () => {
  const store = makeStore()

  render(
    <Provider store={store}>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Header />} />
          <Route path={ROUTES.LOGIN} element={<div>Login page stub</div>} />
          <Route path={ROUTES.REGISTER} element={<div>Register page stub</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

const testUser: AuthUser = {
  id: '1',
  name: 'Анна',
  email: 'anna@example.test',
  avatarUrl: '',
  token: 'test-token',
}

const renderWithUser = () => {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: { currentUser: testUser } },
  })

  render(
    <Provider store={store}>
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    </Provider>,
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

  it('для авторизованного вместо кнопок входа показывает действия пользователя', () => {
    renderWithUser()

    expect(screen.queryByRole('button', { name: 'Войти' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Зарегистрироваться' })).not.toBeInTheDocument()
    expect(screen.getByText('Анна')).toBeInTheDocument()
    expect(screen.getByLabelText('уведомления')).toBeInTheDocument()
    expect(screen.getByLabelText('избранное')).toBeInTheDocument()
  })

  it('выход из аккаунта возвращает гостевые кнопки', () => {
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    })

    renderWithUser()

    fireEvent.click(screen.getByRole('button', { name: 'Анна' }))
    fireEvent.click(screen.getByRole('button', { name: 'Выйти из аккаунта' }))

    expect(screen.getByRole('button', { name: 'Войти' })).toBeInTheDocument()
    expect(screen.queryByText('Анна')).not.toBeInTheDocument()
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})
