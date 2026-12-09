import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { isEmailTaken } from '@/features/auth/model/profileData'
import { Input } from '@/shared/ui/Input'
import { PasswordInput } from '@/shared/ui/PasswordInput'
import { Button } from '@/shared/ui/Button'
import { getPasswordStrength } from '../../model/passwordStrength'
import { useRegistration } from '../../model/useRegistration'
import { useToast } from '@/shared/ui/Toast'
import styles from './Step1Account.module.css'
import { WEAK_PASSWORDS } from '../../model/weakPasswords'
import { getPasswordBreachCount } from '../../api/pwnedPasswords'

export type Step1Data = {
  email: string
  password: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const EMAIL_CHECK_ERROR = 'Не удалось проверить email. Проверьте соединение и попробуйте ещё раз.'

export function Step1Account() {
  const navigate = useNavigate()
  const { data, setStep1 } = useRegistration()
  const { showToast } = useToast()
  const [emailCheckFailed, setEmailCheckFailed] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isValid },
  } = useForm<Step1Data>({
    mode: 'onTouched',
    defaultValues: data.step1 ?? { email: '', password: '' },
  })

  const password = watch('password')
  const isStrong = getPasswordStrength(password) >= 3

  const showUnavailable = (provider: string) => {
    showToast({ type: 'info', message: `Регистрация через ${provider} пока недоступна` })
  }

  const onSubmit = async (values: Step1Data) => {
    try {
      if (await isEmailTaken(values.email)) {
        setEmailCheckFailed(false)
        setError('email', { message: 'Email уже используется' })
        return
      }
      setEmailCheckFailed(false)
    } catch {
      setEmailCheckFailed(true)
      showToast({ type: 'error', message: EMAIL_CHECK_ERROR })
      return
    }
    setStep1(values)
    navigate('/register/step-2')
  }

  return (
    <div className={styles.card}>
      <button type="button" className={styles.social} onClick={() => showUnavailable('Google')}>
        <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
          />
        </svg>

        <span>Продолжить с Google</span>
      </button>
      <button type="button" className={styles.social} onClick={() => showUnavailable('Apple')}>
        <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path
            fill="#000000"
            d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
          />
        </svg>
        <span>Продолжить с Apple</span>
      </button>

      <div className={styles.divider}>или</div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="Email"
          type="email"
          placeholder="Введите email"
          autoComplete="email"
          error={errors.email?.message ?? (emailCheckFailed ? EMAIL_CHECK_ERROR : undefined)}
          {...register('email', {
            required: 'Email обязателен',
            pattern: { value: EMAIL_RE, message: 'Введите корректный email' },
            validate: async (value) => {
              try {
                const taken = await isEmailTaken(value)
                setEmailCheckFailed(false)
                return taken ? 'Email уже используется' : true
              } catch {
                // сеть недоступна: не блокируем форму, проверим email при отправке
                return true
              }
            },
          })}
        />

        <PasswordInput
          className={styles.password}
          label="Пароль"
          placeholder="Придумайте надёжный пароль"
          autoComplete="new-password"
          hint={password ? undefined : 'Пароль должен содержать не менее 8 символов'}
          error={errors.password?.message}
          {...register('password', {
            required: 'Пароль обязателен',
            minLength: {
              value: 8,
              message: 'Пароль должен содержать не менее 8 знаков',
            },
            validate: async (value) => {
              const normalized = value.trim().toLowerCase()
              if (WEAK_PASSWORDS.has(normalized)) {
                return 'Этот пароль слишком популярный, придумайте другой'
              }
              const strength = getPasswordStrength(value)
              if (strength < 3) {
                return 'Пароль слишком простой: добавьте заглавные буквы, цифры или спецсимволы'
              }
              try {
                const breachCount = await getPasswordBreachCount(value)
                if (breachCount > 0) {
                  return 'Этот пароль встречался в утечках, придумайте другой'
                }
              } catch {
                // сеть недоступна: не блокируем форму, безопасный дефолт
              }
              return true
            },
          })}
        />
        {password && isStrong && !errors.password && (
          <p className={styles.successHint}>Надёжный пароль</p>
        )}
        <Button type="submit" className={styles.submit} disabled={!isValid}>
          Далее
        </Button>
      </form>

      <p className={styles.loginLine}>
        Уже есть аккаунт?{' '}
        <button type="button" className={styles.loginLink} onClick={() => navigate('/login')}>
          Войти
        </button>
      </p>
    </div>
  )
}
