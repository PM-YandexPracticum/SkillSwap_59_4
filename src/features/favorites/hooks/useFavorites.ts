import { useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectCurrentUser } from '@/features/auth/model/authSlice'
import { saveReturnUrl } from '@/features/auth/model/authUtils'
import { ROUTES } from '@/shared/lib/constants'
import { selectFavoriteUserIds, toggleFavorite } from '../model/favoritesSlice'

export function useFavorites() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()

  const currentUser = useAppSelector(selectCurrentUser)
  const favoriteUserIds = useAppSelector(selectFavoriteUserIds)

  function isFavorite(userId: string): boolean {
    return favoriteUserIds.includes(userId)
  }

  function onFavoriteToggle(userId: string): void {
    if (!currentUser) {
      saveReturnUrl(pathname + search + hash)
      navigate(ROUTES.LOGIN)
      return
    }

    dispatch(toggleFavorite(userId))
  }

  return { isFavorite, onFavoriteToggle }
}
