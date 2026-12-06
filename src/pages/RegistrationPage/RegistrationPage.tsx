import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { RegistrationProvider } from '@/features/registration/model/RegistrationProvider'
import { ROUTES } from '@/shared/lib/constants'
import lightBulb from '@/shared/assets/icons/light-bulb.svg'
import userInfo from '@/shared/assets/icons/user-info.svg'
import schoolBoard from '@/shared/assets/icons/school-board.svg'
import styles from './RegistrationPage.module.css'
import { Header } from '@/widgets/Header/Header'

const stepFromPath = (pathname: string) => {
  const match = pathname.match(/\/step-(\d)(?:\/|$)/)
  if (match) return Number(match[1])
  return 1
}

const WELCOME: Record<number, { image: string; title: string; text: string }> = {
  1: {
    image: lightBulb,
    title: 'Добро пожаловать в SkillSwap!',
    text: 'Присоединяйтесь к SkillSwap и обменивайтесь знаниями и навыками с другими людьми',
  },
  2: {
    image: userInfo,
    title: 'Расскажите немного о себе',
    text: 'Это поможет другим людям лучше вас узнать, чтобы выбрать для обмена',
  },
  3: {
    image: schoolBoard,
    title: 'Укажите, чем вы готовы поделиться',
    text: 'Так другие люди смогут увидеть ваши предложения и предложить вам обмен!',
  },
}

export function RegistrationPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const step = stepFromPath(pathname)
  const welcome = WELCOME[step] ?? WELCOME[1]

  return (
    <RegistrationProvider>
      <div className={styles.page}>
        <Header
          variant="auth"
          onClose={() => navigate(ROUTES.HOME)}
          className={styles.headerCompact}
        />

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
              <img src={welcome.image} alt="" className={styles.illustration} />
              <p className={styles.welcomeTitle}>{welcome.title}</p>
              <p className={styles.welcomeText}>{welcome.text}</p>
            </aside>
          </div>
        </main>
      </div>
    </RegistrationProvider>
  )
}
