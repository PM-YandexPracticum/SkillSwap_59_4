import styles from './Header.module.css'
import Notification from '@/shared/assets/icons/notification.svg'
import Like from '@/shared/assets/icons/like.svg'
import ActiveLike from '@/shared/assets/icons/active-like.svg'
import UserCircle from '@/shared/assets/icons/user-circle.svg'
import LogOut from '@/shared/assets/icons/logout.svg'

import { IconButton } from '@/shared/ui/IconButton'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { ROUTES } from '@/shared/lib/constants'
import { selectCurrentUser, signOut } from '@/features/auth/model/authSlice'
import { Dropdown } from '@/shared/ui/Dropdown'
import type { AuthUser } from '@/shared/types'

export function HeaderAuthActions() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAppSelector(selectCurrentUser)
  if (!user) return null

  const isFavorites = location.pathname === ROUTES.FAVORITES

  return (
    <>
      <IconButton className={styles.headerIcon} aria-label="уведомления">
        <img className={styles.notificationIcon} src={Notification} alt="" />
      </IconButton>
      <IconButton
        className={styles.headerIcon}
        aria-label="избранное"
        onClick={() => navigate(ROUTES.FAVORITES)}
      >
        <img className={styles.likeIcon} src={isFavorites ? ActiveLike : Like} alt="" />
      </IconButton>
      <UserMenu user={user} />
    </>
  )
}

function UserMenu({ user }: { user: AuthUser }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const handleSignOut = () => {
    dispatch(signOut())
    navigate(ROUTES.HOME)
  }

  return (
    <div className={styles.userMenu}>
      <Dropdown
        label={
          <div className={styles.userTrigger}>
            <span className={styles.userName}>{user.name}</span>
            {user.avatarUrl ? (
              <img className={styles.avatar} src={user.avatarUrl} alt="" />
            ) : (
              <img className={styles.defaultAvatar} src={UserCircle} alt="" />
            )}
          </div>
        }
        panelLabel="Меню пользователя"
      >
        <div className={styles.userMenuList}>
          <Link className={`${styles.textlink} ${styles.userMenuItem}`} to={ROUTES.PROFILE}>
            Личный кабинет
          </Link>
          <button
            className={`${styles.userMenuItem} ${styles.logoutButton}`}
            type="button"
            onClick={handleSignOut}
          >
            Выйти из аккаунта
            <img className={styles.logoutIcon} src={LogOut} alt="" />
          </button>
        </div>
      </Dropdown>
    </div>
  )
}
