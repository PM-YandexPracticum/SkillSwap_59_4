import { forwardRef, useId, type InputHTMLAttributes } from 'react'

import styles from './Radio.module.css'

export interface RadioProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  className?: string
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  ({ label, className, id, ...rest }, ref) => {
    const generatedId = useId()
    const radioId = id ?? generatedId

    const containerClassName = [
      styles.container,
      rest.disabled ? styles.disabled : '',
      className || '',
    ]
      .filter(Boolean)
      .join(' ')

    return (
      <label htmlFor={radioId} className={containerClassName}>
        <input type="radio" id={radioId} ref={ref} className={styles.input} {...rest} />

        <span className={styles.circle}>
          <span className={styles.dot} />
        </span>

        <span>{label}</span>
      </label>
    )
  },
)

Radio.displayName = 'Radio'
