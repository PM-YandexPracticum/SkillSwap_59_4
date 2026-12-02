import { StrictMode } from 'react'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchUsers } from '@/api/users'
import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import { saveAuthUser, saveReturnUrl } from '@/features/auth/model/authUtils'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import { ToastProvider } from '@/shared/ui/Toast'
import { AppRouter } from '@/app/providers/RouterProvider'
import type { User } from '@/shared/types'
import LoginPage from './index'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))

const account: User = {
  id: 'user-1',
  email: 'ivan@example.com',
  password: 'SkillSwap123',
  name: 'Иван',
  avatarUrl: null,
  birthDate: '1995-01-01',
  gender: 'male',
  cityId: 'city-1',
  description: '',
  interestIds: [],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
}

const createTestStore = () =>
  configureStore({
    reducer: { users: usersReducer, skills: skillsReducer, auth: authReducer },
  })

function Destination() {
  const { pathname, search, hash } = useLocation()
  return <p data-testid="destination">{pathname + search + hash}</p>
}

function renderLogin() {
  const store = createTestStore()
  render(
    <StrictMode>
      <Provider store={store}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="*" element={<Destination />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </Provider>
    </StrictMode>,
  )
  return { store, user: userEvent.setup() }
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, password = account.password) {
  await user.type(screen.getByLabelText('Email'), account.email)
  await user.type(screen.getByLabelText('Пароль'), password)
}

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetAllMocks()
    vi.mocked(fetchUsers).mockResolvedValue([account])
    window.history.replaceState(null, '', '/')
  })

  it('отображает доступные поля, кнопки и ссылку на регистрацию', () => {
    renderLogin()

    expect(screen.getByRole('heading', { name: 'Вход', level: 1 })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'username')
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getByRole('button', { name: 'Войти' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'Зарегистрироваться' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('не отправляет пустую форму и переводит фокус на первое ошибочное поле', async () => {
    const { user } = renderLogin()

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByText('Введите email')).toBeInTheDocument()
    expect(screen.getByText('Введите пароль')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(fetchUsers).not.toHaveBeenCalled()
  })

  it('не отправляет некорректный email и пароль из одних пробелов', async () => {
    const { user } = renderLogin()
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Пароль'), '   ')

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByText('Введите корректный email')).toBeInTheDocument()
    expect(screen.getByText('Введите пароль')).toBeInTheDocument()
    expect(fetchUsers).not.toHaveBeenCalled()
  })

  it('при успешном входе создаёт сессию и переходит на главную', async () => {
    const { store, user } = renderLogin()
    await fillForm(user)

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByTestId('destination')).toHaveTextContent(/^\/$/)
    expect(store.getState().auth.currentUser).toEqual({
      id: account.id,
      name: account.name,
      email: account.email,
      avatarUrl: null,
      token: `mock_token_${account.id}`,
    })
    const savedSession = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.AUTH_USER) ?? 'null')
    expect(savedSession).toEqual(store.getState().auth.currentUser)
    expect(savedSession).not.toHaveProperty('password')
    expect(screen.queryByLabelText('Пароль')).not.toBeInTheDocument()
  })

  it('возвращает на сохранённый URL вместе с query и hash', async () => {
    saveReturnUrl('/skill/skill-1?source=favorites#description')
    const { user } = renderLogin()
    await fillForm(user)

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByTestId('destination')).toHaveTextContent(
      '/skill/skill-1?source=favorites#description',
    )
    expect(localStorage.getItem(LOCAL_STORAGE_KEYS.RETURN_URL)).toBeNull()
  })

  it('использует главную вместо внешнего URL', async () => {
    localStorage.setItem(LOCAL_STORAGE_KEYS.RETURN_URL, 'https://example.com/')
    const { user } = renderLogin()
    await fillForm(user)

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByTestId('destination')).toHaveTextContent(/^\/$/)
  })

  it.each(['/login', '/login/?again=1', '/register'])(
    'не возвращает после входа на %s',
    async (url) => {
      saveReturnUrl(url)
      const { user } = renderLogin()
      await fillForm(user)

      await user.click(screen.getByRole('button', { name: 'Войти' }))

      expect(await screen.findByTestId('destination')).toHaveTextContent(/^\/$/)
    },
  )

  it('не оставляет авторизованного пользователя на странице входа', async () => {
    saveAuthUser(account)
    saveReturnUrl('/profile')

    renderLogin()

    expect(await screen.findByTestId('destination')).toHaveTextContent('/profile')
    expect(screen.queryByRole('button', { name: 'Войти' })).not.toBeInTheDocument()
    expect(fetchUsers).not.toHaveBeenCalled()
  })

  it('показывает точную ошибку из ТЗ при неверном пароле без создания сессии', async () => {
    const { store, user } = renderLogin()
    await fillForm(user, 'wrong-password')

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email или пароль введён неверно')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Пароль')).toHaveAccessibleDescription(
      'Email или пароль введён неверно',
    )
    expect(store.getState().auth.currentUser).toBeNull()
    expect(localStorage.getItem(LOCAL_STORAGE_KEYS.AUTH_USER)).toBeNull()
  })

  it('показывает ошибку из ТЗ при неизвестном email', async () => {
    vi.mocked(fetchUsers).mockResolvedValue([])
    const { user } = renderLogin()
    await fillForm(user)

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email или пароль введён неверно')
  })

  it('очищает общую ошибку при редактировании и позволяет повторить вход', async () => {
    const { user } = renderLogin()
    await fillForm(user, 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Войти' }))
    await screen.findByRole('alert')

    await user.clear(screen.getByLabelText('Пароль'))
    await user.type(screen.getByLabelText('Пароль'), account.password)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByTestId('destination')).toHaveTextContent(/^\/$/)
    expect(fetchUsers).toHaveBeenCalledTimes(2)
  })

  it('обрабатывает ошибку загрузки и снимает блокировку отправки', async () => {
    vi.mocked(fetchUsers).mockRejectedValueOnce(new Error('Network error'))
    const { user } = renderLogin()
    await fillForm(user)

    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не удалось выполнить вход. Попробуйте ещё раз',
    )
    expect(screen.getByRole('button', { name: 'Войти' })).toBeEnabled()
    expect(screen.getByLabelText('Пароль')).not.toBeDisabled()
  })

  it('блокирует повторную отправку во время обработки', async () => {
    let resolveRequest: (users: User[]) => void = () => {}
    vi.mocked(fetchUsers).mockReturnValueOnce(
      new Promise<User[]>((resolve) => {
        resolveRequest = resolve
      }),
    )
    const { user } = renderLogin()
    await fillForm(user)

    await user.dblClick(screen.getByRole('button', { name: 'Войти' }))

    expect(screen.getByRole('button', { name: 'Входим…' })).toBeDisabled()
    expect(screen.getByLabelText('Email')).toBeDisabled()
    expect(screen.getByLabelText('Пароль')).toBeDisabled()
    expect(fetchUsers).toHaveBeenCalledTimes(1)

    resolveRequest([account])
    expect(await screen.findByTestId('destination')).toHaveTextContent(/^\/$/)
  })

  it('позволяет заполнить и отправить форму с клавиатуры', async () => {
    const { user } = renderLogin()
    await user.click(screen.getByLabelText('Email'))
    await user.keyboard(account.email)
    await user.tab()
    expect(screen.getByLabelText('Пароль')).toHaveFocus()
    await user.keyboard(account.password)

    await user.keyboard('{Enter}')

    expect(await screen.findByTestId('destination')).toHaveTextContent(/^\/$/)
  })

  it.each(['Google', 'Apple'])('сообщает о недоступности входа через %s', async (provider) => {
    const { user } = renderLogin()

    await user.click(screen.getByRole('button', { name: `Продолжить с ${provider}` }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      `Вход через ${provider} пока недоступен`,
    )
    expect(fetchUsers).not.toHaveBeenCalled()
  })

  it('закрывает страницу входа переходом на главную', async () => {
    const { user } = renderLogin()

    await user.click(screen.getByRole('button', { name: 'Закрыть' }))

    expect(await screen.findByTestId('destination')).toHaveTextContent(/^\/$/)
  })

  it('ссылка регистрации в настоящем Router не открывает форму входа повторно', async () => {
    window.history.replaceState(null, '', '/login')
    const user = userEvent.setup()
    render(
      <Provider store={createTestStore()}>
        <ToastProvider>
          <AppRouter />
        </ToastProvider>
      </Provider>,
    )
    await screen.findByRole('heading', { name: 'Вход', level: 1 })

    await user.click(screen.getByRole('link', { name: 'Зарегистрироваться' }))

    expect(await screen.findByRole('heading', { name: 'Шаг 1 из 3' })).toBeInTheDocument()
    await waitFor(() => expect(window.location.pathname).toBe('/register'))
    expect(screen.queryByRole('heading', { name: 'Вход' })).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Введите ваш пароль')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Войти' })).not.toBeInTheDocument()
  })
})
