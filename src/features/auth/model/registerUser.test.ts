import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fetchUsers } from '@/api/users'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import {
  clearAuthUser,
  EmailTakenError,
  getAuthUser,
  InvalidCredentialsError,
  loginUser,
  registerUser,
  type RegistrationInput,
} from './authUtils'
import { configureStore } from '@reduxjs/toolkit'
import { act, renderHook } from '@testing-library/react'
import { StoreProvider } from '@/app/providers/StoreProvider'
import { store } from '@/store'
import { useAppSelector } from '@/store/hooks'
import authReducer, {
  registerAndSignIn,
  selectCurrentUser,
  selectSessionStatus,
  signIn,
  signOut,
  syncSavedProfile,
} from './authSlice'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))

const input: RegistrationInput = {
  email: 'Anna@Example.test',
  password: 'demo-password',
  name: 'Анна',
  avatarUrl: null,
  birthDate: '2000-05-12',
  gender: 'unspecified',
  cityId: 'city-1',
  description: '',
  interestIds: [],
}

const email = 'anna@example.test'
const storageKey = LOCAL_STORAGE_KEYS.REGISTERED_USER_PREFIX + email

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.mocked(fetchUsers).mockResolvedValue([])
})

afterEach(() => {
  localStorage.removeItem(LOCAL_STORAGE_KEYS.AUTH_USER)
  localStorage.removeItem(storageKey)
  vi.unstubAllGlobals()
})

it('сохраняет пользователя с нормализованным email и без вычисленного возраста', async () => {
  const form = { ...input, age: 26 }
  const profile = await registerUser(form)

  expect(profile.email).toBe(email)

  const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  expect(stored).toMatchObject({
    id: profile.id,
    email,
    birthDate: input.birthDate,
    password: expect.stringMatching(/^v1:[0-9a-f]{64}$/),
  })
  expect(stored).not.toHaveProperty('age')
})

it('отклоняет повторную регистрацию с другим регистром email', async () => {
  await registerUser(input)

  await expect(registerUser({ ...input, email: '  ANNA@EXAMPLE.TEST  ' })).rejects.toBeInstanceOf(
    EmailTakenError,
  )
})

it('отклоняет email мокового пользователя', async () => {
  vi.mocked(fetchUsers).mockResolvedValue([
    {
      ...input,
      id: 'mock-1',
      email: 'ANNA@EXAMPLE.TEST',
      favoriteUserIds: [],
      likesCount: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ])

  await expect(registerUser(input)).rejects.toBeInstanceOf(EmailTakenError)
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('открывает сессию зарегистрированного пользователя и завершает её при выходе', async () => {
  const profile = await registerUser(input)
  const session = await loginUser('  ANNA@EXAMPLE.TEST  ', input.password)

  expect(session).toEqual({ ...profile, token: expect.any(String) })
  expect(getAuthUser()).toEqual(session)

  const storedSession = localStorage.getItem(LOCAL_STORAGE_KEYS.AUTH_USER)
  expect(JSON.parse(storedSession ?? 'null')).toEqual(session)

  clearAuthUser()

  expect(localStorage.getItem(LOCAL_STORAGE_KEYS.AUTH_USER)).toBeNull()
  expect(getAuthUser()).toBeNull()
  expect(localStorage.getItem(storageKey)).not.toBeNull()
})

it('проверяет пароль мокового пользователя и открывает сессию', async () => {
  vi.mocked(fetchUsers).mockResolvedValue([
    {
      ...input,
      id: 'mock-1',
      email: 'ANNA@EXAMPLE.TEST',
      favoriteUserIds: [],
      likesCount: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ])

  await expect(loginUser(email, 'wrong-password')).rejects.toBeInstanceOf(InvalidCredentialsError)
  expect(getAuthUser()).toBeNull()

  const session = await loginUser(email, input.password)
  expect(session.id).toBe('mock-1')
  expect(getAuthUser()).toEqual(session)
})

it.each([
  ['unknown@example.test', input.password],
  [email, 'wrong-password'],
])('возвращает контролируемую ошибку при неверных данных для %s', async (loginEmail, password) => {
  await registerUser(input)

  await expect(loginUser(loginEmail, password)).rejects.toBeInstanceOf(InvalidCredentialsError)
  expect(getAuthUser()).toBeNull()
})

it('обрабатывает повреждённую запись зарегистрированного пользователя', async () => {
  localStorage.setItem(storageKey, '{')

  await expect(loginUser(email, input.password)).rejects.toBeInstanceOf(InvalidCredentialsError)
  expect(getAuthUser()).toBeNull()
})

it('восстанавливает сохранённую сессию при создании Redux store', () => {
  const saved = {
    id: 'user-1',
    name: 'Анна',
    email,
    avatarUrl: null,
    token: 'token-before-reload',
  }
  localStorage.setItem(LOCAL_STORAGE_KEYS.AUTH_USER, JSON.stringify(saved))

  const freshStore = configureStore({ reducer: { auth: authReducer } })

  expect(freshStore.getState().auth.currentUser).toEqual(saved)
})

function useSessionView() {
  const user = useAppSelector(selectCurrentUser)
  const status = useAppSelector(selectSessionStatus)
  return { user, status }
}

it('обновляет React-подписчика при регистрации, входе, изменении профиля и выходе', async () => {
  store.dispatch(signOut())
  const { result } = renderHook(useSessionView, { wrapper: StoreProvider })

  expect(result.current).toEqual({ user: null, status: 'guest' })

  await act(async () => {
    await store.dispatch(registerAndSignIn(input))
  })
  expect(result.current.user?.name).toBe(input.name)

  act(() => {
    store.dispatch(signOut())
  })
  expect(result.current.status).toBe('guest')

  await act(async () => {
    await store.dispatch(signIn(input.email, input.password))
  })
  expect(result.current.status).toBe('authenticated')

  const user = result.current.user
  if (!user) throw new Error('Ожидался пользователь после входа')

  act(() => {
    store.dispatch(syncSavedProfile({ ...user, name: 'Анна Иванова' }))
  })
  expect(result.current.user?.name).toBe('Анна Иванова')
  expect(getAuthUser()).toEqual({ ...user, name: 'Анна Иванова' })

  act(() => {
    store.dispatch(signOut())
  })
  expect(result.current).toEqual({ user: null, status: 'guest' })
  expect(getAuthUser()).toBeNull()
})

it('сохраняет выбранные интересы пользователя', async () => {
  await registerUser({ ...input, interestIds: ['25', '40'] })

  const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  expect(stored.interestIds).toEqual(['25', '40'])
})
