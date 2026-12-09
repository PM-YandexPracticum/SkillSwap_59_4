import type { ReactNode, MouseEvent } from 'react'
import styles from './Modal.module.css'
import { IconButton } from '../IconButton'
import crossIcon from '../../assets/icons/cross.svg'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useId } from 'react'

export interface ModalProps {
  variant?: 'compact' | 'wide'
  icon?: ReactNode
  isOpen: boolean
  title?: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
  closeOnOverlayClick?: boolean
  showCloseButton?: boolean
  className?: string
}

export function Modal({
  variant = 'compact',
  icon,
  isOpen,
  title,
  subtitle,
  children,
  footer,
  onClose,
  closeOnOverlayClick = true,
  showCloseButton = true,
  className,
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      if (event.key !== 'Tab' || !modalRef.current) {
        return
      }

      const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
      )

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (!firstElement || !lastElement) {
        event.preventDefault()
        return
      }

      if (event.shiftKey) {
        if (
          document.activeElement === firstElement ||
          document.activeElement === modalRef.current
        ) {
          event.preventDefault()
          lastElement.focus()
        }
      } else if (document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const previousActiveElement = document.activeElement

    modalRef.current?.focus()

    return () => {
      if (previousActiveElement instanceof HTMLElement && previousActiveElement.isConnected) {
        previousActiveElement.focus()
      }
    }
  }, [isOpen])

  if (isOpen === false) {
    return null
  }

  const modalClassName = [
    styles.modal,
    variant === 'wide' ? styles.wide : styles.compact,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  function handleOverlayClick(event: MouseEvent<HTMLDivElement>) {
    if (closeOnOverlayClick && event.target === event.currentTarget) {
      onClose()
    }
  }

  return createPortal(
    <div onClick={handleOverlayClick} className={styles.overlay}>
      <div
        className={modalClassName}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
      >
        {icon && <div className={styles.icon}>{icon}</div>}
        {(title || subtitle) && (
          <header className={styles.header}>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
            {showCloseButton && (
              <IconButton aria-label="Закрыть" onClick={onClose} className={styles.closeButton}>
                <img src={crossIcon} alt="" />
              </IconButton>
            )}
          </header>
        )}

        <div className={styles.content}>{children}</div>

        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
