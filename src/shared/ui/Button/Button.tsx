import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import styles from './Button.module.css'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'text'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', type = 'button', className, children, ...rest },
  ref,
) {
  const buttonClassName = [styles.button, styles[variant], className].filter(Boolean).join(' ')

  return (
    <button {...rest} ref={ref} type={type} className={buttonClassName}>
      {children}
    </button>
  )
})
