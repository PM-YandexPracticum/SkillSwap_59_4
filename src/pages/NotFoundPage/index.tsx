import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/shared/lib/constants'
import { Button } from '@/shared/ui/Button'
import notFoundImage from '@/shared/assets/illustrations/error-404.svg'
import styles from './NotFoundPage.module.css'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <section className={styles.page}>
      <div className={styles.content}>
        <img className={styles.illustration} src={notFoundImage} alt="Ошибка 404" />

        <div className={styles.message}>
          <h1 className={styles.title}>Страница не найдена</h1>
          <p className={styles.description}>
            К сожалению, эта страница недоступна. Вернитесь на главную страницу или попробуйте позже
          </p>
        </div>

        <div className={styles.actions}>
          <Button variant="outline">Сообщить об ошибке</Button>
          <Button onClick={() => navigate(ROUTES.HOME)}>На главную</Button>
        </div>
      </div>
    </section>
  )
}
