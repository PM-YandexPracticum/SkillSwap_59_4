import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Chip } from './index'

describe('Chip', () => {
  it('отображает текст выбранного значения', () => {
    render(<Chip>Английский</Chip>)

    expect(screen.getByText('Английский')).toBeInTheDocument()
  })

  it('не отображает кнопку удаления без onRemove', () => {
    render(<Chip>Английский</Chip>)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('отображает кнопку с понятным доступным названием при наличии onRemove', () => {
    render(<Chip onRemove={vi.fn()}>Английский</Chip>)

    expect(screen.getByRole('button', { name: 'Удалить Английский' })).toBeInTheDocument()
  })

  it('вызывает onRemove один раз при нажатии', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<Chip onRemove={onRemove}>Английский</Chip>)

    await user.click(screen.getByRole('button', { name: 'Удалить Английский' }))

    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  it('позволяет перейти к кнопке через Tab и удалить через Enter или пробел', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<Chip onRemove={onRemove}>Английский</Chip>)

    await user.tab()
    expect(screen.getByRole('button', { name: 'Удалить Английский' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onRemove).toHaveBeenCalledTimes(1)
    await user.keyboard(' ')
    expect(onRemove).toHaveBeenCalledTimes(2)
  })

  it('не отправляет форму при удалении выбранного значения', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    const onSubmit = vi.fn()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <Chip onRemove={onRemove}>Английский</Chip>
      </form>,
    )

    await user.click(screen.getByRole('button', { name: 'Удалить Английский' }))

    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('поддерживает своё доступное название кнопки', () => {
    render(
      <Chip onRemove={vi.fn()} removeLabel="Убрать язык">
        Английский
      </Chip>,
    )

    expect(screen.getByRole('button', { name: 'Убрать язык' })).toBeInTheDocument()
  })

  it('принимает className и сохраняет полный длинный текст в title', () => {
    const text = 'Очень длинное название выбранного фильтра'
    const { container } = render(
      <Chip className="custom" onRemove={vi.fn()}>
        {text}
      </Chip>,
    )

    expect(container.firstChild).toHaveClass('custom')
    expect(screen.getByText(text)).toHaveAttribute('title', text)
    expect(screen.getByRole('button', { name: `Удалить ${text}` })).toBeInTheDocument()
  })
})
