import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Tag } from './index'

describe('Tag', () => {
  it('отображает текст навыка', () => {
    render(<Tag>Игра на барабанах</Tag>)

    expect(screen.getByText('Игра на барабанах')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('отображает переданный индикатор +N без самостоятельного расчёта', () => {
    render(<Tag variant="counter">+2</Tag>)

    expect(screen.getByText('+2')).toBeInTheDocument()
  })

  it('принимает className и сохраняет полный длинный текст в title', () => {
    const text = 'Очень длинное название навыка, которое не помещается в карточку'
    render(
      <Tag className="custom" variant="blue">
        {text}
      </Tag>,
    )

    expect(screen.getByText(text)).toHaveClass('custom')
    expect(screen.getByText(text)).toHaveAttribute('title', text)
  })
})
