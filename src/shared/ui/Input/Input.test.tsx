import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Input } from './Input'

describe('Input', () => {
  it('отображает label и связывает его с полем', () => {
    render(<Input label="Email" />)

    expect(screen.getByText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('позволяет вводить значение', async () => {
    const user = userEvent.setup()
    render(<Input label="Имя" placeholder="Введите ваше имя" />)

    const input = screen.getByLabelText('Имя')
    await user.type(input, 'Иван')

    expect(input).toHaveValue('Иван')
  })

  it('поддерживает состояние disabled', () => {
    render(<Input label="Имя" disabled />)

    expect(screen.getByLabelText('Имя')).toBeDisabled()
  })

  it('отображает ошибку и выставляет aria-атрибуты', () => {
    render(<Input label="Email" error="Email введён неверно" />)

    const input = screen.getByLabelText('Email')
    const error = screen.getByText('Email введён неверно')

    expect(error).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', error.id)
  })

  it('отображает подсказку и связывает её с полем', () => {
    render(<Input label="Пароль" hint="Не менее 8 знаков" />)

    const input = screen.getByLabelText('Пароль')
    const hint = screen.getByText('Не менее 8 знаков')

    expect(input).toHaveAttribute('aria-describedby', hint.id)
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('отображает placeholder', () => {
    render(<Input label="Имя" placeholder="Введите ваше имя" />)

    expect(screen.getByPlaceholderText('Введите ваше имя')).toBeInTheDocument()
  })

  it('поддерживает required', () => {
    render(<Input label="Имя" required />)

    expect(screen.getByLabelText('Имя')).toBeRequired()
  })

  it('добавляет className к корневому элементу', () => {
    const { container } = render(<Input label="Имя" className="custom" />)

    expect(container.firstChild).toHaveClass('custom')
  })

  it.each(['text', 'email', 'password'] as const)('поддерживает тип %s', (type) => {
    render(<Input label="Поле" type={type} />)

    expect(screen.getByLabelText('Поле')).toHaveAttribute('type', type)
  })

  it('передаёт ref в input', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Input label="Имя" ref={ref} />)

    expect(ref.current).toBe(screen.getByLabelText('Имя'))
  })

  it('пробрасывает стандартные HTML-атрибуты', () => {
    render(<Input label="Имя" name="username" maxLength={20} autoComplete="name" />)

    const input = screen.getByLabelText('Имя')
    expect(input).toHaveAttribute('name', 'username')
    expect(input).toHaveAttribute('maxlength', '20')
    expect(input).toHaveAttribute('autocomplete', 'name')
  })

  it('отображает правый элемент рядом с полем, сохраняя связь с ошибкой и ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(
      <Input
        label="Пароль"
        error="Проверьте пароль"
        ref={ref}
        rightElement={<button type="button">Действие</button>}
      />,
    )

    expect(screen.getByRole('button', { name: 'Действие' })).toBeInTheDocument()
    expect(ref.current).toBe(screen.getByLabelText('Пароль'))
    expect(ref.current).toHaveAccessibleDescription('Проверьте пароль')
  })
})
