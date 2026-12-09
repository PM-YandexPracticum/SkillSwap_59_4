import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'

export type FavoritesState = Record<string, { favoriteUserIds: string[] }>

export function loadFavorites(): FavoritesState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES)

    if (raw === null) return {}

    const data: unknown = JSON.parse(raw)

    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      return {}
    }

    return Object.fromEntries(
      Object.entries(data).flatMap(([userId, value]) => {
        if (value === null || typeof value !== 'object' || !Array.isArray(value.favoriteUserIds)) {
          return []
        }

        const ids = value.favoriteUserIds.filter(
          (id: unknown): id is string => typeof id === 'string' && id.length > 0,
        )

        return [[userId, { favoriteUserIds: [...new Set<string>(ids)] }]]
      }),
    )
  } catch {
    return {}
  }
}

export function saveFavorites(favorites: FavoritesState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEYS.FAVORITES, JSON.stringify(favorites))
  } catch (error) {
    console.error('Не удалось сохранить избранное', error)
  }
}
