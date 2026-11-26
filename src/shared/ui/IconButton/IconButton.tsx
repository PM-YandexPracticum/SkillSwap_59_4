import { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './IconButton.module.css'

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  'aria-label': string
  children: ReactNode
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { type = 'button', className, children, 'aria-label': ariaLabel, ...rest },
  ref,
) {
  const buttonClassName = [styles.iconButton, className].filter(Boolean).join(' ')

  return (
    <button {...rest} ref={ref} type={type} aria-label={ariaLabel} className={buttonClassName}>
      <span className={styles.icon} aria-hidden="true">
        {children}
      </span>
    </button>
  )
})
