import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Select } from './Select'

const options = [
    { value: 'male', label: 'Мужской' },
    { value: 'female', label: 'Женский' },
    { value: 'unknown', label: 'Не указан' },
]

describe('Select', () => {
    it('отображает label и связывает его с полем', () => {
        render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
            />,
        )

        expect(screen.getByText('Пол')).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Пол' })).toBeInTheDocument()
    })
    it('открывает список при нажатии', async () => {
        const user = userEvent.setup()

        render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
            />,
        )

        const select = screen.getByRole('combobox')

        expect(select).toHaveAttribute('aria-expanded', 'false')

        await user.click(select)

        expect(select).toHaveAttribute('aria-expanded', 'true')
        expect(screen.getByRole('listbox')).toBeVisible()
        expect(screen.getAllByRole('option')).toHaveLength(3)
    })
    it('позволяет выбрать значение из списка', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Select
                label="Пол"
                options={options}
                onChange={onChange}
            />,
        )

        const select = screen.getByRole('combobox')

        await user.click(select)
        await user.click(
            screen.getByRole('option', { name: 'Женский' }),
        )

        expect(onChange).toHaveBeenCalledWith('female')
        expect(select).toHaveAttribute('aria-expanded', 'false')
    })
    it('отображает выбранное значение', () => {
        render(
            <Select
                label="Пол"
                options={options}
                value="female"
                onChange={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox')).toHaveTextContent('Женский')
    })
    it('закрывает список при нажатии Escape', async () => {
        const user = userEvent.setup()

        render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
            />,
        )

        const select = screen.getByRole('combobox')

        await user.click(select)

        expect(select).toHaveAttribute('aria-expanded', 'true')

        await user.keyboard('{Escape}')

        expect(select).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })
    it('поддерживает состояние disabled', async () => {
        const user = userEvent.setup()

        render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
                disabled
            />,
        )

        const select = screen.getByRole('combobox')

        expect(select).toBeDisabled()

        await user.click(select)

        expect(select).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })
    it('отображает ошибку и выставляет aria-атрибуты', () => {
        render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
                error="Выберите значение"
            />,
        )

        const select = screen.getByRole('combobox')
        const error = screen.getByText('Выберите значение', {
            selector: 'p',
        })

        expect(error).toBeInTheDocument()
        expect(select).toHaveAttribute('aria-invalid', 'true')
        expect(select).toHaveAttribute('aria-describedby', error.id)
    })
    it('отображает подсказку и связывает её с полем', () => {
        render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
                hint="Выберите один вариант"
            />,
        )

        const select = screen.getByRole('combobox')
        const hint = screen.getByText('Выберите один вариант')

        expect(hint).toBeInTheDocument()
        expect(select).toHaveAttribute('aria-describedby', hint.id)
        expect(select).not.toHaveAttribute('aria-invalid')
    })
    it('отображает placeholder', () => {
        render(
            <Select
                label="Пол"
                options={options}
                placeholder="Выберите пол"
                onChange={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox')).toHaveTextContent('Выберите пол')
    })
    it('добавляет className к корневому элементу', () => {
        const { container } = render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
                className="custom"
            />,
        )

        expect(container.firstChild).toHaveClass('custom')
    })
    it('передаёт ref в кнопку', () => {
        const ref = createRef<HTMLButtonElement>()

        render(
            <Select
                label="Пол"
                options={options}
                onChange={vi.fn()}
                ref={ref}
            />,
        )

        expect(ref.current).toBe(screen.getByRole('combobox'))
    })
    it('закрывает список при клике вне компонента', async () => {
        const user = userEvent.setup()

        render(
            <div>
                <Select
                    label="Пол"
                    options={options}
                    onChange={vi.fn()}
                />
                <button type="button">Вне компонента</button>
            </div>,
        )

        const select = screen.getByRole('combobox')

        await user.click(select)

        expect(select).toHaveAttribute('aria-expanded', 'true')

        await user.click(screen.getByRole('button', {
            name: 'Вне компонента',
        }))

        expect(select).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })
    it('позволяет выбрать значение с клавиатуры', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Select
                label="Пол"
                options={options}
                onChange={onChange}
            />,
        )

        const select = screen.getByRole('combobox')

        await user.tab()
        await user.keyboard('{ArrowDown}')

        expect(select).toHaveAttribute('aria-expanded', 'true')

        await user.keyboard('{ArrowDown}')
        await user.keyboard('{Enter}')

        expect(onChange).toHaveBeenCalledWith('female')
        expect(select).toHaveAttribute('aria-expanded', 'false')
    })
})