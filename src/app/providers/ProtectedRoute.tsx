import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import { selectSessionStatus } from '@/features/auth/model/authSlice'
import { saveReturnUrl } from '@/features/auth/model/authUtils'
import { ROUTES } from '@/shared/lib/constants'

export function ProtectedRoute() {
  const status = useAppSelector(selectSessionStatus)
  const { pathname, search, hash } = useLocation()

  useEffect(() => {
    if (status === 'guest') {
      saveReturnUrl(pathname + search + hash)
    }
  }, [status, pathname, search, hash])

  if (status === 'guest') {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  return <Outlet />
}
