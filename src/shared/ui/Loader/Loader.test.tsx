import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Loader } from './Loader'

describe('Loader', () => {
  it('отображает индикатор загрузки', () => {
    render(<Loader />)

    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('отображение текста', () => {
    render(<Loader text="Загрузка каталога..." />)

    expect(screen.getByText('Загрузка каталога...')).toBeInTheDocument()
  })

  it('имеет доступное описание без текста', () => {
    render(<Loader />)

    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Загрузка')
  })

  it('Проверка дополнительных className', () => {
    render(<Loader className="custom" />)

    expect(screen.getByRole('status')).toHaveClass('custom')
  })
})
