import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dropdown } from './Dropdown'

describe('Dropdown', () => {
  it('открывается пробелом и возвращает фокус с панели по Escape', async () => {
    const user = userEvent.setup()
    render(<Dropdown>Справочник</Dropdown>)
    await user.tab()
    const trigger = screen.getByRole('button', { name: 'Все навыки' })
    await user.keyboard(' ')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await user.tab()
    expect(screen.getByRole('region', { name: 'Все навыки' })).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('скрытые элементы панели не попадают в порядок Tab', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Dropdown>
          <button>Внутри</button>
        </Dropdown>
        <button>Снаружи</button>
      </>,
    )
    await user.tab()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Снаружи' })).toHaveFocus()
  })

  it('позволяет отдельно оформить корень и панель', async () => {
    const user = userEvent.setup()
    render(<Dropdown rootClassName="custom-root" panelClassName="custom-panel" />)
    const trigger = screen.getByRole('button', { name: 'Все навыки' })
    expect(trigger.parentElement).toHaveClass('custom-root')
    await user.click(trigger)
    expect(screen.getByRole('region', { name: 'Все навыки' })).toHaveClass('custom-panel')
    expect(trigger).not.toHaveAttribute('rootClassName')
  })

  it('отображает кнопку «Все навыки»', () => {
    render(<Dropdown />)

    const button = screen.getByRole('button', { name: 'Все навыки' })

    expect(button).toBeInTheDocument()
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('открывает и закрывает выпадающий блок', async () => {
    const user = userEvent.setup()

    render(
      <Dropdown>
        <span>Список навыков</span>
      </Dropdown>,
    )

    const button = screen.getByRole('button', { name: 'Все навыки' })
    const content = screen.getByText('Список навыков')

    expect(content).not.toBeVisible()

    await user.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(content).toBeVisible()

    await user.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(content).not.toBeVisible()
  })

  it('вызывает onClick при нажатии', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(<Dropdown onClick={onClick} />)

    await user.click(screen.getByRole('button', { name: 'Все навыки' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('не открывает блок в состоянии disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <Dropdown disabled onClick={onClick}>
        <span>Список навыков</span>
      </Dropdown>,
    )

    const button = screen.getByRole('button', { name: 'Все навыки' })

    expect(button).toBeDisabled()

    await user.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByText('Список навыков')).not.toBeVisible()
  })

  it('закрывается по клавише Escape', async () => {
    const user = userEvent.setup()

    render(
      <Dropdown>
        <span>Список навыков</span>
      </Dropdown>,
    )

    const button = screen.getByRole('button', { name: 'Все навыки' })

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')

    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('закрывается при нажатии за пределами компонента', async () => {
    const user = userEvent.setup()

    render(
      <>
        <Dropdown>
          <span>Список навыков</span>
        </Dropdown>
        <button type="button">Вне Dropdown</button>
      </>,
    )

    const button = screen.getByRole('button', { name: 'Все навыки' })

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('button', { name: 'Вне Dropdown' }))

    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('поддерживает стандартные атрибуты кнопки', () => {
    render(<Dropdown type="submit" className="custom-class" title="Открыть список" />)

    const button = screen.getByRole('button', { name: 'Все навыки' })

    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toHaveAttribute('title', 'Открыть список')
    expect(button).toHaveClass('custom-class')
  })
})
