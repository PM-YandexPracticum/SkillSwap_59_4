import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import styles from './Button.module.css'

describe('Button', () => {
  it.each(['primary', 'outline', 'text'] as const)('отображает вариант %s', (variant) => {
    render(<Button variant={variant}>Подробнее</Button>)

    expect(screen.getByRole('button', { name: 'Подробнее' })).toHaveClass(styles[variant])
  })

  it('использует primary по умолчанию', () => {
    render(<Button>Войти</Button>)

    expect(screen.getByRole('button')).toHaveClass(styles.primary)
  })

  it('вызывает onClick при нажатии', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(<Button onClick={onClick}>Нажать</Button>)
    await user.click(screen.getByRole('button'))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('поддерживает disabled, type и className', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <Button disabled type="submit" className="custom" onClick={onClick}>
        Отправить
      </Button>,
    )

    const button = screen.getByRole('button')

    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toHaveClass('custom')

    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
