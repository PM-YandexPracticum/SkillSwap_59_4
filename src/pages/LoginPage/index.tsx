import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { signIn, selectCurrentUser } from '@/features/auth/model/authSlice'
import { InvalidCredentialsError, takeReturnUrl } from '@/features/auth/model/authUtils'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { ROUTES } from '@/shared/lib/constants'
import { Input } from '@/shared/ui/Input'
import { PasswordInput } from '@/shared/ui/PasswordInput'
import { Button } from '@/shared/ui/Button'
import { useToast } from '@/shared/ui/Toast'
import logo from '@/shared/assets/logo/logo.svg'
import bulb from '@/shared/assets/icons/light-bulb.svg'
import google from '@/shared/assets/icons/google.svg'
import apple from '@/shared/assets/icons/apple.svg'
import cross from '@/shared/assets/icons/cross.svg'
import styles from './LoginPage.module.css'

interface LoginValues {
  email: string
  password: string
}

const INVALID_CREDENTIALS = 'Email или пароль введён неверно'

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector(selectCurrentUser)
  const navigate = useNavigate()
  const { showToast } = useToast()
  const isSending = useRef(false)
  const hasRedirected = useRef(false)
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ defaultValues: { email: '', password: '' } })

  useEffect(() => {
    if (!currentUser || hasRedirected.current) return
    hasRedirected.current = true

    const savedUrl = takeReturnUrl()
    const pathname = savedUrl?.split(/[?#]/)[0].replace(/\/+$/, '')
    const destination =
      pathname === ROUTES.LOGIN || pathname === ROUTES.REGISTER
        ? ROUTES.HOME
        : (savedUrl ?? ROUTES.HOME)

    navigate(destination, { replace: true })
  }, [currentUser, navigate])

  async function onSubmit({ email, password }: LoginValues) {
    if (isSending.current) return
    isSending.current = true

    try {
      await dispatch(signIn(email, password))
    } catch (error) {
      const invalidCredentials = error instanceof InvalidCredentialsError
      setError('root.server', {
        type: invalidCredentials ? 'credentials' : 'server',
        message: invalidCredentials
          ? INVALID_CREDENTIALS
          : 'Не удалось выполнить вход. Попробуйте ещё раз',
      })
    } finally {
      isSending.current = false
    }
  }

  function showUnavailable(provider: string) {
    showToast({ type: 'info', message: `Вход через ${provider} пока недоступен` })
  }

  if (currentUser) return null

  const serverError = errors.root?.server
  const credentialsError = serverError?.type === 'credentials' ? serverError.message : undefined
  const fieldClassName = credentialsError ? styles.credentialsError : undefined

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to={ROUTES.HOME} className={styles.logo} aria-label="SkillSwap — главная">
          <img src={logo} alt="" width={40} height={40} />
          <span>SkillSwap</span>
        </Link>
        <Button className={styles.closeButton} onClick={() => navigate(ROUTES.HOME)}>
          Закрыть
          <img src={cross} alt="" width={12} height={12} />
        </Button>
      </header>

      <h1 className={styles.title}>Вход</h1>

      <div className={styles.content}>
        <section className={styles.card} aria-label="Вход в аккаунт">
          <div className={styles.socialButtons}>
            <Button
              variant="outline"
              className={styles.socialButton}
              disabled={isSubmitting}
              onClick={() => showUnavailable('Google')}
            >
              <img src={google} alt="" width={24} height={24} />
              Продолжить с Google
            </Button>
            <Button
              variant="outline"
              className={styles.socialButton}
              disabled={isSubmitting}
              onClick={() => showUnavailable('Apple')}
            >
              <img src={apple} alt="" width={24} height={24} />
              Продолжить с Apple
            </Button>
          </div>

          <div className={styles.divider}>или</div>

          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            onChange={() => clearErrors('root')}
            aria-busy={isSubmitting}
          >
            <div className={styles.fields}>
              <Input
                {...register('email', {
                  required: 'Введите email',
                  setValueAs: (value: string) => value.trim(),
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Введите корректный email',
                  },
                })}
                label="Email"
                type="email"
                placeholder="Введите email"
                autoComplete="username"
                disabled={isSubmitting}
                error={errors.email?.message ?? credentialsError}
                className={fieldClassName}
              />
              <PasswordInput
                {...register('password', {
                  required: 'Введите пароль',
                  validate: (value) => value.trim().length > 0 || 'Введите пароль',
                })}
                label="Пароль"
                placeholder="Введите ваш пароль"
                autoComplete="current-password"
                disabled={isSubmitting}
                error={errors.password?.message ?? credentialsError}
                className={fieldClassName}
              />
            </div>

            {serverError && (
              <p className={styles.serverError} role="alert">
                {serverError.message}
              </p>
            )}

            <Button className={styles.submitButton} type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Входим…' : 'Войти'}
            </Button>
          </form>

          <Link className={styles.registerLink} to={ROUTES.REGISTER}>
            Зарегистрироваться
          </Link>
        </section>

        <section className={`${styles.card} ${styles.welcome}`} aria-labelledby="welcome-title">
          <img className={styles.illustration} src={bulb} alt="" width={300} height={300} />
          <h2 className={styles.welcomeTitle} id="welcome-title">
            С возвращением в SkillSwap!
          </h2>
          <p className={styles.welcomeText}>Обменивайтесь знаниями и навыками с другими людьми</p>
        </section>
      </div>
    </main>
  )
}
