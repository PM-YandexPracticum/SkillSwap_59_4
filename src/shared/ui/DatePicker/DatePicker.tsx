import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { DayPicker } from 'react-day-picker'
import type { Matcher } from 'react-day-picker'
import { ru } from 'react-day-picker/locale'
import { Button } from '../Button'
import calendarIcon from '../../assets/icons/calendar.svg'
import styles from './DatePicker.module.css'

const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]
const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

const DEFAULT_MIN_YEAR = 1900

const pad = (n: number, len = 2) => String(n).padStart(len, '0')
const toISO = (d: Date): string =>
  `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const parseISO = (value?: string): Date | null => {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(year, month, day)

  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return null
  }
  return date
}

const formatDisplay = (value?: string): string => {
  const date = parseISO(value)
  return date
    ? `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${pad(date.getFullYear(), 4)}`
    : ''
}

const clampDate = (date: Date, min: Date | null, max: Date | null): Date => {
  if (min && date < min) return min
  if (max && date > max) return max
  return date
}

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(' ')

const dayLabelFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const labels = {
  labelDayButton: (date: Date, modifiers: Record<string, boolean>) => {
    let label = dayLabelFormat.format(date)
    if (modifiers.today) label += ', сегодня'
    if (modifiers.selected) label += ', выбрано'
    return label
  },
  labelMonthDropdown: () => 'Месяц',
  labelYearDropdown: () => 'Год',
}

const formatters = {
  formatMonthDropdown: (month: Date) => MONTHS[month.getMonth()],
  formatWeekdayName: (date: Date) => WEEKDAYS_SHORT[date.getDay()],
}

const Chevron = ({ className }: { className?: string }) => (
  <svg className={className} width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
    <path
      d="M4 7.5l6 6 6-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export interface DatePickerProps {
  value?: string
  onChange?: (value: string) => void
  label?: string
  placeholder?: string
  error?: string
  hint?: string
  disabled?: boolean
  minDate?: string
  maxDate?: string
  className?: string
}

export const DatePicker = ({
  value = '',
  onChange,
  label,
  placeholder = 'дд.мм.гггг',
  error,
  hint,
  disabled = false,
  minDate,
  maxDate,
  className,
}: DatePickerProps) => {
  const uid = useId()
  const inputId = `${uid}-input`
  const hintId = `${uid}-hint`
  const errorId = `${uid}-error`
  const dialogId = `${uid}-dialog`

  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState<Date | undefined>(undefined)
  const [initialMonth, setInitialMonth] = useState<Date>(() => new Date())

  const min = parseISO(minDate)
  const max = parseISO(maxDate)

  const disabledDays: Matcher[] = []
  if (min) disabledDays.push({ before: min })
  if (max) disabledDays.push({ after: max })

  const startMonth = min
    ? new Date(min.getFullYear(), min.getMonth(), 1)
    : new Date(DEFAULT_MIN_YEAR, 0, 1)
  const endMonth = max
    ? new Date(max.getFullYear(), max.getMonth(), 1)
    : new Date(new Date().getFullYear(), 11, 1)

  const open = () => {
    if (disabled || isOpen) return
    const current = parseISO(value)
    setDraft(current ?? undefined)
    setInitialMonth(clampDate(current ?? new Date(), min, max))
    setIsOpen(true)
  }

  const close = (returnFocus = true) => {
    setIsOpen(false)
    if (returnFocus) inputRef.current?.focus()
  }

  const confirm = () => {
    if (draft) onChange?.(toISO(draft))
    close()
  }

  useEffect(() => {
    if (!isOpen) return undefined
    const onMouseDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [isOpen])

  const onRootKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && isOpen) {
      e.stopPropagation()
      close()
    }
  }

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault()
      open()
    }
  }

  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined

  return (
    <div ref={rootRef} className={cx(styles.root, className)} onKeyDown={onRootKeyDown}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}

      <div
        className={cx(styles.field, !!error && styles.fieldError, disabled && styles.fieldDisabled)}
      >
        <input
          ref={inputRef}
          id={inputId}
          className={styles.input}
          type="text"
          readOnly
          value={formatDisplay(value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? dialogId : undefined}
          onClick={open}
          onKeyDown={onInputKeyDown}
        />
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Открыть календарь"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          disabled={disabled}
          onClick={() => (isOpen ? close() : open())}
        >
          <img src={calendarIcon} alt="" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}

      {isOpen && (
        <div id={dialogId} className={styles.popup} role="dialog" aria-label="Выбор даты">
          <DayPicker
            mode="single"
            required
            autoFocus
            selected={draft}
            onSelect={(date: Date) => setDraft(date)}
            defaultMonth={initialMonth}
            captionLayout="dropdown"
            startMonth={startMonth}
            endMonth={endMonth}
            disabled={disabledDays}
            locale={ru}
            weekStartsOn={1}
            showOutsideDays
            fixedWeeks
            hideNavigation
            labels={labels}
            formatters={formatters}
            components={{ Chevron }}
            classNames={{
              root: styles.calendar,
              months: styles.months,
              month: styles.month,
              month_caption: styles.caption,
              dropdowns: styles.dropdowns,
              dropdown_root: styles.dropdownRoot,
              dropdown: styles.dropdown,
              caption_label: styles.captionLabel,
              chevron: styles.chevron,
              month_grid: styles.grid,
              weekdays: styles.weekdays,
              weekday: styles.weekday,
              week: styles.week,
              day: styles.dayCell,
              day_button: styles.day,
              selected: styles.selected,
              outside: styles.outside,
              disabled: styles.disabledDay,
              today: styles.today,
              hidden: styles.hidden,
            }}
          />

          <div className={styles.actions}>
            <Button
              type="button"
              variant="outline"
              className={styles.cancelButton}
              onClick={() => close()}
            >
              Отменить
            </Button>
            <Button type="button" variant="primary" disabled={!draft} onClick={confirm}>
              Выбрать
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
