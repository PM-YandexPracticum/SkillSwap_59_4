import { Button } from '@/shared/ui/Button'
import { Modal } from '@/shared/ui/Modal'
import editIcon from '@/shared/assets/icons/edit.svg'
import styles from './OfferModal.module.css'

type OfferModalProps = {
  isOpen: boolean
  onClose: () => void
  categoryName: string
  subcategoryName?: string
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
  const hasGallery = images.length > 0
  const hasMore = images.length > 4
  const thumbnails = images.slice(1, 4)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnOverlayClick
      showCloseButton={false}
      variant="wide"
      title="Ваше предложение"
      subtitle="Пожалуйста, проверьте и подтвердите правильность данных"
      className={styles.modal}
    >
      <div className={styles.grid}>
        {/* ЛЕВАЯ КОЛОНКА */}
        <div className={styles.left}>
          <div className={styles.info}>
            <h3 className={styles.offerTitle}>{title}</h3>
            <p className={styles.breadcrumb}>
              {categoryName}
              {subcategoryName ? ` · ${subcategoryName}` : ''}
            </p>
            <p className={styles.description}>{description}</p>
          </div>

          <div className={styles.actions}>
            <Button variant="outline" onClick={onClose}>
              Редактировать
              <img
                src={editIcon}
                alt=""
                aria-hidden="true"
                width={16}
                height={16}
                className={styles.icon}
              />
            </Button>
            <Button onClick={onDone}>Готово</Button>
          </div>
        </div>

        {hasGallery && (
          <div className={styles.gallery}>
            <img
              src={images[0]}
              alt={`Фото навыка: ${title}`}
              className={styles.mainImage}
              loading="eager"
            />

            {thumbnails.length > 0 && (
              <div className={styles.previewGrid}>
                {thumbnails.map((src, index) => {
                  const isLast = index === thumbnails.length - 1

                  return (
                    <div key={src} className={isLast && hasMore ? styles.moreItem : undefined}>
                      <img src={src} alt={`Превью ${index + 2}`} className={styles.previewImage} />
                      {isLast && hasMore && (
                        <span className={styles.moreOverlay}>+{images.length - 4}</span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
