import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { DatePicker } from './DatePicker'
import { describe, it, expect, vi } from 'vitest'

const day = (n: number, month = 'апреля') =>
  screen.getByRole('button', { name: new RegExp(`^${n} ${month}`) })

const openCalendar = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Открыть календарь' }))

describe('DatePicker', () => {
  it('показывает label и placeholder', () => {
    render(<DatePicker label="Дата рождения" />)
    expect(screen.getByLabelText('Дата рождения')).toHaveAttribute('placeholder', 'дд.мм.гггг')
  })

  it('открывает календарь по клику на поле и на иконку', async () => {
    const user = userEvent.setup()
    render(<DatePicker label="Дата рождения" value="2000-04-27" />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Дата рождения'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await openCalendar(user)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('выбирает дату и отдаёт её в формате YYYY-MM-DD', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2000-04-01" onChange={onChange} />)

    await openCalendar(user)
    await user.click(day(27))
    expect(day(27).closest('td')).toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('button', { name: 'Выбрать' }))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('2000-04-27')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('выбирает месяц и год', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2000-04-15" onChange={onChange} />)

    await openCalendar(user)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Месяц' }), 'Май')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Год' }), '1995')
    await user.click(day(10, 'мая'))
    await user.click(screen.getByRole('button', { name: 'Выбрать' }))

    expect(onChange).toHaveBeenCalledWith('1995-05-10')
  })

  it('«Отменить» не меняет значение', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker label="Дата" value="2000-04-15" onChange={onChange} />)

    await openCalendar(user)
    await user.click(day(20))
    await user.click(screen.getByRole('button', { name: 'Отменить' }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Дата')).toHaveValue('15.04.2000')
  })

  it('форматирует дату как DD.MM.YYYY', () => {
    render(<DatePicker label="Дата" value="2000-04-07" />)
    expect(screen.getByLabelText('Дата')).toHaveValue('07.04.2000')
  })

  it('блокирует даты вне minDate и maxDate', async () => {
    const user = userEvent.setup()
    render(<DatePicker value="2000-04-15" minDate="2000-04-10" maxDate="2000-04-20" />)

    await openCalendar(user)

    expect(day(9)).toBeDisabled()
    expect(day(21)).toBeDisabled()
    expect(day(10)).toBeEnabled()
    expect(day(20)).toBeEnabled()
  })

  it('закрывается по клику вне компонента', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <DatePicker value="2000-04-15" />
        <button type="button">снаружи</button>
      </div>,
    )

    await openCalendar(user)
    await user.click(screen.getByRole('button', { name: 'снаружи' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('управляется с клавиатуры', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker value="2000-04-01" onChange={onChange} />)

    await openCalendar(user)
    await user.click(day(15))
    await user.keyboard('{ArrowRight}{ArrowDown}{Enter}') // 15 → 16 → 23
    await user.click(screen.getByRole('button', { name: 'Выбрать' }))

    expect(onChange).toHaveBeenCalledWith('2000-04-23')
  })

  it('передаёт ошибку и подсказку через ARIA', () => {
    render(<DatePicker label="Дата" error="Укажите дату" hint="Формат дд.мм.гггг" />)
    const input = screen.getByLabelText('Дата')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Укажите дату Формат дд.мм.гггг')
  })

  it('в состоянии disabled не открывается', async () => {
    const user = userEvent.setup()
    render(<DatePicker label="Дата" disabled />)

    await user.click(screen.getByLabelText('Дата'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Открыть календарь' })).toBeDisabled()
  })
})
