import { render, screen, fireEvent } from '@testing-library/react'
import { Checkbox } from './Checkbox'
import { describe, it, expect, vi } from 'vitest'

describe('Checkbox', () => {
  it('отображает подпись и связывает её с input', () => {
    render(<Checkbox label="Согласен" />)

    expect(screen.getByText('Согласен')).toBeInTheDocument()
    expect(screen.getByLabelText('Согласен')).toBeInTheDocument()
  })

  it('переключает состояние и вызывает onChange', () => {
    const handleChange = vi.fn()

    render(<Checkbox label="Согласен" onChange={handleChange} />)
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement

    expect(checkbox.checked).toBe(false)

    fireEvent.click(checkbox)

    expect(checkbox.checked).toBe(true)
    expect(handleChange).toHaveBeenCalledTimes(1)
  })

  it('поддерживает состояние disabled', () => {
    render(<Checkbox label="Согласен" disabled />)
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement

    expect(checkbox.disabled).toBe(true)
  })
})
