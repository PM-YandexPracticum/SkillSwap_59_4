import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Textarea } from './index'

describe('Textarea', () => {
  it('отображает label, связывает его с полем и поддерживает placeholder', () => {
    render(<Textarea label="О себе" placeholder="Расскажите о себе" />)
    const textarea = screen.getByLabelText('О себе')
    expect(screen.getByText('О себе')).toHaveAttribute('for', textarea.id)
    expect(screen.getByPlaceholderText('Расскажите о себе')).toBe(textarea)
  })

  it('позволяет вводить многострочный текст и сохраняет переносы строк', async () => {
    const user = userEvent.setup()
    render(<Textarea label="Описание навыка" />)
    const textarea = screen.getByLabelText('Описание навыка')
    await user.type(textarea, 'Первая строка{Enter}Вторая строка')
    expect(textarea).toHaveValue('Первая строка\nВторая строка')
  })

  it('запрещает ввод в состоянии disabled', async () => {
    const user = userEvent.setup()
    render(<Textarea label="О себе" disabled />)
    const textarea = screen.getByLabelText('О себе')
    await user.type(textarea, 'Новый текст')
    expect(textarea).toBeDisabled()
    expect(textarea).toHaveValue('')
  })

  it('отображает ошибку вместо подсказки и связывает её с полем', () => {
    const { rerender } = render(<Textarea label="О себе" error="Заполните поле" hint="Подсказка" />)
    const textarea = screen.getByLabelText('О себе')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toHaveAttribute('aria-describedby', screen.getByText('Заполните поле').id)
    expect(screen.queryByText('Подсказка')).not.toBeInTheDocument()
    rerender(<Textarea label="О себе" />)
    expect(screen.queryByText('Заполните поле')).not.toBeInTheDocument()
    expect(textarea).not.toHaveAttribute('aria-invalid')
    expect(textarea).not.toHaveAttribute('aria-describedby')
  })

  it('ограничивает ввод через maxLength', async () => {
    const user = userEvent.setup()
    render(<Textarea label="О себе" maxLength={5} />)
    const textarea = screen.getByLabelText('О себе')
    await user.type(textarea, 'abcdef')
    expect(textarea).toHaveAttribute('maxlength', '5')
    expect(textarea).toHaveValue('abcde')
  })

  it('отображает подсказку и сохраняет внешний aria-describedby', () => {
    render(<Textarea label="О себе" hint="Подсказка" aria-describedby="external" />)
    const textarea = screen.getByLabelText('О себе')
    expect(textarea).toHaveAttribute(
      'aria-describedby',
      `${screen.getByText('Подсказка').id} external`,
    )
    expect(textarea).not.toHaveAttribute('aria-invalid')
  })

  it('передаёт ref, rows, required, className и стандартные HTML-атрибуты', () => {
    const ref = createRef<HTMLTextAreaElement>()
    const { container } = render(
      <Textarea
        label="О себе"
        id="about"
        name="about"
        rows={3}
        required
        className="custom"
        ref={ref}
      />,
    )
    const textarea = screen.getByLabelText('О себе')
    expect(ref.current).toBe(textarea)
    expect(textarea).toHaveAttribute('id', 'about')
    expect(textarea).toHaveAttribute('name', 'about')
    expect(textarea).toHaveAttribute('rows', '3')
    expect(textarea).toBeRequired()
    expect(container.firstChild).toHaveClass('custom')
  })
})
