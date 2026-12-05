import { forwardRef, useCallback, useEffect, useId, useRef, useState } from 'react'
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
  openOnHover?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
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
    openOnHover = false,
    open,
    onOpenChange,
    onClick,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = open !== undefined
  const isOpen = open ?? internalOpen
  const isField = variant === 'field'
  const isPlaceholder =
    isField && placeholder !== undefined && typeof label === 'string' && label === placeholder

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }, [])

  const setIsOpen = useCallback(
    (value: boolean) => {
      cancelClose()
      if (!isControlled) setInternalOpen(value)
      onOpenChange?.(value)
    },
    [cancelClose, isControlled, onOpenChange],
  )

  useEffect(() => cancelClose, [cancelClose])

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
  }, [isOpen, setIsOpen])

  useEffect(() => {
    if (disabled) setIsOpen(false)
  }, [disabled, setIsOpen])

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    onClick?.(event)

    if (event.defaultPrevented || disabled) return

    setIsOpen(openOnHover ? false : !isOpen)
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
      onMouseEnter={() => {
        if (openOnHover && !disabled) setIsOpen(true)
      }}
      onMouseLeave={() => {
        if (openOnHover && isOpen) {
          cancelClose()
          closeTimer.current = setTimeout(() => setIsOpen(false), 200)
        }
      }}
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
        onKeyDown={(event) => {
          onKeyDown?.(event)

          if (openOnHover && !disabled && !event.defaultPrevented && event.key === 'ArrowDown') {
            event.preventDefault()
            setIsOpen(true)
          }
        }}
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
