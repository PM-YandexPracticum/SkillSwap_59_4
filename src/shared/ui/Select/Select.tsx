import { forwardRef, useId, useState, useRef, useEffect } from 'react'
import type { KeyboardEvent } from 'react'
import styles from './Select.module.css'
import arrowIcon from '../../assets/icons/arrow.svg'

export interface SelectOption {
    value: string
    label: string
}

export interface SelectProps {
    label?: string
    placeholder?: string
    options: SelectOption[]
    value?: string
    onChange: (value: string) => void
    disabled?: boolean
    error?: string
    hint?: string
    className?: string
    id?: string
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
    {
        label,
        placeholder = 'Выберите значение',
        options,
        value,
        onChange,
        disabled = false,
        error,
        hint,
        className,
        id,
    },
    ref,
) {
    const generatedId = useId()
    const selectId = id ?? generatedId
    const listboxId = `${selectId}-listbox`

    const rootRef = useRef<HTMLDivElement>(null)

    const [isOpen, setIsOpen] = useState(false)
    const [activeIndex, setActiveIndex] = useState(-1)

    const selectedOption = options.find((option) => option.value === value)
    const handleOpen = () => {
        if (disabled) return

        const selectedIndex = options.findIndex(
            (option) => option.value === value,
        )

        setActiveIndex(
            selectedIndex >= 0 ? selectedIndex : options.length ? 0 : -1,
        )
        setIsOpen(true)
    }

    const handleClose = () => {
        setIsOpen(false)
        setActiveIndex(-1)
    }

    const handleSelect = (option: SelectOption) => {
        if (disabled) return

        onChange(option.value)
        handleClose()
    }
    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (event: MouseEvent) => {
            if (
                rootRef.current &&
                !rootRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false)
                setActiveIndex(-1)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [isOpen])
    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (disabled) return

        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault()

                if (!isOpen) {
                    handleOpen()
                } else {
                    setActiveIndex((prev) =>
                        Math.min(prev + 1, options.length - 1),
                    )
                }
                break

            case 'ArrowUp':
                event.preventDefault()

                if (!isOpen) {
                    handleOpen()
                } else {
                    setActiveIndex((prev) =>
                        options.length ? Math.max(prev - 1, 0) : -1,
                    )
                }
                break

            case 'Enter':
            case ' ':
                event.preventDefault()

                if (!isOpen) {
                    handleOpen()
                } else if (options[activeIndex]) {
                    handleSelect(options[activeIndex])
                }
                break

            case 'Escape':
                if (isOpen) {
                    event.preventDefault()
                    handleClose()
                }
                break

            case 'Tab':
                handleClose()
                break
        }
    }
    const errorId = `${selectId}-error`
    const hintId = `${selectId}-hint`

    const describedBy = error ? errorId : hint ? hintId : undefined

    const rootClassName = [styles.root, className]
        .filter(Boolean)
        .join(' ')

    const buttonClassName = [
        styles.button,
        error ? styles.buttonError : '',
        !selectedOption || value === '' ? styles.placeholder : '',
    ]
        .filter(Boolean)
        .join(' ')
    return (
        <div className={rootClassName} ref={rootRef}>
            {label && (
                <label className={styles.label} htmlFor={selectId}>
                    {label}
                </label>
            )}

            <div className={styles.field}>
                <button
                    ref={ref}
                    id={selectId}
                    type="button"
                    role="combobox"
                    className={buttonClassName}
                    disabled={disabled}
                    aria-expanded={isOpen && !disabled}
                    aria-controls={listboxId}
                    aria-haspopup="listbox"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy}
                    aria-activedescendant={
                        isOpen && !disabled && options[activeIndex]
                            ? `${listboxId}-${activeIndex}`
                            : undefined
                    }
                    onClick={isOpen ? handleClose : handleOpen}
                    onKeyDown={handleKeyDown}
                >
                    <span>
                        {selectedOption?.label ?? placeholder}
                    </span>

                    <span className={styles.arrow} aria-hidden="true">
                        <img src={arrowIcon} alt="" />
                    </span>
                </button>

                <ul
                    id={listboxId}
                    role="listbox"
                    className={styles.listbox}
                    aria-label={label || placeholder}
                    hidden={!isOpen || disabled}
                >
                    {options.map((option, index) => (
                        <li
                            key={option.value}
                            id={`${listboxId}-${index}`}
                            role="option"
                            aria-selected={option.value === value}
                            className={[
                                styles.option,
                                index === activeIndex
                                    ? styles.optionActive
                                    : '',
                            ].filter(Boolean).join(' ')}
                            onMouseEnter={() => setActiveIndex(index)}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => handleSelect(option)}
                        >
                            {option.label}
                        </li>
                    ))}
                </ul>
            </div>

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