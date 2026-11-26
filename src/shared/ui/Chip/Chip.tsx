import crossIcon from '@/shared/assets/icons/cross.svg'
import styles from './Chip.module.css'

export interface ChipProps {
  children: string
  onRemove?: () => void
  removeLabel?: string
  className?: string
}

export function Chip({ children, onRemove, removeLabel, className }: ChipProps) {
  return (
    <span className={[styles.chip, className].filter(Boolean).join(' ')}>
      <span className={styles.text} title={children}>
        {children}
      </span>
      {onRemove && (
        <button
          className={styles.removeButton}
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? `Удалить ${children}`}
        >
          <img src={crossIcon} alt="" aria-hidden="true" width={12} height={12} />
        </button>
      )}
    </span>
  )
}
