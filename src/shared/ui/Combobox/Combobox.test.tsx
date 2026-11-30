import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Combobox } from './Combobox'

const options = [
    { value: 'spb', label: 'Санкт-Петербург' },
    { value: 'samara', label: 'Самара' },
    { value: 'saratov', label: 'Саратов' },
    { value: 'moscow', label: 'Москва' },
]

describe('Combobox', () => {
    it('отображает label и связывает его с полем', () => {
        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        expect(screen.getByText('Город')).toBeInTheDocument()
        expect(
            screen.getByRole('combobox', { name: 'Город' }),
        ).toBeInTheDocument()
    })
    it('открывает список при нажатии', async () => {
        const user = userEvent.setup()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        const input = screen.getByRole('combobox')

        expect(input).toHaveAttribute('aria-expanded', 'false')

        await user.click(input)

        expect(input).toHaveAttribute('aria-expanded', 'true')
        expect(screen.getByRole('listbox')).toBeInTheDocument()
        expect(screen.getAllByRole('option')).toHaveLength(4)
    })
    it('фильтрует варианты по введённому тексту', async () => {
        const user = userEvent.setup()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        const input = screen.getByRole('combobox')

        await user.click(input)
        await user.type(input, 'Са')

        expect(screen.getAllByRole('option')).toHaveLength(3)
        expect(screen.getByRole('option', { name: 'Санкт-Петербург' })).toBeInTheDocument()
        expect(screen.getByRole('option', { name: 'Самара' })).toBeInTheDocument()
        expect(screen.getByRole('option', { name: 'Саратов' })).toBeInTheDocument()
        expect(screen.queryByRole('option', { name: 'Москва' })).not.toBeInTheDocument()
    })
    it('игнорирует регистр и пробелы по краям при поиске', async () => {
        const user = userEvent.setup()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        const input = screen.getByRole('combobox')

        await user.click(input)
        await user.type(input, '  сАмАрА  ')

        expect(screen.getAllByRole('option')).toHaveLength(1)
        expect(
            screen.getByRole('option', { name: 'Самара' }),
        ).toBeInTheDocument()
    })
    it('позволяет выбрать значение из списка', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={onChange}
            />,
        )

        const input = screen.getByRole('combobox')

        await user.click(input)

        await user.click(
            screen.getByRole('option', { name: 'Самара' }),
        )

        expect(onChange).toHaveBeenCalledWith('samara')
        expect(input).toHaveAttribute('aria-expanded', 'false')
    })
    it('отображает выбранное значение', () => {
        render(
            <Combobox
                label="Город"
                options={options}
                value="samara"
                onChange={vi.fn()}
            />,
        )

        const input = screen.getByRole('combobox')

        expect(input).toHaveValue('Самара')
    })
    it('позволяет очистить выбранное значение', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Combobox
                label="Город"
                options={options}
                value="samara"
                onChange={onChange}
            />,
        )

        const input = screen.getByRole('combobox')

        expect(input).toHaveValue('Самара')

        await user.click(
            screen.getByRole('button', { name: 'Очистить значение' }),
        )

        expect(onChange).toHaveBeenCalledWith('')
        expect(input).toHaveValue('')
        expect(screen.getAllByRole('option')).toHaveLength(4)
    })
    it('отображает сообщение при отсутствии совпадений', async () => {
        const user = userEvent.setup()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        const input = screen.getByRole('combobox')

        await user.click(input)
        await user.type(input, 'Лондон')

        expect(
            screen.getByText('Ничего не найдено'),
        ).toBeInTheDocument()

        expect(screen.queryAllByRole('option')).toHaveLength(0)
    })
    it('закрывает список при нажатии Escape', async () => {
        const user = userEvent.setup()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        const input = screen.getByRole('combobox')

        await user.click(input)

        expect(input).toHaveAttribute('aria-expanded', 'true')

        await user.keyboard('{Escape}')

        expect(input).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })
    it('не позволяет взаимодействовать с полем в состоянии disabled', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={onChange}
                disabled
            />,
        )

        const input = screen.getByRole('combobox')

        expect(input).toBeDisabled()

        await user.click(input)
        await user.type(input, 'Самара')

        expect(input).toHaveValue('')
        expect(input).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        expect(onChange).not.toHaveBeenCalled()
    })
    it('отображает сообщение об ошибке', () => {
        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
                error="Необходимо выбрать город"
            />,
        )

        const input = screen.getByRole('combobox')

        expect(input).toHaveAttribute('aria-invalid', 'true')

        expect(
            screen.getByText('Необходимо выбрать город'),
        ).toBeInTheDocument()

        expect(input).toHaveAccessibleDescription(
            'Необходимо выбрать город',
        )
    })
    it('отображает вспомогательный текст', () => {
        render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
                hint="Укажите город проживания"
            />,
        )

        const input = screen.getByRole('combobox')

        expect(
            screen.getByText('Укажите город проживания'),
        ).toBeInTheDocument()

        expect(input).toHaveAccessibleDescription(
            'Укажите город проживания',
        )
    })
    it('отображает переданный placeholder', () => {
        render(
            <Combobox
                label="Город"
                placeholder="Выберите город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        expect(
            screen.getByPlaceholderText('Выберите город'),
        ).toBeInTheDocument()
    })
    it('поддерживает передачу className', () => {
        const { container } = render(
            <Combobox
                label="Город"
                options={options}
                onChange={vi.fn()}
                className="custom-combobox"
            />,
        )

        expect(container.firstElementChild).toHaveClass(
            'custom-combobox',
        )
    })
    it('поддерживает передачу ref', () => {
        const ref = createRef<HTMLInputElement>()

        render(
            <Combobox
                ref={ref}
                label="Город"
                options={options}
                onChange={vi.fn()}
            />,
        )

        expect(ref.current).toBe(
            screen.getByRole('combobox'),
        )
    })
    it('закрывает список при клике вне компонента', async () => {
        const user = userEvent.setup()

        render(
            <>
                <Combobox
                    label="Город"
                    options={options}
                    onChange={vi.fn()}
                />
                <button type="button">Вне компонента</button>
            </>,
        )

        const input = screen.getByRole('combobox')

        await user.click(input)

        expect(input).toHaveAttribute('aria-expanded', 'true')

        await user.click(
            screen.getByRole('button', { name: 'Вне компонента' }),
        )

        expect(input).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })
    it('поддерживает выбор значения с клавиатуры', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Combobox
                label="Город"
                options={options}
                onChange={onChange}
            />,
        )

        const input = screen.getByRole('combobox')

        await user.click(input)

        await user.keyboard('{ArrowDown}')
        await user.keyboard('{ArrowDown}')
        await user.keyboard('{ArrowUp}')

        expect(input).toHaveAttribute(
            'aria-activedescendant',
            screen.getByRole('option', { name: 'Самара' }).id,
        )

        await user.keyboard('{Enter}')

        expect(onChange).toHaveBeenCalledWith('samara')
        expect(input).toHaveAttribute('aria-expanded', 'false')
    })
})