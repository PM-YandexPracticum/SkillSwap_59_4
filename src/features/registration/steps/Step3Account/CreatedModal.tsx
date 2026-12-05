import { Button } from '@/shared/ui/Button'
import { Modal } from '@/shared/ui/Modal'

type CreatedModalProps = {
  isOpen: boolean
  onFinish: () => void
}

export function CreatedModal({ isOpen, onFinish }: CreatedModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {}}
      closeOnOverlayClick={false}
      title="Ваше предложение создано"
    >
      <p>
        Ваш навык опубликован в каталоге. Теперь другие пользователи смогут найти его и предложить
        обмен.
      </p>
      <Button onClick={onFinish}>Закончить</Button>
    </Modal>
  )
}
