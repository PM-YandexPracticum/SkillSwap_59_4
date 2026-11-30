import type { ReactNode } from 'react'
import styles from './EmptyState.module.css'

export interface EmptyStateProps {
  title: string
  description: string
  image?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({ title, description, image, action, className }: EmptyStateProps) {
  const emptyStateClassName = [styles.emptyState, className].filter(Boolean).join(' ')

  return (
    <div className={emptyStateClassName}>
      {image}
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  )
}
