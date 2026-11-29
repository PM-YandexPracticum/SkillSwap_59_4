import { Button } from '../Button'
import styles from './ErrorState.module.css'

export interface ErrorStateProps {
  title: string
  description: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({ title, description, onRetry, className }: ErrorStateProps) {
  const errorStateClassName = [styles.errorState, className].filter(Boolean).join(' ')

  return (
    <div className={errorStateClassName}>
      <h2>{title}</h2>
      <p>{description}</p>
      {onRetry && <Button onClick={onRetry}>Повторить попытку</Button>}
    </div>
  )
}
