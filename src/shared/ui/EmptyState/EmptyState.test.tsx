import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from './EmptyState'
import { Button } from '../Button'

describe('EmptyState', () => {
  it('отображает заголовок и описание', () => {
    render(<EmptyState title="Заголовок" description="Описание" />)

    expect(screen.getByText('Заголовок')).toBeInTheDocument()
    expect(screen.getByText('Описание')).toBeInTheDocument()
  })

  it('отображает переданное действие', () => {
    render(
      <EmptyState
        title="Заголовок"
        description="Описание"
        action={<Button>Вернуться в каталог</Button>}
      />,
    )

    expect(screen.getByRole('button', { name: 'Вернуться в каталог' })).toBeInTheDocument()
  })

  it('отображает переданное изображение', () => {
    render(
      <EmptyState
        title="Заголовок"
        description="Описание"
        image={<img src="test.svg" alt="Иллюстрация" />}
      />,
    )

    expect(screen.getByRole('img', { name: 'Иллюстрация' })).toBeInTheDocument()
  })

  it('поддерживает дополнительный className', () => {
    const { container } = render(
      <EmptyState title="Заголовок" description="Описание" className="custom" />,
    )

    expect(container.firstElementChild).toHaveClass('custom')
  })
})
