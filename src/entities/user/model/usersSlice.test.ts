import { configureStore } from '@reduxjs/toolkit'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchUsers } from '@/api/users'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import favoritesReducer from '@/features/favorites/model/favoritesSlice'
import { store } from '@/store'
import type { User } from './types'
import usersReducer, { loadUsers } from './usersSlice'
import { selectUserById, selectUsers, selectUsersError, selectUsersStatus } from './usersSelectors'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))

const user: User = {
  id: 'user-1',
  email: 'user@example.com',
  password: 'test-password',
  name: 'Иван',
  avatarUrl: null,
  birthDate: '1995-01-01',
  gender: 'male',
  cityId: 'city-1',
  description: 'Расскажу о своём навыке',
  interestIds: [],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
}

const createTestStore = () =>
  configureStore({
    reducer: {
      users: usersReducer,
      skills: skillsReducer,
      auth: authReducer,
      favorites: favoritesReducer,
    },
  })

describe('usersSlice', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('имеет начальное состояние idle и подключён к общему Store', () => {
    const initialState = { items: [], status: 'idle', error: null }

    expect(usersReducer(undefined, { type: 'unknown' })).toEqual(initialState)
    expect(store.getState().users).toEqual(initialState)
  })

  it('при pending устанавливает loading и очищает предыдущую ошибку', () => {
    const failedState = usersReducer(
      undefined,
      loadUsers.rejected(new Error('Ошибка загрузки'), 'request-1', undefined),
    )

    const state = usersReducer(failedState, loadUsers.pending('request-2', undefined))

    expect(state).toEqual({ items: [], status: 'loading', error: null })
  })

  it('при fulfilled сохраняет пользователей и устанавливает succeeded', () => {
    const state = usersReducer(undefined, loadUsers.fulfilled([user], 'request-1', undefined))

    expect(state).toEqual({ items: [user], status: 'succeeded', error: null })
  })

  it('при rejected сохраняет сообщение об ошибке и устанавливает failed', () => {
    const state = usersReducer(
      undefined,
      loadUsers.rejected(new Error('Ошибка загрузки'), 'request-1', undefined),
    )

    expect(state).toEqual({ items: [], status: 'failed', error: 'Ошибка загрузки' })
  })

  it('загружает пользователей через API и не запускает параллельный запрос', async () => {
    const testStore = createTestStore()
    let resolveRequest: (users: User[]) => void = () => {}
    const request = new Promise<User[]>((resolve) => {
      resolveRequest = resolve
    })
    vi.mocked(fetchUsers).mockReturnValueOnce(request)

    const loading = testStore.dispatch(loadUsers())
    expect(testStore.getState().users.status).toBe('loading')
    await testStore.dispatch(loadUsers())
    expect(fetchUsers).toHaveBeenCalledTimes(1)

    resolveRequest([user])
    await loading

    expect(testStore.getState().users).toEqual({
      items: [user],
      status: 'succeeded',
      error: null,
    })
  })

  it('сохраняет ошибку при неуспешном вызове API', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchUsers).mockRejectedValueOnce(new Error('Сервер недоступен'))

    await testStore.dispatch(loadUsers())

    expect(testStore.getState().users).toEqual({
      items: [],
      status: 'failed',
      error: 'Сервер недоступен',
    })
  })

  it('позволяет повторить запрос после ошибки и очищает её', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchUsers)
      .mockRejectedValueOnce(new Error('Ошибка загрузки'))
      .mockResolvedValueOnce([user])
    await testStore.dispatch(loadUsers())

    const retry = testStore.dispatch(loadUsers())
    expect(testStore.getState().users.status).toBe('loading')
    expect(testStore.getState().users.error).toBeNull()
    await retry

    expect(fetchUsers).toHaveBeenCalledTimes(2)
    expect(testStore.getState().users.status).toBe('succeeded')
    expect(testStore.getState().users.items).toEqual([user])
    expect(testStore.getState().users.error).toBeNull()
  })

  it('не загружает повторно успешно полученные данные', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchUsers).mockResolvedValue([user])
    await testStore.dispatch(loadUsers())
    const loadedState = testStore.getState().users

    await testStore.dispatch(loadUsers())

    expect(fetchUsers).toHaveBeenCalledTimes(1)
    expect(testStore.getState().users).toBe(loadedState)
  })

  it('считает пустой массив успешным результатом и не повторяет загрузку', async () => {
    const testStore = createTestStore()
    vi.mocked(fetchUsers).mockResolvedValue([])

    await testStore.dispatch(loadUsers())
    await testStore.dispatch(loadUsers())

    expect(fetchUsers).toHaveBeenCalledTimes(1)
    expect(testStore.getState().users).toEqual({ items: [], status: 'succeeded', error: null })
  })

  it('возвращает всех пользователей и пользователя по ID', () => {
    const testStore = createTestStore()
    const otherUser: User = { ...user, id: 'user-2', name: 'Мария' }
    testStore.dispatch(loadUsers.fulfilled([user, otherUser], 'request-1', undefined))
    const state = testStore.getState()

    expect(selectUsers(state)).toBe(state.users.items)
    expect(selectUserById(state, 'user-2')).toEqual(otherUser)
    expect(selectUserById(state, 'missing')).toBeUndefined()
  })

  it('возвращает статус и ошибку через селекторы', () => {
    const testStore = createTestStore()
    expect(selectUsersStatus(testStore.getState())).toBe('idle')
    expect(selectUsersError(testStore.getState())).toBeNull()

    testStore.dispatch(loadUsers.rejected(new Error('Ошибка загрузки'), 'request-1', undefined))

    expect(selectUsersStatus(testStore.getState())).toBe('failed')
    expect(selectUsersError(testStore.getState())).toBe('Ошибка загрузки')
  })
})
