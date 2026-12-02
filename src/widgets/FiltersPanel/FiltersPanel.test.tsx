import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Category, City } from '@/shared/types'
import { FiltersPanel, type FiltersValue } from './index'

const categories: Category[] = [
  {
    id: '1',
    name: 'Бизнес и карьера',
    subcategories: [
      {
        id: '11',
        categoryId: '1',
        name: 'Маркетинг и реклама',
      },
      {
        id: '12',
        categoryId: '1',
        name: 'Управление командой',
      },
    ],
  },
]

const cities: City[] = [
  { id: '1', name: 'Абакан' },
  { id: '6', name: 'Екатеринбург' },
  { id: '8', name: 'Казань' },
  { id: '13', name: 'Москва' },
  { id: '15', name: 'Новосибирск' },
  { id: '20', name: 'Санкт-Петербург' },
]

const initialValue: FiltersValue = {
  mode: 'all',
  subcategoryIds: [],
  gender: null,
  cityIds: [],
}

function renderPanel(value: FiltersValue = initialValue, availableCategories = categories) {
  const onChange = vi.fn()
  const onReset = vi.fn()

  render(
    <FiltersPanel
      categories={availableCategories}
      cities={cities}
      value={value}
      onChange={onChange}
      onReset={onReset}
    />,
  )

  return { onChange, onReset }
}

