export { Modal } from './Modal'
export type { ModalProps } from './Modal'

//для тестирования App

/*
import { StoreProvider } from './providers/StoreProvider'
import { AppRouter } from './providers/RouterProvider'
import { ToastProvider } from '@/shared/ui/Toast'

import { useState } from 'react'
import { Modal } from '../shared/ui/Modal'
import { Button } from '../shared/ui/Button'
import './styles/global.css'

export function App() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <StoreProvider>
      <ToastProvider>
        <AppRouter />
        <main>
      <Button onClick={() => setIsOpen(true)}>
        Открыть окно
      </Button>

      <Modal
        isOpen={isOpen}
        title="Ваше предложение создано"
        onClose={() => setIsOpen(false)}
        closeOnOverlayClick={false}
        footer={
          <Button onClick={() => setIsOpen(false)}>
            Готово
          </Button>
        }
      >
        <p>Теперь вы можете предложить обмен</p>
      </Modal>
    </main>
      </ToastProvider>
    </StoreProvider>
  )
}

export default App
*/
