import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AppDispatch, RootState } from '@/store'
import { selectCurrentUser } from '@/features/auth/model/authSlice'
import { loadFavorites, saveFavorites, type FavoritesState } from './favoritesStorage'

const emptyFavorites: string[] = []

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState: (): FavoritesState => loadFavorites(),
  reducers: {
    favoritesChanged(_state, action: PayloadAction<FavoritesState>) {
      return action.payload
    },
  },
})

const { favoritesChanged } = favoritesSlice.actions

export default favoritesSlice.reducer

export const selectFavoriteUserIds = (state: RootState): string[] => {
  const currentUser = selectCurrentUser(state)

  if (!currentUser) return emptyFavorites

  return state.favorites[currentUser.id]?.favoriteUserIds ?? emptyFavorites
}

export const toggleFavorite =
  (userId: string) => (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState()
    const currentUser = selectCurrentUser(state)

    if (!currentUser || !userId) return

    const currentIds = selectFavoriteUserIds(state)

    const favoriteUserIds = currentIds.includes(userId)
      ? currentIds.filter((id) => id !== userId)
      : [...currentIds, userId]

    const favorites = {
      ...state.favorites,
      [currentUser.id]: {
        favoriteUserIds,
      },
    }

    saveFavorites(favorites)
    dispatch(favoritesChanged(favorites))
  }
