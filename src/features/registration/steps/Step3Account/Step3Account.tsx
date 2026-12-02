import { useNavigate } from 'react-router-dom'
import { Button } from '@/shared/ui/Button'
import styles from './Step3Account.module.css'

export function Step3Account() {
  const navigate = useNavigate()

  return (
    <div className={styles.card}>
      <h2 className={styles.title}>Шаг 3: Завершение регистрации</h2>
      <p className={styles.description}>
        Этот шаг находится в разработке. Данные будут сохранены при переходе.
      </p>

      <div className={styles.actions}>
        <Button variant="outline" onClick={() => navigate('/register/step-2')}>
          Назад
        </Button>
        {/* Кнопка «Завершить» пока не делает регистрацию — только заглушка */}
        <Button onClick={() => {}}>Завершить регистрацию</Button>
      </div>
    </div>
  )
}

export default Step3Account
