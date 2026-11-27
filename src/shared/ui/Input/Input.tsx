import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import styles from './Input.module.css'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type?: 'text' | 'email' | 'password'
  label?: string
  error?: string
  hint?: string
  rightElement?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    hint,
    type = 'text',
    id,
    className,
    rightElement,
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
  const inputClassName = [
    styles.input,
    error ? styles.inputError : '',
    rightElement ? styles.inputWithRightElement : '',
  ]
    .filter(Boolean)
    .join(' ')

  const input = (
    <input
      {...rest}
      ref={ref}
      id={inputId}
      type={type}
      className={inputClassName}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
    />
  )

  return (
    <div className={rootClassName}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
      )}

      {rightElement ? (
        <div className={styles.field}>
          {input}
          <div className={styles.rightElement}>{rightElement}</div>
        </div>
      ) : (
        input
      )}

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
