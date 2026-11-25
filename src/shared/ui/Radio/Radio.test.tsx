import { render, screen, fireEvent } from '@testing-library/react'
import { Radio } from './Radio'
import { describe, it, expect, vi } from 'vitest'

describe('Radio', () => {
  it('отображает подпись', () => {
    render(<Radio label="Вариант 1" name="test" value="1" />)
    expect(screen.getByText('Вариант 1')).toBeInTheDocument()
  })

  it('переключает состояние при клике', () => {
    render(<Radio label="Вариант 1" name="test" value="1" />)
    const radio = screen.getByRole('radio') as HTMLInputElement

    expect(radio.checked).toBe(false)
    fireEvent.click(radio)
    expect(radio.checked).toBe(true)
  })

  it('вызывает onChange', () => {
    const handleChange = vi.fn()
    render(<Radio label="Вариант 1" name="test" value="1" onChange={handleChange} />)
    const radio = screen.getByRole('radio')

    fireEvent.click(radio)
    expect(handleChange).toHaveBeenCalledTimes(1)
  })

  it('снимает выбор с другого Radio с тем же name', () => {
    render(
      <>
        <Radio label="Вариант 1" name="group" value="1" />
        <Radio label="Вариант 2" name="group" value="2" />
      </>,
    )
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]

    fireEvent.click(radios[0])
    expect(radios[0].checked).toBe(true)
    expect(radios[1].checked).toBe(false)

    fireEvent.click(radios[1])
    expect(radios[0].checked).toBe(false)
    expect(radios[1].checked).toBe(true)
  })
  it('не переключается, если передан disabled', () => {
    render(<Radio label="Согласен" disabled />)
    const radio = screen.getByRole('radio') as HTMLInputElement

    expect(radio.disabled).toBe(true)
  })
  it('связывает подпись с input', () => {
    render(<Radio label="Вариант 1" name="test" value="1" />)
    expect(screen.getByLabelText('Вариант 1')).toBeInTheDocument()
  })
})
