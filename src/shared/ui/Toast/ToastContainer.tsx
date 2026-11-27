import { Toast } from './Toast'
import type { ToastProps } from './Toast'
import styles from './ToastContainer.module.css'

export interface ToastItem extends Omit<ToastProps, 'onClose'> {
  id: string
}

export interface ToastContainerProps {
  toasts: ToastItem[]
  onClose: (id: string) => void
}

export function ToastContainer({ toasts, onClose }: ToastContainerProps) {
  return (
    <div className={styles.container} data-testid="toast-container">
      {toasts.map(({ id, ...toast }) => (
        <Toast key={id} {...toast} onClose={() => onClose(id)} />
      ))}
    </div>
  )
}
