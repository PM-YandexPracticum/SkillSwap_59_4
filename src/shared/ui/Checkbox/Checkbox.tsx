import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes } from 'react'
import styles from './Checkbox.module.css'

export interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  className?: string
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, className, id, ...rest }, ref) => {
    const generatedId = useId()
    const checkboxId = id ?? generatedId
    return (
      <label
        htmlFor={checkboxId}
        className={[styles.container, rest.disabled ? styles.disabled : '', className || '']
          .filter(Boolean)
          .join(' ')}
      >
        <input {...rest} type="checkbox" id={checkboxId} ref={ref} className={styles.input} />
        <span className={styles.box}>
          <svg className={styles.icon} viewBox="0 0 12 10" fill="none" aria-hidden="true">
            <path
              d="M1 5L4.5 8.5L11 1"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span>{label}</span>
      </label>
    )
  },
)

Checkbox.displayName = 'Checkbox'
