import { Link, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/shared/lib/constants'
import logo from '@/shared/assets/logo/logo.svg'
import styles from './AuthHeader.module.css'

export default function AuthHeader() {
  const navigate = useNavigate()

  return (
    <header className={styles.header}>
      <Link to={ROUTES.HOME} className={styles.logo} aria-label="SkillSwap — главная">
        <img src={logo} alt="SkillSwap" width={40} height={40} />
        <span>SkillSwap</span>
      </Link>
      <button type="button" className={styles.close} onClick={() => navigate(ROUTES.HOME)}>
        Закрыть <span aria-hidden="true">×</span>
      </button>
    </header>
  )
}
