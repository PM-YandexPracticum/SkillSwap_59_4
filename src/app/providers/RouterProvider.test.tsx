import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import { ToastProvider } from '@/shared/ui/Toast'
import { ROUTES } from '@/shared/lib/constants'
import { AppRouter } from './RouterProvider'

function renderRouter(path: string) {
  window.history.replaceState(null, '', path)

  const store = configureStore({
    reducer: {
      users: usersReducer,
      skills: skillsReducer,
      auth: authReducer,
    },
  })

  render(
    <Provider store={store}>
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </Provider>,
  )
}

describe('AppRouter', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', ROUTES.HOME)
  })

  it('открывает публичную страницу входа', async () => {
    renderRouter(ROUTES.LOGIN)

    expect(await screen.findByRole('heading', { name: 'Вход', level: 1 })).toBeInTheDocument()
  })

  it('перенаправляет гостя с профиля на страницу входа', async () => {
    renderRouter(ROUTES.PROFILE)

    expect(await screen.findByRole('heading', { name: 'Вход', level: 1 })).toBeInTheDocument()

    expect(window.location.pathname).toBe(ROUTES.LOGIN)
  })

  it('отображает страницу 404 для неизвестного маршрута', async () => {
    renderRouter('/unknown-page')

    expect(await screen.findByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument()
  })
})
