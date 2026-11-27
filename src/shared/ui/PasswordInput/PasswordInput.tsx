import { forwardRef, useId, useRef, useState } from 'react'
import { Input } from '@/shared/ui/Input'
import type { InputProps } from '@/shared/ui/Input'
import { IconButton } from '@/shared/ui/IconButton'
import eyeIcon from '@/shared/assets/icons/eye.svg'
import styles from './PasswordInput.module.css'

export type PasswordInputProps = Omit<InputProps, 'type' | 'rightElement'>

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ id, disabled, ...rest }, ref) {
    const [isVisible, setIsVisible] = useState(false)
    const inputRef = useRef<HTMLInputElement | null>(null)
    const generatedId = useId()
    const inputId = id ?? generatedId

    function toggleVisibility() {
      setIsVisible((visible) => !visible)
      inputRef.current?.focus()
    }

    return (
      <Input
        {...rest}
        id={inputId}
        disabled={disabled}
        type={isVisible ? 'text' : 'password'}
        ref={(input) => {
          inputRef.current = input
          if (typeof ref === 'function') {
            ref(input)
          } else if (ref) {
            ref.current = input
          }
        }}
        rightElement={
          <IconButton
            className={styles.toggle}
            type="button"
            disabled={disabled}
            aria-label={isVisible ? 'Скрыть пароль' : 'Показать пароль'}
            aria-controls={inputId}
            onMouseDown={(event) => event.preventDefault()}
            onClick={toggleVisibility}
          >
            <img src={eyeIcon} alt="" />
          </IconButton>
        }
      />
    )
  },
)
