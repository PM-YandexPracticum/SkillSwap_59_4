import { Button } from '@/shared/ui/Button'
import { Modal } from '@/shared/ui/Modal'
import styles from './OfferModal.module.css'

type OfferModalProps = {
  isOpen: boolean
  onClose: () => void
  categoryName: string
  subcategoryName: string
  title: string
  description: string
  images: string[]
  onDone: () => void
}

export function OfferModal({
  isOpen,
  onClose,
  categoryName,
  subcategoryName,
  title,
  description,
  images,
  onDone,
}: OfferModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Ваше предложение" closeOnOverlayClick>
      {images.length > 0 && (
        <div className={styles.previewList}>
          {images.map((src, index) => (
            <img
              key={src}
              src={src}
              alt={`Превью изображения ${index + 1}`}
              className={styles.previewImage}
            />
          ))}
        </div>
      )}

      <div className={styles.info}>
        <p className={styles.value}>{title}</p>
        <p className={styles.value}>
          {categoryName}
          {subcategoryName ? ` · ${subcategoryName}` : ''}
        </p>
        <p className={styles.description}>{description}</p>
      </div>

      <div className={styles.actions}>
        <Button variant="outline" onClick={onClose}>
          Редактировать
        </Button>
        <Button onClick={onDone}>Готово</Button>
      </div>
    </Modal>
  )
}
