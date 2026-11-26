import styles from './Tag.module.css'

export type TagVariant = 'pink' | 'blue' | 'green' | 'counter'

export interface TagProps {
  children: string
  variant?: TagVariant
  className?: string
}

export function Tag({ children, variant = 'pink', className }: TagProps) {
  return (
    <span
      className={[styles.tag, styles[variant], className].filter(Boolean).join(' ')}
      title={children}
    >
      {children}
    </span>
  )
}
