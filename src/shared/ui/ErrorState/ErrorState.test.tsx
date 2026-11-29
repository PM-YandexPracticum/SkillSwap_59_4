import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErrorState } from './ErrorState'

describe('ErrorState', () => {
  it('отображает заголовок и описание', () => {
    render(<ErrorState title="Ошибка" description="Данные недоступны" />)

    expect(screen.getByText('Ошибка')).toBeInTheDocument()
    expect(screen.getByText('Данные недоступны')).toBeInTheDocument()
  })

  it('отображает кнопку при наличии onRetry', () => {
    render(<ErrorState title="Ошибка" description="Данные недоступны" onRetry={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Повторить попытку' })).toBeInTheDocument()
  })

  it('вызывает onRetry при нажатии', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(<ErrorState title="Ошибка" description="Данные недоступны" onRetry={onRetry} />)

    await user.click(screen.getByRole('button'))

    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('не отображает кнопку без onRetry', () => {
    render(<ErrorState title="Ошибка" description="Данные недоступны" />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('поддерживает дополнительный className', () => {
    const { container } = render(
      <ErrorState title="Ошибка" description="Данные недоступны" className="custom" />,
    )

    expect(container.firstElementChild).toHaveClass('custom')
  })
})
