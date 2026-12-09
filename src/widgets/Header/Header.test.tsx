import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { Header } from './Header'
import authReducer from '@/features/auth/model/authSlice'
import type { AuthUser } from '@/shared/types'
import { ROUTES } from '@/shared/lib/constants'

const makeStore = () => configureStore({ reducer: { auth: authReducer } })

function LocationSearch() {
  const { search } = useLocation()
  return <div data-testid="location-search">{search}</div>
}

const renderWithRoutes = (initialEntry = '/') => {
  const store = makeStore()

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <LocationSearch />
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

  it('восстанавливает поисковый запрос из URL', () => {
    renderWithRoutes('/?search=Гитара')

    expect(screen.getByRole('searchbox')).toHaveValue('Гитара')
  })

  it('сохраняет поисковый запрос и другие параметры URL', () => {
    renderWithRoutes('/?city=13')

    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'Гитара' },
    })

    const params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '')

    expect(params.get('search')).toBe('Гитара')
    expect(params.get('city')).toBe('13')
  })

  it('удаляет поисковый запрос при очистке поля', () => {
    renderWithRoutes('/?search=Гитара&city=13')

    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: '' },
    })

    const params = new URLSearchParams(screen.getByTestId('location-search').textContent ?? '')

    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(params.has('search')).toBe(false)
    expect(params.get('city')).toBe('13')
  })
  it('при клике на сердечко переходит на страницу избранного', () => {
    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: { currentUser: testUser },
      },
    })

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[ROUTES.HOME]}>
          <Routes>
            <Route path={ROUTES.HOME} element={<Header />} />
            <Route path={ROUTES.FAVORITES} element={<h1>Избранное</h1>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'избранное' }))

    expect(screen.getByRole('heading', { name: 'Избранное' })).toBeInTheDocument()
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})
