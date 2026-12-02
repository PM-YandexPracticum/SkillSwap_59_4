import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RegistrationProvider } from '../../model/RegistrationProvider'
import { Step2Account } from './Step2Account'

// --- Моки внешних зависимостей ---

vi.mock('@/api/cities', () => ({
  fetchCities: vi.fn(() => Promise.resolve([{ id: 'city-1', name: 'Москва' }])),
}))

vi.mock('@/api/categories', () => ({
  fetchCategories: vi.fn(() =>
    Promise.resolve([
      {
        id: 'cat-1',
        name: 'Кулинария',
        subcategories: [
          { id: 'sub-1', name: 'Выпечка' },
          { id: 'sub-2', name: 'Супы' },
        ],
      },
      {
        id: 'cat-2',
        name: 'Программирование',
        subcategories: [{ id: 'sub-3', name: 'React' }],
      },
    ]),
  ),
}))

// --- Заглушки соседних шагов ---

function Step1Stub() {
  return <div>Шаг 1</div>
}

function Step3Stub() {
  const navigate = useNavigate()
  return (
    <>
      <p>Шаг 3</p>
      <button onClick={() => navigate('/register/step-2')}>На шаг 2</button>
    </>
  )
}

// --- Хелперы ---

const renderStep2 = () =>
  render(
    <MemoryRouter initialEntries={['/register/step-2']}>
      <RegistrationProvider>
        <Routes>
          <Route path="/register" element={<Step1Stub />} />
          <Route path="/register/step-2" element={<Step2Account />} />
          <Route path="/register/step-3" element={<Step3Stub />} />
        </Routes>
      </RegistrationProvider>
    </MemoryRouter>,
  )

const getName = () => screen.getByLabelText('Имя')
const getContinue = () => screen.getByRole('button', { name: 'Продолжить' })
const getBack = () => screen.getByRole('button', { name: 'Назад' })

const CATEGORY_PLACEHOLDER = 'Категория навыков, которому хотите научиться'
// терпит и опечатку «Податегория» из компонента, и исправленную «Подкатегория»
const SUBCATEGORY_TRIGGER = /подк?атегория навыков/i

// открывает дропдаун, только если он закрыт: повторный клик закрыл бы панель
async function openPicker(triggerName: string | RegExp) {
  const trigger = screen.getByRole('button', { name: triggerName })
  if (trigger.getAttribute('aria-expanded') !== 'true') {
    await userEvent.click(trigger)
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

// --- Тесты ---

describe('Step2Account', () => {
  it('рендерит поля шага, кнопки Назад и Продолжить', () => {
    renderStep2()

    expect(getName()).toBeInTheDocument()
    expect(screen.getByLabelText('Дата рождения')).toBeInTheDocument()
    // label и скрытый <ul aria-label> отвечают на getByLabelText — ищем по роли
    expect(screen.getByRole('combobox', { name: 'Пол' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Город' })).toBeInTheDocument()
    expect(getBack()).toBeInTheDocument()
    expect(getContinue()).toBeInTheDocument()
  })

  it('обновляет значение поля «Имя» при вводе', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.type(getName(), 'Анна')

    expect(getName()).toHaveValue('Анна')
  })

  it('после открытия дропдауна показывает чекбоксы категорий', async () => {
    renderStep2()

    await openPicker(CATEGORY_PLACEHOLDER)

    const cats = screen.getByRole('group', { name: 'Категории' })
    expect(await within(cats).findByRole('checkbox', { name: 'Кулинария' })).toBeInTheDocument()
    expect(within(cats).getByRole('checkbox', { name: 'Программирование' })).toBeInTheDocument()
  })

  it('«Продолжить» без выбранных навыков показывает ошибку и не уходит со шага', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.click(getContinue())

    expect(await screen.findByRole('alert')).toHaveTextContent('Выберите хотя бы один навык')
    expect(screen.queryByText('Шаг 3')).not.toBeInTheDocument()
  })

  it('выбор подкатегории отмечает её категорию, «Продолжить» ведёт на шаг 3', async () => {
    const user = userEvent.setup()
    renderStep2()

    await openPicker(SUBCATEGORY_TRIGGER)
    const subs = screen.getByRole('group', { name: 'Подкатегории' })
    await user.click(await within(subs).findByRole('checkbox', { name: 'Выпечка' }))

    // выбор подкатегории напрямую отмечает её категорию
    await openPicker('Кулинария')
    const cats = screen.getByRole('group', { name: 'Категории' })
    expect(within(cats).getByRole('checkbox', { name: 'Кулинария' })).toBeChecked()

    await user.click(getContinue())

    expect(await screen.findByText('Шаг 3')).toBeInTheDocument()
  })

  it('снятие категории убирает её подкатегории из выбора, и валидация снова срабатывает', async () => {
    const user = userEvent.setup()
    renderStep2()

    await openPicker(CATEGORY_PLACEHOLDER)
    const cats = screen.getByRole('group', { name: 'Категории' })
    await user.click(await within(cats).findByRole('checkbox', { name: 'Кулинария' }))

    await openPicker(SUBCATEGORY_TRIGGER)
    const subs = screen.getByRole('group', { name: 'Подкатегории' })
    await user.click(await within(subs).findByRole('checkbox', { name: 'Выпечка' }))

    // подпись дропдауна категорий сменилась с плейсхолдера на «Кулинария»
    await openPicker('Кулинария')
    await user.click(within(cats).getByRole('checkbox', { name: 'Кулинария' }))

    expect(within(cats).getByRole('checkbox', { name: 'Кулинария' })).not.toBeChecked()
    expect(within(subs).getByRole('checkbox', { name: 'Выпечка', hidden: true })).not.toBeChecked()
    // без выбранных категорий снова видны все подкатегории
    expect(within(subs).getByRole('checkbox', { name: 'React', hidden: true })).toBeInTheDocument()

    await user.click(getContinue())
    expect(await screen.findByRole('alert')).toHaveTextContent('Выберите хотя бы один навык')
    expect(screen.queryByText('Шаг 3')).not.toBeInTheDocument()
  })

  it('сохраняет имя и навыки при уходе на шаг 3 и восстанавливает их при возврате', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.type(getName(), 'Анна')
    await openPicker(SUBCATEGORY_TRIGGER)
    const subs = screen.getByRole('group', { name: 'Подкатегории' })
    await user.click(await within(subs).findByRole('checkbox', { name: 'Выпечка' }))

    await user.click(getContinue())
    expect(await screen.findByText('Шаг 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'На шаг 2' }))

    expect(getName()).toHaveValue('Анна')
    // подписи дропдаунов показывают выбор, а не плейсхолдеры
    expect(await screen.findByRole('button', { name: 'Выпечка' })).toBeInTheDocument()
  })

  it('«Назад» возвращает на шаг 1', async () => {
    const user = userEvent.setup()
    renderStep2()

    await user.click(getBack())

    expect(await screen.findByText('Шаг 1')).toBeInTheDocument()
  })
})
