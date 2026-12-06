import { Button } from '@/shared/ui/Button'
import { Modal } from '@/shared/ui/Modal'
import doneIcon from '@/shared/assets/icons/done.svg'
import styles from './CreatedModal.module.css'

type CreatedModalProps = {
  isOpen: boolean
  onFinish: () => void
}

export function CreatedModal({ isOpen, onFinish }: CreatedModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onFinish}
      closeOnOverlayClick={false}
      showCloseButton={false}
      className={styles.modal}
    >
      <div className={styles.content}>
        <img src={doneIcon} alt="" className={styles.icon} />

        <h2 className={styles.title}>Ваше предложение создано</h2>
        <p className={styles.text}>Теперь вы можете предложить обмен</p>

        <Button variant="primary" className={styles.button} onClick={onFinish}>
          Готово
        </Button>
      </div>
    </Modal>
  )
}
