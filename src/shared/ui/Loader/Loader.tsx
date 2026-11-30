import styles from './Loader.module.css'

export interface LoaderProps {
  size?: 'small' | 'medium' | 'large'
  text?: string
  className?: string
}

export function Loader({ size = 'medium', text, className }: LoaderProps) {
  const loaderClassName = [styles.loader, styles[size], className].filter(Boolean).join(' ')
  return (
    <div role="status" className={loaderClassName} aria-label={text || 'Загрузка'}>
      <span className={styles.spinner} aria-hidden="true" />
      {text}
    </div>
  )
}