describe('FiltersPanel', () => {
  it('отображает все группы фильтров', () => {
    renderPanel()

    expect(screen.getByRole('heading', { name: 'Фильтры' })).toBeInTheDocument()

    expect(screen.getByText('Навыки')).toBeInTheDocument()
    expect(screen.getByText('Пол автора')).toBeInTheDocument()
    expect(screen.getByText('Город')).toBeInTheDocument()

    expect(screen.getByRole('radio', { name: 'Всё' })).toBeChecked()

    expect(screen.getByRole('radio', { name: 'Хочу научиться' })).toBeInTheDocument()

    expect(screen.getByRole('radio', { name: 'Могу научить' })).toBeInTheDocument()

    expect(screen.getByRole('checkbox', { name: 'Бизнес и карьера' })).toBeInTheDocument()

    expect(screen.getByRole('checkbox', { name: 'Москва' })).toBeInTheDocument()

    expect(screen.queryByRole('button', { name: 'Сбросить' })).not.toBeInTheDocument()
  })

  it('передаёт изменение направления обучения', async () => {
    const user = userEvent.setup()
    const { onChange } = renderPanel()

    await user.click(screen.getByRole('radio', { name: 'Хочу научиться' }))

    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      mode: 'wantToLearn',
    })
  })

  it('раскрывает и сворачивает подкатегории', async () => {
    const user = userEvent.setup()
    renderPanel()

    const button = screen.getByRole('button', {
      name: 'Раскрыть Бизнес и карьера',
    })

    expect(
      screen.queryByRole('checkbox', {
        name: 'Маркетинг и реклама',
      }),
    ).not.toBeInTheDocument()

    await user.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'true')

    expect(
      screen.getByRole('checkbox', {
        name: 'Маркетинг и реклама',
      }),
    ).toBeVisible()

    await user.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'false')

    expect(
      screen.queryByRole('checkbox', {
        name: 'Маркетинг и реклама',
      }),
    ).not.toBeInTheDocument()
  })

  it('передаёт выбранную подкатегорию', async () => {
    const user = userEvent.setup()
    const { onChange } = renderPanel()

    await user.click(
      screen.getByRole('button', {
        name: 'Раскрыть Бизнес и карьера',
      }),
    )

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Маркетинг и реклама',
      }),
    )

    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      subcategoryIds: ['11'],
    })
  })

  it('выбирает все подкатегории при выборе категории', async () => {
    const user = userEvent.setup()
    const { onChange } = renderPanel()

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Бизнес и карьера',
      }),
    )

    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      subcategoryIds: ['11', '12'],
    })
  })

  it('снимает выбор всех подкатегорий категории', async () => {
    const user = userEvent.setup()

    const { onChange } = renderPanel({
      ...initialValue,
      subcategoryIds: ['11', '12'],
    })

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Бизнес и карьера',
      }),
    )

    expect(onChange).toHaveBeenCalledWith(initialValue)
  })

  it('показывает частично выбранную категорию', () => {
    renderPanel({
      ...initialValue,
      subcategoryIds: ['11'],
    })

    expect(
      screen.getByRole('checkbox', {
        name: 'Бизнес и карьера',
      }),
    ).toBePartiallyChecked()
  })

  it('передаёт выбранный пол автора', async () => {
    const user = userEvent.setup()
    const { onChange } = renderPanel()

    await user.click(screen.getByRole('radio', { name: 'Женский' }))

    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      gender: 'female',
    })
  })

  it('передаёт выбранный город', async () => {
    const user = userEvent.setup()
    const { onChange } = renderPanel()

    await user.click(screen.getByRole('checkbox', { name: 'Москва' }))

    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      cityIds: ['13'],
    })
  })

  it('раскрывает и сворачивает список городов', async () => {
    const user = userEvent.setup()
    renderPanel()

    expect(screen.queryByRole('checkbox', { name: 'Абакан' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Все города' }))

    expect(screen.getByRole('checkbox', { name: 'Абакан' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Свернуть города' }))

    expect(screen.queryByRole('checkbox', { name: 'Абакан' })).not.toBeInTheDocument()
  })

  it('раскрывает и сворачивает список категорий', async () => {
    const user = userEvent.setup()

    const extendedCategories: Category[] = Array.from({ length: 7 }, (_, index) => ({
      id: String(index + 1),
      name: `Категория ${index + 1}`,
      subcategories: [
        {
          id: `sub-${index + 1}`,
          categoryId: String(index + 1),
          name: `Подкатегория ${index + 1}`,
        },
      ],
    }))

    renderPanel(initialValue, extendedCategories)

    expect(screen.queryByRole('checkbox', { name: 'Категория 7' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Все категории' }))

    expect(screen.getByRole('checkbox', { name: 'Категория 7' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Свернуть категории' }))

    expect(screen.queryByRole('checkbox', { name: 'Категория 7' })).not.toBeInTheDocument()
  })

  it('отображает количество активных фильтров', () => {
    renderPanel({
      mode: 'canTeach',
      subcategoryIds: ['11', '12'],
      gender: 'male',
      cityIds: ['13'],
    })

    expect(screen.getByRole('heading', { name: 'Фильтры (5)' })).toBeInTheDocument()
  })

  it('вызывает обработчик сброса', async () => {
    const user = userEvent.setup()

    const { onReset } = renderPanel({
      ...initialValue,
      mode: 'wantToLearn',
    })

    await user.click(screen.getByRole('button', { name: 'Сбросить' }))

    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('позволяет раскрывать категории с клавиатуры', async () => {
    const user = userEvent.setup()
    renderPanel()

    const button = screen.getByRole('button', {
      name: 'Раскрыть Бизнес и карьера',
    })

    button.focus()

    await user.keyboard('{Enter}')

    expect(button).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard(' ')

    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('позволяет выбирать город с клавиатуры', async () => {
    const user = userEvent.setup()
    const { onChange } = renderPanel()

    const checkbox = screen.getByRole('checkbox', {
      name: 'Москва',
    })

    checkbox.focus()

    await user.keyboard(' ')

    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      cityIds: ['13'],
    })
  })

  it('обновляет отображение при изменении управляемых значений', async () => {
    const user = userEvent.setup()

    function TestPanel() {
      const [value, setValue] = useState<FiltersValue>(initialValue)

      return (
        <FiltersPanel
          categories={categories}
          cities={cities}
          value={value}
          onChange={setValue}
          onReset={() => setValue(initialValue)}
        />
      )
    }

    render(<TestPanel />)

    const city = screen.getByRole('checkbox', {
      name: 'Москва',
    })

    await user.click(city)

    expect(city).toBeChecked()

    expect(screen.getByRole('heading', { name: 'Фильтры (1)' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Сбросить' }))

    expect(city).not.toBeChecked()

    expect(screen.getByRole('heading', { name: 'Фильтры' })).toBeInTheDocument()

    expect(screen.queryByRole('button', { name: 'Сбросить' })).not.toBeInTheDocument()
  })
})
