import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import { loadFavorites, saveFavorites } from './favoritesStorage'

const storageKey = LOCAL_STORAGE_KEYS.FAVORITES

beforeEach(() => {
  localStorage.removeItem(storageKey)
})

afterEach(() => {
  localStorage.removeItem(storageKey)
})

describe('favoritesStorage', () => {
  it('возвращает пустое состояние при отсутствии записи', () => {
    expect(loadFavorites()).toEqual({})
  })

  it('сохраняет и восстанавливает избранное пользователей', () => {
    const favorites = {
      'user-1': {
        favoriteUserIds: ['user-2', 'user-3'],
      },
      'user-4': {
        favoriteUserIds: ['user-5'],
      },
    }

    saveFavorites(favorites)

    expect(loadFavorites()).toEqual(favorites)
    expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual(favorites)
  })

  it('удаляет повторяющиеся ID при восстановлении', () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        'user-1': {
          favoriteUserIds: ['user-2', 'user-2', 'user-3'],
        },
      }),
    )

    expect(loadFavorites()).toEqual({
      'user-1': {
        favoriteUserIds: ['user-2', 'user-3'],
      },
    })
  })

  it('исключает некорректные ID', () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        'user-1': {
          favoriteUserIds: ['user-2', 123, null, '', {}, 'user-3'],
        },
      }),
    )

    expect(loadFavorites()).toEqual({
      'user-1': {
        favoriteUserIds: ['user-2', 'user-3'],
      },
    })
  })

  it.each(['{', 'null', '[]', '"invalid"'])(
    'возвращает пустое состояние при повреждённых данных: %s',
    (raw) => {
      localStorage.setItem(storageKey, raw)

      expect(loadFavorites()).toEqual({})
    },
  )

  it('пропускает некорректные записи пользователей', () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        'user-1': null,
        'user-2': { favoriteUserIds: 'invalid' },
        'user-3': {},
        'user-4': { favoriteUserIds: ['user-5'] },
      }),
    )

    expect(loadFavorites()).toEqual({
      'user-4': {
        favoriteUserIds: ['user-5'],
      },
    })
  })

  it('сохраняет пустой список избранного', () => {
    saveFavorites({
      'user-1': {
        favoriteUserIds: [],
      },
    })

    expect(loadFavorites()).toEqual({
      'user-1': {
        favoriteUserIds: [],
      },
    })
  })
})
