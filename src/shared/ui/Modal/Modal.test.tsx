import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from './Modal'
import styles from './Modal.module.css'

describe('Modal', () => {
  it('отображает открытое модальное окно', () => {
    render(
      <Modal isOpen={true} title="Тестовое окно" onClose={vi.fn()}>
        <p>Содержимое окна</p>
      </Modal>,
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Тестовое окно')).toBeInTheDocument()
    expect(screen.getByText('Содержимое окна')).toBeInTheDocument()
  })

  it('Модальное окно отсутствует при isOpen={false}', () => {
    render(
      <Modal isOpen={false} title="Тестовое окно" onClose={vi.fn()}>
        <p>Содержимое окна</p>
      </Modal>,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('вызывает onClose при нажатии на крестик', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()

    render(
      <Modal isOpen={true} title="Тестовое окно" onClose={onClose}>
        <p>Содержимое окна</p>
      </Modal>,
    )

    await user.click(screen.getByRole('button', { name: 'Закрыть' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('вызывает onClose при нажатии Escape', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()

    render(
      <Modal isOpen={true} title="Тестовое окно" onClose={onClose}>
        <p>Содержимое окна</p>
      </Modal>,
    )

    await user.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('вызывает onClose при нажатии на фон', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()

    render(
      <Modal isOpen={true} title="Тестовое окно" onClose={onClose}>
        <p>Содержимое окна</p>
      </Modal>,
    )

    const overlay = screen.getByRole('dialog').parentElement!

    await user.click(overlay)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('не вызывает onClose при нажатии внутри окна', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()

    render(
      <Modal isOpen={true} title="Тестовое окно" onClose={onClose}>
        <p>Содержимое окна</p>
      </Modal>,
    )

    await user.click(screen.getByText('Содержимое окна'))

    expect(onClose).not.toHaveBeenCalled()
  })

  it('отображает подзаголовок, если передан subtitle', () => {
    render(
      <Modal
        isOpen={true}
        title="Ваше предложение"
        subtitle="Проверьте правильность данных"
        onClose={vi.fn()}
      >
        <p>Содержимое окна</p>
      </Modal>,
    )

    expect(screen.getByText('Проверьте правильность данных')).toBeInTheDocument()
  })

  it('применяет широкий вариант оформления', () => {
    render(
      <Modal isOpen={true} variant="wide" title="Ваше предложение" onClose={vi.fn()}>
        <p>Содержимое окна</p>
      </Modal>,
    )

    expect(screen.getByRole('dialog')).toHaveClass(styles.wide)
  })
})
