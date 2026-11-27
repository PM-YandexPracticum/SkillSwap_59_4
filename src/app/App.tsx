import { StoreProvider } from './providers/StoreProvider'
import { AppRouter } from './providers/RouterProvider'
import { ToastProvider } from '@/shared/ui/Toast'
import './styles/global.css'

export function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </StoreProvider>
  )
}
