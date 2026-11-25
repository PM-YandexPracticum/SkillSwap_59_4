import { forwardRef, useId } from 'react'
import type { TextareaHTMLAttributes } from 'react'
import styles from './Textarea.module.css'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, id, className, rows = 4, 'aria-describedby': ariaDescribedBy, ...rest },
  ref,
) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const messageId = error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined
  const describedBy = [messageId, ariaDescribedBy].filter(Boolean).join(' ') || undefined

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      {label && (
        <label className={styles.label} htmlFor={textareaId}>
          {label}
        </label>
      )}
      <textarea
        {...rest}
        ref={ref}
        id={textareaId}
        rows={rows}
        className={[styles.textarea, error && styles.textareaError].filter(Boolean).join(' ')}
        aria-invalid={error ? true : rest['aria-invalid']}
        aria-describedby={describedBy}
      />
      {(error || hint) && (
        <p className={error ? styles.error : styles.hint} id={messageId}>
          {error || hint}
        </p>
      )}
    </div>
  )
})
