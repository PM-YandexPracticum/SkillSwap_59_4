import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { Button } from '../Button'
import arrowIcon from '../../assets/icons/arrow.svg'
import styles from './Dropdown.module.css'

export interface DropdownProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label?: ReactNode
  panelLabel?: string
  children?: ReactNode
  rootClassName?: string
  panelClassName?: string
  variant?: 'default' | 'field'
  /** Подпись-заглушка: если label совпадает с ней — показываем её серым */
  placeholder?: string
}

export const Dropdown = forwardRef<HTMLButtonElement, DropdownProps>(function Dropdown(
  {
    label = 'Все навыки',
    panelLabel,
    children,
    className,
    rootClassName,
    panelClassName,
    variant = 'default',
    placeholder,
    type = 'button',
    disabled = false,
    onClick,
    ...rest
  },
  ref,
) {
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const isField = variant === 'field'
  const isPlaceholder =
    isField && placeholder !== undefined && typeof label === 'string' && label === placeholder

  useEffect(() => {
    if (!isOpen) return

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        rootRef.current &&
        event.target instanceof Node &&
        !rootRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (rootRef.current?.contains(document.activeElement)) {
          rootRef.current.querySelector<HTMLButtonElement>('button')?.focus()
        }
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  useEffect(() => {
    if (disabled) setIsOpen(false)
  }, [disabled])

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    onClick?.(event)

    if (event.defaultPrevented || disabled) return

    setIsOpen((previous) => !previous)
  }

  const triggerClassName = [styles.trigger, isField && styles.triggerField, className]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={[styles.root, isField && styles.rootField, rootClassName]
        .filter(Boolean)
        .join(' ')}
      ref={rootRef}
      onBlur={(event) => {
        if (
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsOpen(false)
        }
      }}
    >
      <Button
        {...rest}
        ref={ref}
        type={type}
        variant="text"
        disabled={disabled}
        className={triggerClassName}
        aria-expanded={isOpen && !disabled}
        aria-controls={panelId}
        onClick={handleClick}
      >
        <span className={isPlaceholder ? styles.triggerPlaceholder : undefined}>{label}</span>

        <span className={`${styles.arrow} ${isOpen ? styles.arrowOpen : ''}`} aria-hidden="true">
          <img src={arrowIcon} alt="" />
        </span>
      </Button>

      <div
        id={panelId}
        className={[styles.panel, panelClassName].filter(Boolean).join(' ')}
        hidden={!isOpen || disabled}
        role="region"
        aria-label={panelLabel ?? (typeof label === 'string' ? label : undefined)}
        tabIndex={0}
      >
        {children}
      </div>
    </div>
  )
})
