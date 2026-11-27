import { createRef, useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PasswordInput } from './index'

describe('PasswordInput', () => {
  it('по умолчанию скрывает пароль и связывает label с полем', () => {
    render(<PasswordInput id="password" label="Пароль" placeholder="Введите пароль" />)

    const input = screen.getByLabelText('Пароль')
    expect(input).toHaveAttribute('type', 'password')
    expect(screen.getByPlaceholderText('Введите пароль')).toBe(input)
    expect(screen.getByRole('button', { name: 'Показать пароль' })).toHaveAttribute(
      'aria-controls',
      input.id,
    )
  })

  it('позволяет вводить пароль', async () => {
    const user = userEvent.setup()
    render(<PasswordInput label="Пароль" />)

    await user.type(screen.getByLabelText('Пароль'), 'SkillSwap123')

    expect(screen.getByLabelText('Пароль')).toHaveValue('SkillSwap123')
  })

  it('переключает видимость и aria-label без потери значения и фокуса', async () => {
    const user = userEvent.setup()
    render(<PasswordInput label="Пароль" defaultValue="SkillSwap123" />)
    const input = screen.getByLabelText('Пароль')
    await user.click(input)

    await user.pointer({ target: screen.getByRole('button'), keys: '[MouseLeft>]' })
    expect(input).toHaveFocus()
    await user.pointer({ keys: '[/MouseLeft]' })

    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveValue('SkillSwap123')
    expect(input).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Скрыть пароль' }))

    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveValue('SkillSwap123')
    expect(input).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Показать пароль' })).toBeInTheDocument()
  })

  it('поддерживает переключение через Tab, Enter и пробел', async () => {
    const user = userEvent.setup()
    render(<PasswordInput label="Пароль" />)
    const input = screen.getByLabelText('Пароль')

    await user.tab()
    expect(input).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button')).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveFocus()
    await user.tab()
    await user.keyboard(' ')

    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveFocus()
  })

  it('при disabled запрещает ввод и переключение видимости', async () => {
    const user = userEvent.setup()
    render(<PasswordInput label="Пароль" disabled defaultValue="SkillSwap123" />)
    const input = screen.getByLabelText('Пароль')
    const button = screen.getByRole('button', { name: 'Показать пароль' })

    expect(input).toBeDisabled()
    expect(button).toBeDisabled()
    await user.type(input, 'new')
    await user.click(button)

    expect(input).toHaveValue('SkillSwap123')
    expect(input).toHaveAttribute('type', 'password')
  })

  it('связывает ошибку с полем и сохраняет внешний aria-describedby', () => {
    render(
      <>
        <p id="extra">Дополнительное описание</p>
        <PasswordInput
          label="Пароль"
          error="Проверьте пароль"
          hint="Не менее 8 знаков"
          aria-describedby="extra"
        />
      </>,
    )

    const input = screen.getByLabelText('Пароль')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute(
      'aria-describedby',
      `${screen.getByText('Проверьте пароль').id} extra`,
    )
    expect(screen.queryByText('Не менее 8 знаков')).not.toBeInTheDocument()
  })

  it('показывает подсказку и связывает её с полем', () => {
    render(<PasswordInput label="Пароль" hint="Не менее 8 знаков" />)

    expect(screen.getByLabelText('Пароль')).toHaveAccessibleDescription('Не менее 8 знаков')
    expect(screen.getByLabelText('Пароль')).not.toHaveAttribute('aria-invalid')
  })

  it('передаёт объектный ref в поле и сохраняет его после переключения', async () => {
    const user = userEvent.setup()
    const ref = createRef<HTMLInputElement>()
    render(<PasswordInput label="Пароль" ref={ref} />)
    const input = screen.getByLabelText('Пароль')

    expect(ref.current).toBe(input)
    ref.current?.focus()
    expect(input).toHaveFocus()
    await user.click(screen.getByRole('button'))
    expect(ref.current).toBe(input)
  })

  it('поддерживает callback-ref для React Hook Form', () => {
    const ref = vi.fn()
    const { unmount } = render(<PasswordInput label="Пароль" ref={ref} />)

    expect(ref).toHaveBeenLastCalledWith(screen.getByLabelText('Пароль'))
    unmount()
    expect(ref).toHaveBeenLastCalledWith(null)
  })

  it('передаёт стандартные атрибуты и className', () => {
    const { container } = render(
      <PasswordInput
        label="Пароль"
        name="password"
        autoComplete="new-password"
        required
        maxLength={20}
        className="custom"
      />,
    )

    const input = screen.getByLabelText('Пароль')
    expect(input).toHaveAttribute('name', 'password')
    expect(input).toHaveAttribute('autocomplete', 'new-password')
    expect(input).toHaveAttribute('maxlength', '20')
    expect(input).toBeRequired()
    expect(container.firstChild).toHaveClass('custom')
  })

  it('работает с value и onChange родительской формы', async () => {
    const user = userEvent.setup()
    function Form() {
      const [password, setPassword] = useState('')
      return (
        <PasswordInput
          label="Пароль"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      )
    }
    render(<Form />)

    await user.type(screen.getByLabelText('Пароль'), 'SkillSwap123')
    await user.click(screen.getByRole('button'))

    expect(screen.getByLabelText('Пароль')).toHaveValue('SkillSwap123')
  })

  it('не отправляет форму при переключении видимости', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((event) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <PasswordInput label="Пароль" />
      </form>,
    )

    await user.click(screen.getByRole('button', { name: 'Показать пароль' }))

    expect(onSubmit).not.toHaveBeenCalled()
  })
})
