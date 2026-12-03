import { Outlet, useLocation } from 'react-router-dom'
import { RegistrationProvider } from '@/features/registration/model/RegistrationProvider'
import lightBulb from '@/shared/assets/icons/light-bulb.svg'
import styles from './RegistrationPage.module.css'
import AuthHeader from '@/widgets/AuthHeader/AuthHeader'

export function RegistrationPage() {
  const { pathname } = useLocation()
  const step = pathname.includes('/step-2') ? 2 : 1

  return (
    <RegistrationProvider>
      <div className={styles.page}>
        <AuthHeader />

        <main className={styles.content}>
          <h1 className={styles.stepTitle}>Шаг {step} из 3</h1>

          <div className={styles.progress} aria-label={`Пройдено шагов: ${step - 1} из 3`}>
            {[1, 2, 3].map((n) => (
              <span key={n} className={n <= step ? styles.progressDone : styles.progressRest} />
            ))}
          </div>

          <div className={styles.panels}>
            <section className={styles.formPanel}>
              <Outlet />
            </section>

            <aside className={styles.welcomePanel}>
              <img src={lightBulb} alt="" className={styles.illustration} />
              <p className={styles.welcomeTitle}>Добро пожаловать в SkillSwap!</p>
              <p className={styles.welcomeText}>
                Присоединяйтесь к SkillSwap и обменивайтесь знаниями и навыками с другими людьми
              </p>
            </aside>
          </div>
        </main>
      </div>
    </RegistrationProvider>
  )
}
