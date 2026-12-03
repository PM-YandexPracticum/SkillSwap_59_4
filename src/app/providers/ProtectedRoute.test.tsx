import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import authReducer from '@/features/auth/model/authSlice'
import { saveAuthUser } from '@/features/auth/model/authUtils'
import { LOCAL_STORAGE_KEYS, ROUTES } from '@/shared/lib/constants'
import { ProtectedRoute } from './ProtectedRoute'

function renderProtectedRoute(path: string = ROUTES.PROFILE) {
  const store = configureStore({
    reducer: {
      auth: authReducer,
    },
  })

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path={ROUTES.PROFILE} element={<h1>Профиль</h1>} />
          </Route>

          <Route path={ROUTES.LOGIN} element={<h1>Вход</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('перенаправляет гостя на страницу входа', async () => {
    renderProtectedRoute()

    expect(await screen.findByRole('heading', { name: 'Вход' })).toBeInTheDocument()

    expect(screen.queryByRole('heading', { name: 'Профиль' })).not.toBeInTheDocument()
  })

  it('сохраняет предыдущий URL вместе с query и hash', async () => {
    const path = '/profile?tab=settings#personal'

    renderProtectedRoute(path)

    await screen.findByRole('heading', { name: 'Вход' })

    expect(localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL)).toBe(path)
  })

  it('отображает профиль авторизованному пользователю', () => {
    saveAuthUser({
      id: 'user-1',
      name: 'Иван',
      email: 'ivan@example.com',
      avatarUrl: null,
    })

    renderProtectedRoute()

    expect(screen.getByRole('heading', { name: 'Профиль' })).toBeInTheDocument()

    expect(localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL)).toBeNull()
  })
})
