import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { IconButton } from './IconButton'

describe('IconButton', () => {
  it('отображает иконку и доступное имя', () => {
    render(
      <IconButton aria-label="Уведомления">
        <span>★</span>
      </IconButton>,
    )

    expect(screen.getByRole('button', { name: 'Уведомления' })).toHaveAttribute(
      'aria-label',
      'Уведомления',
    )

    expect(screen.getByText('★')).toBeInTheDocument()
  })

  it('вызывает onClick при нажатии', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <IconButton aria-label="Избранное" onClick={onClick}>
        <span>♥</span>
      </IconButton>,
    )

    await user.click(screen.getByRole('button', { name: 'Избранное' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('поддерживает disabled, type и className', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <IconButton
        aria-label="Отправить"
        disabled
        type="submit"
        className="custom"
        onClick={onClick}
      >
        <span>➤</span>
      </IconButton>,
    )

    const button = screen.getByRole('button', { name: 'Отправить' })

    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toHaveClass('custom')

    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
