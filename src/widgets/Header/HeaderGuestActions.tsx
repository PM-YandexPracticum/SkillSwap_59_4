import styles from './Header.module.css'

import { Button } from '@/shared/ui/Button'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/shared/lib/constants'

export function HeaderGuestActions() {
  const navigate = useNavigate()

  return (
    <div className={styles.guestActions}>
      <Button className={styles.login} onClick={() => navigate(ROUTES.LOGIN)}>
        Войти
      </Button>
      <Button className={styles.register} onClick={() => navigate(ROUTES.REGISTER)}>
        Зарегистрироваться
      </Button>
    </div>
  )
}
