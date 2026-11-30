import { useId, useRef, useState } from 'react'
import type { CSSProperties, DragEvent, KeyboardEvent, ReactNode } from 'react'
import { Button } from '../Button'
import { IconButton } from '../IconButton'
import addIcon from '../../assets/icons/add.svg'
import galleryAddIcon from '../../assets/icons/gallery-add.svg'
import galleryEditIcon from '../../assets/icons/gallery-edit.svg'
import userCircleIcon from '../../assets/icons/user-circle.svg'
import styles from './ImageInput.module.css'

export interface ImageInputRenderProps {
  images: string[]
  isDragging: boolean
  disabled: boolean
  error: string | null
  openFileDialog: () => void
  removeImage: (index: number) => void
  handleKeyDown: (event: KeyboardEvent<HTMLElement>) => void
}

export interface ImageInputProps {
  value?: string[]
  defaultValue?: string[]
  onChange?: (images: string[]) => void
  multiple?: boolean
  maxFiles?: number
  acceptedFormats?: string[]
  disabled?: boolean
  className?: string
  size?: number
  children?: (props: ImageInputRenderProps) => ReactNode
}

const DEFAULT_FORMATS = ['image/jpeg', 'image/png', 'image/webp']

const readFileAsDataURL = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Ошибка чтения файла'))
      }
    }
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'))
    reader.readAsDataURL(file)
  })

export function ImageInput({
  value,
  defaultValue = [],
  onChange,
  multiple = false,
  maxFiles = 5,
  acceptedFormats = DEFAULT_FORMATS,
  disabled = false,
  className,
  size = 72,
  children,
}: ImageInputProps) {
  const [internalImages, setInternalImages] = useState<string[]>(defaultValue)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const isControlled = value !== undefined
  const images = isControlled ? value : internalImages
  const limit = multiple ? maxFiles : 1

  const updateImages = (nextImages: string[]) => {
    if (!isControlled) {
      setInternalImages(nextImages)
    }
    onChange?.(nextImages)
  }

  const openFileDialog = () => {
    if (!disabled) {
      inputRef.current?.click()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFileDialog()
    }
  }

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return

    const incomingFiles = Array.from(fileList)
    const invalidFile = incomingFiles.find((file) => !acceptedFormats.includes(file.type))

    if (invalidFile) {
      const formats = acceptedFormats
        .map((format) => format.replace('image/', '').toUpperCase())
        .join(', ')
      setError(`Неверный формат файла "${invalidFile.name}". Разрешены только: ${formats}.`)
      if (inputRef.current) inputRef.current.value = ''
      return
    }

    const currentCount = multiple ? images.length : 0

    if (currentCount + incomingFiles.length > limit) {
      setError(`Можно выбрать не больше ${limit} изображений.`)
      if (inputRef.current) inputRef.current.value = ''
      return
    }

    try {
      const dataUrls = await Promise.all(incomingFiles.map(readFileAsDataURL))
      const nextImages = multiple ? [...images, ...dataUrls] : dataUrls.slice(0, 1)
      updateImages(nextImages)
      setError(null)
    } catch {
      setError('Не удалось прочитать изображение.')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const removeImage = (indexToRemove: number) => {
    if (disabled) return
    updateImages(images.filter((_, index) => index !== indexToRemove))
    setError(null)
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!disabled) setIsDragging(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget
    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) return
    setIsDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    void processFiles(event.dataTransfer.files)
  }

  const rootClassName = [styles.root, className].filter(Boolean).join(' ')
  const dropzoneClassName = [
    styles.dropzone,
    isDragging && styles.dropzoneDragging,
    disabled && styles.dropzoneDisabled,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={rootClassName}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        className={styles.fileInput}
        accept={acceptedFormats.join(',')}
        multiple={multiple}
        disabled={disabled}
        tabIndex={-1}
        aria-label="Загрузить изображение"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => void processFiles(event.target.files)}
      />

      {children ? (
        children({
          images,
          isDragging,
          disabled,
          error,
          openFileDialog,
          removeImage,
          handleKeyDown,
        })
      ) : multiple ? (
        <>
          <Button
            variant="outline"
            disabled={disabled}
            className={dropzoneClassName}
            onClick={openFileDialog}
          >
            <span>Перетащите или выберите изображения навыка</span>
            <span className={styles.dropzoneAction}>
            <img src={galleryAddIcon} alt="" className={styles.addIcon} />
            Выбрать изображения
            </span>
          </Button>

          {images.length > 0 && (
            <div className={styles.previewList}>
              {images.map((src, index) => (
                <div key={src} className={styles.previewItem}>
                  <img
                    src={src}
                    alt={`Превью изображения ${index + 1}`}
                    className={styles.previewImage}
                  />
                  <IconButton
                    aria-label={`Удалить изображение ${index + 1}`}
                    disabled={disabled}
                    className={styles.removeButton}
                    onClick={() => removeImage(index)}
                  >
                    ×
                  </IconButton>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div
          className={[styles.avatar, images[0] && styles.avatarFilled].filter(Boolean).join(' ')}
          style={{ width: size, height: size, '--avatar-size': `${size}px` } as CSSProperties}
        >
          <Button
            variant="outline"
            disabled={disabled}
            className={styles.avatarButton}
            onClick={openFileDialog}
            aria-label={images[0] ? 'Изменить изображение' : 'Выбрать изображение'}
          >
            <span className={styles.avatarFace}>
              <img
                src={images[0] ?? userCircleIcon}
                alt={images[0] ? 'Превью изображения 1' : ''}
                className={styles.avatarImage}
              />
            </span>
            <span className={styles.avatarBadge}>
              <img src={images[0] ? galleryEditIcon : addIcon} alt="" />
            </span>
          </Button>
          {images[0] && (
            <IconButton
              aria-label="Удалить изображение 1"
              disabled={disabled}
              className={styles.avatarRemove}
              onClick={() => removeImage(0)}
            >
              ×
            </IconButton>
          )}
        </div>
      )}

      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
