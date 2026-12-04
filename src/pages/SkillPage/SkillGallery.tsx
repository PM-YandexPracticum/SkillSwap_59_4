import { useState } from 'react'
import arrow from '@/shared/assets/icons/arrow.svg'
import { IconButton } from '@/shared/ui/IconButton'
import styles from './SkillPage.module.css'

interface SkillGalleryProps {
  title: string
  images: string[]
}

export function SkillGallery({ title, images }: SkillGalleryProps) {
  const [active, setActive] = useState(0)
  const count = images.length

  function move(step: number) {
    setActive((current) => (current + step + count) % count)
  }

  return (
    <section className={styles.gallery} aria-label="Изображения навыка">
      <div className={styles.preview}>
        <img
          className={styles.photo}
          src={images[active]}
          alt={`${title}, фото ${active + 1} из ${count}`}
        />
        {count > 1 && (
          <div className={styles.controls}>
            <IconButton
              aria-label="Предыдущее фото"
              className={styles.arrow}
              onClick={() => move(-1)}
            >
              <img src={arrow} alt="" className={styles.previous} />
            </IconButton>
            <IconButton
              aria-label="Следующее фото"
              className={styles.arrow}
              onClick={() => move(1)}
            >
              <img src={arrow} alt="" className={styles.next} />
            </IconButton>
          </div>
        )}
      </div>
      {count > 1 && (
        <div className={styles.thumbnails}>
          {[1, 2, 3]
            .filter((step) => step < count)
            .map((step) => {
              const index = (active + step) % count
              const hasCounter = step === 3 && count > 4

              return (
                <button
                  key={step}
                  type="button"
                  aria-label={
                    hasCounter
                      ? `Показать фото ${index + 1} (в группе ${count - 3} фото)`
                      : `Показать фото ${index + 1}`
                  }
                  className={styles.thumbnail}
                  onClick={() => setActive(index)}
                >
                  <img src={images[index]} alt="" />
                  {hasCounter && (
                    <span className={styles.photoCounter} aria-hidden="true">
                      +{count - 3}
                    </span>
                  )}
                </button>
              )
            })}
        </div>
      )}
    </section>
  )
}
