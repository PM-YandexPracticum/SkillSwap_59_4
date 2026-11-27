import { useEffect, useId, useRef } from 'react'
import { Button } from '@/shared/ui/Button'
import { IconButton } from '@/shared/ui/IconButton'
import closeIcon from '@/shared/assets/icons/cross.svg'
import ideaIcon from '@/shared/assets/icons/idea.svg'
import styles from './Toast.module.css'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastProps {
  type?: ToastType
  title?: string
  message: string
  /** Время показа в мс. 0 или меньше — не закрывать автоматически */
  duration?: number
  /** Показывать кнопку закрытия */
  closable?: boolean
  action?: ToastAction
  className?: string
  onClose?: () => void
}

export const DEFAULT_TOAST_DURATION = 5000

export function Toast({
  type = 'success',
  title,
  message,
  duration = DEFAULT_TOAST_DURATION,
  closable = true,
  action,
  className,
  onClose,
}: ToastProps) {
  const titleId = useId()
  const messageId = useId()

  // Храним актуальный onClose в ref, чтобы перерисовка родителя не сбрасывала таймер
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (duration <= 0) return

    const timerId = window.setTimeout(() => onCloseRef.current?.(), duration)
    return () => window.clearTimeout(timerId)
  }, [duration])

  const toastClassName = [styles.toast, styles[type], className].filter(Boolean).join(' ')

  return (
    <div
      className={toastClassName}
      role={type === 'error' ? 'alert' : 'status'}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={messageId}
      data-type={type}
    >
      <img className={styles.icon} src={ideaIcon} alt="" />

      <div className={styles.content}>
        {title && (
          <p className={styles.title} id={titleId}>
            {title}
          </p>
        )}

        <p className={styles.message} id={messageId}>
          {message}
        </p>

        {action && (
          <Button variant="outline" className={styles.action} onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </div>

      {closable && (
        <IconButton className={styles.close} aria-label="Закрыть уведомление" onClick={onClose}>
          <img src={closeIcon} alt="" />
        </IconButton>
      )}
    </div>
  )
}
