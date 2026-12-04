import { configureStore } from '@reduxjs/toolkit'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer, { signOut } from '@/features/auth/model/authSlice'
import { saveAuthUser } from '@/features/auth/model/authUtils'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import favoritesReducer, { selectFavoriteUserIds, toggleFavorite } from './favoritesSlice'
import { loadFavorites } from './favoritesStorage'

function createTestStore() {
  return configureStore({
    reducer: {
      users: usersReducer,
      skills: skillsReducer,
      auth: authReducer,
      favorites: favoritesReducer,
    },
  })
}

function authorize(userId = 'user-1') {
  saveAuthUser({
    id: userId,
    name: userId,
    email: `${userId}@example.test`,
    avatarUrl: null,
  })
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  localStorage.clear()
})

describe('favoritesSlice', () => {
  it('возвращает пустой список избранного', () => {
    authorize()
    const store = createTestStore()

    expect(selectFavoriteUserIds(store.getState())).toEqual([])
  })

  it('добавляет пользователя в избранное', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))

    expect(selectFavoriteUserIds(store.getState())).toEqual(['user-2'])
  })

  it('удаляет пользователя при повторном нажатии', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))
    store.dispatch(toggleFavorite('user-2'))

    expect(selectFavoriteUserIds(store.getState())).toEqual([])
  })

  it('сохраняет избранное в localStorage', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))
    store.dispatch(toggleFavorite('user-3'))

    expect(loadFavorites()).toEqual({
      'user-1': {
        favoriteUserIds: ['user-2', 'user-3'],
      },
    })
  })

  it('не создаёт дублирующиеся ID', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))
    store.dispatch(toggleFavorite('user-3'))
    store.dispatch(toggleFavorite('user-2'))
    store.dispatch(toggleFavorite('user-2'))

    const ids = selectFavoriteUserIds(store.getState())

    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('user-2')
    expect(ids).toContain('user-3')
  })

  it('восстанавливает избранное после создания нового store', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))
    store.dispatch(toggleFavorite('user-3'))

    const restoredStore = createTestStore()

    expect(selectFavoriteUserIds(restoredStore.getState())).toEqual(['user-2', 'user-3'])
  })

  it('не позволяет гостю изменять избранное', () => {
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))

    expect(selectFavoriteUserIds(store.getState())).toEqual([])
    expect(localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES)).toBeNull()
  })

  it('хранит избранное отдельно для каждого пользователя', () => {
    authorize('user-1')
    const firstStore = createTestStore()

    firstStore.dispatch(toggleFavorite('user-3'))

    authorize('user-2')
    const secondStore = createTestStore()

    expect(selectFavoriteUserIds(secondStore.getState())).toEqual([])

    secondStore.dispatch(toggleFavorite('user-4'))

    expect(selectFavoriteUserIds(secondStore.getState())).toEqual(['user-4'])

    authorize('user-1')
    const restoredStore = createTestStore()

    expect(selectFavoriteUserIds(restoredStore.getState())).toEqual(['user-3'])
  })

  it('сохраняет избранное после выхода и повторной авторизации', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))
    store.dispatch(signOut())

    expect(selectFavoriteUserIds(store.getState())).toEqual([])

    authorize()
    const restoredStore = createTestStore()

    expect(selectFavoriteUserIds(restoredStore.getState())).toEqual(['user-2'])
  })

  it('не добавляет пустой ID', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite(''))

    expect(selectFavoriteUserIds(store.getState())).toEqual([])
  })

  it('сохраняет удаление из избранного после перезагрузки', () => {
    authorize()
    const store = createTestStore()

    store.dispatch(toggleFavorite('user-2'))
    store.dispatch(toggleFavorite('user-2'))

    const restoredStore = createTestStore()

    expect(selectFavoriteUserIds(restoredStore.getState())).toEqual([])
  })
})
