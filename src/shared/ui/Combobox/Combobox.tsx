import { forwardRef, useId, useState, useRef, useEffect } from 'react'
import type { KeyboardEvent } from 'react'
import styles from './Combobox.module.css'
import crossIcon from '../../assets/icons/cross.svg'
import arrowIcon from '../../assets/icons/arrow.svg'

export interface ComboboxOption {
    value: string
    label: string
}

export interface ComboboxProps {
    label?: string
    placeholder?: string
    options: ComboboxOption[]
    value?: string
    onChange: (value: string) => void
    disabled?: boolean
    error?: string
    hint?: string
    className?: string
    id?: string
}
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(
    function Combobox(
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
        const comboboxId = id ?? generatedId
        const listboxId = `${comboboxId}-listbox`
        const rootRef = useRef<HTMLDivElement>(null)

        const [isOpen, setIsOpen] = useState(false)
        const [activeIndex, setActiveIndex] = useState(-1)
        const [searchText, setSearchText] = useState('')
        const selectedOption = options.find(
            (option) => option.value === value,
        )

        const normalizedSearch = searchText.trim().toLowerCase()

        const filteredOptions = options.filter((option) =>
            option.label.toLowerCase().includes(normalizedSearch),
        )
        const handleOpen = () => {
            if (disabled) return

            setIsOpen(true)
            setSearchText('')

            const selectedIndex = options.findIndex(
                (option) => option.value === value,
            )

            setActiveIndex(
                selectedIndex >= 0
                    ? selectedIndex
                    : options.length
                        ? 0
                        : -1,
            )
        }

        const handleClose = () => {
            setIsOpen(false)
            setActiveIndex(-1)
            setSearchText('')
        }
        const handleInputChange = (text: string) => {
            if (disabled) return

            setSearchText(text)
            setIsOpen(true)

            const matches = options.filter((option) =>
                option.label.toLowerCase().includes(
                    text.trim().toLowerCase(),
                ),
            )

            setActiveIndex(matches.length ? 0 : -1)
        }

        const handleSelect = (option: ComboboxOption) => {
            if (disabled) return

            onChange(option.value)
            handleClose()
        }

        const handleClear = () => {
            if (disabled) return

            onChange('')
            setSearchText('')
            setIsOpen(true)
            setActiveIndex(options.length ? 0 : -1)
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
                    setSearchText('')
                }
            }

            document.addEventListener('mousedown', handleClickOutside)

            return () => {
                document.removeEventListener('mousedown', handleClickOutside)
            }
        }, [isOpen])
        const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
            if (disabled) return

            switch (event.key) {
                case 'ArrowDown':
                    event.preventDefault()

                    if (!isOpen) {
                        handleOpen()
                    } else {
                        setActiveIndex((prev) =>
                            Math.min(prev + 1, filteredOptions.length - 1),
                        )
                    }
                    break

                case 'ArrowUp':
                    event.preventDefault()

                    if (!isOpen) {
                        handleOpen()
                    } else {
                        setActiveIndex((prev) =>
                            filteredOptions.length ? Math.max(prev - 1, 0) : -1,
                        )
                    }
                    break

                case 'Enter':
                    if (isOpen) {
                        event.preventDefault()

                        if (filteredOptions[activeIndex]) {
                            handleSelect(filteredOptions[activeIndex])
                        }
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
        const errorId = `${comboboxId}-error`
        const hintId = `${comboboxId}-hint`

        const describedBy = error
            ? errorId
            : hint
                ? hintId
                : undefined

        const rootClassName = [
            styles.root,
            className,
        ].filter(Boolean).join(' ')

        const inputClassName = [
            styles.input,
            error ? styles.inputError : '',
        ].filter(Boolean).join(' ')

        const inputValue = isOpen
            ? searchText
            : selectedOption?.label ?? ''
        return (
            <div className={rootClassName} ref={rootRef}>
                {label && (
                    <label className={styles.label} htmlFor={comboboxId}>
                        {label}
                    </label>
                )}

                <div className={styles.field}>
                    <input
                        ref={ref}
                        id={comboboxId}
                        type="text"
                        role="combobox"
                        className={inputClassName}
                        placeholder={placeholder}
                        value={inputValue}
                        disabled={disabled}
                        autoComplete="off"
                        aria-autocomplete="list"
                        aria-expanded={isOpen && !disabled}
                        aria-controls={listboxId}
                        aria-haspopup="listbox"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={describedBy}
                        aria-activedescendant={
                            isOpen && !disabled && filteredOptions[activeIndex]
                                ? `${listboxId}-${activeIndex}`
                                : undefined
                        }
                        onClick={() => {
                            if (!isOpen) handleOpen()
                        }}
                        onChange={(event) =>
                            handleInputChange(event.target.value)
                        }
                        onKeyDown={handleKeyDown}
                    />

                    {(inputValue || selectedOption) && !disabled && (
                        <button
                            type="button"
                            className={styles.clearButton}
                            aria-label="Очистить значение"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={handleClear}
                        >
                            <img src={crossIcon} alt="" />
                        </button>
                    )}
                   {!inputValue && !selectedOption && (
  <button
  type="button"
  className={[
    styles.arrow,
    isOpen ? styles.arrowOpen : '',
  ].filter(Boolean).join(' ')}
  disabled={disabled}
  aria-label={isOpen ? 'Закрыть список' : 'Открыть список'}
  onMouseDown={(event) => event.preventDefault()}
  onClick={() => {
    if (isOpen) {
      handleClose()
    } else {
      handleOpen()
    }
  }}
>
  <img src={arrowIcon} alt="" />
</button>
)}
                    <ul
                        id={listboxId}
                        role="listbox"
                        className={styles.listbox}
                        aria-label={label || placeholder}
                        hidden={!isOpen || disabled}
                    >
                        {filteredOptions.map((option, index) => (
                            <li
                                key={option.value}
                                id={`${listboxId}-${index}`}
                                role="option"
                                aria-selected={option.value === value}
                                className={[
                                    styles.option,
                                    index === activeIndex ? styles.optionActive : '',
                                ].filter(Boolean).join(' ')}
                                onMouseEnter={() => setActiveIndex(index)}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => handleSelect(option)}
                            >
                                {option.label}
                            </li>
                        ))}

                        {filteredOptions.length === 0 && (
                            <li className={styles.empty} role="presentation">
                                Ничего не найдено
                            </li>
                        )}
                    </ul>
                </div>

                {error ? (
                    <p className={styles.error} id={errorId}>
                        {error}
                    </p>
                ) : hint && (
                    <p className={styles.hint} id={hintId}>
                        {hint}
                    </p>
                )}
            </div>
        )
    },
)