import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ToastContainer } from './ToastContainer'
import type { ToastItem } from './ToastContainer'

export type ShowToastOptions = Omit<ToastItem, 'id'>

interface ToastContextValue {
  showToast: (options: ShowToastOptions) => string
  closeToast: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const counterRef = useRef(0)

  const closeToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback((options: ShowToastOptions) => {
    counterRef.current += 1
    const id = `toast-${counterRef.current}`
    setToasts((current) => [...current, { ...options, id }].slice(-3))
    return id
  }, [])

  const value = useMemo(() => ({ showToast, closeToast }), [showToast, closeToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onClose={closeToast} />
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast должен использоваться внутри ToastProvider')
  }
  return context
}
