import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes } from 'react'
import styles from './Input.module.css'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type?: 'text' | 'email' | 'password'
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    hint,
    type = 'text',
    id,
    className,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  const messageId = error ? errorId : hint ? hintId : undefined
  const describedBy = [messageId, ariaDescribedBy].filter(Boolean).join(' ') || undefined

  const rootClassName = [styles.root, className].filter(Boolean).join(' ')
  const inputClassName = [styles.input, error ? styles.inputError : ''].filter(Boolean).join(' ')

  return (
    <div className={rootClassName}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
      )}

      <input
        {...rest}
        ref={ref}
        id={inputId}
        type={type}
        className={inputClassName}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />

      {error ? (
        <p className={styles.error} id={errorId}>
          {error}
        </p>
      ) : (
        hint && (
          <p className={styles.hint} id={hintId}>
            {hint}
          </p>
        )
      )}
    </div>
  )
})
