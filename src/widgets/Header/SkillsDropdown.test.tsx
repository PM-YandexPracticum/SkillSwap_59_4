import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import authReducer from '@/features/auth/model/authSlice'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCategories } from '@/api/categories'
import type { Category } from '@/shared/types'
import categories from '../../../public/db/categories.json'
import { SkillsDropdown } from './SkillsDropdown'
import { Header } from './Header'

vi.mock('@/api/categories', () => ({ fetchCategories: vi.fn() }))

const makeStore = () => configureStore({ reducer: { auth: authReducer } })

const renderHeader = () =>
  render(
    <Provider store={makeStore()}>
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    </Provider>,
  )

async function openDropdown() {
  const user = userEvent.setup()
  render(<SkillsDropdown />)
  await user.click(screen.getByRole('button', { name: 'Все навыки' }))
  return user
}

describe('SkillsDropdown', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchCategories).mockResolvedValue(categories)
  })

  it('загружает справочник только после открытия', async () => {
    const user = userEvent.setup()
    render(<SkillsDropdown />)
    expect(fetchCategories).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Все навыки' }))

    expect(await screen.findByRole('heading', { name: categories[0].name })).toBeVisible()
    expect(fetchCategories).toHaveBeenCalledOnce()
  })

  it('показывает все категории и их подкатегории из справочника', async () => {
    await openDropdown()
    await screen.findByRole('heading', { name: categories[0].name })

    for (const category of categories) {
      const list = screen.getByRole('list', { name: category.name })
      expect(
        within(list)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(category.subcategories.map((subcategory) => subcategory.name))
    }
    const panel = screen.getByRole('region', { name: 'Все навыки' })
    expect(within(panel).getAllByRole('heading')).toHaveLength(categories.length)
    expect(within(panel).getAllByRole('listitem')).toHaveLength(42)
  })

  it('отображает новые значения из API без ручного списка в компоненте', async () => {
    vi.mocked(fetchCategories).mockResolvedValue([
      {
        id: 'new-category',
        name: 'Новая категория из API',
        subcategories: [{ id: 'new-sub', categoryId: 'new-category', name: 'Новый навык' }],
      },
    ])

    await openDropdown()

    expect(await screen.findByRole('heading', { name: 'Новая категория из API' })).toBeVisible()
    expect(screen.getByText('Новый навык')).toBeVisible()
    expect(screen.queryByText(categories[0].name)).not.toBeInTheDocument()
  })

  it('не загружает справочник повторно при закрытии и открытии', async () => {
    const user = await openDropdown()
    await screen.findByRole('heading', { name: categories[0].name })
    const trigger = screen.getByRole('button', { name: 'Все навыки' })

    await user.click(trigger)
    expect(screen.queryByRole('list', { name: categories[0].name })).not.toBeInTheDocument()
    await user.click(trigger)

    expect(screen.getByRole('list', { name: categories[0].name })).toBeVisible()
    expect(fetchCategories).toHaveBeenCalledOnce()
  })

  it('показывает загрузку и не повторяет незавершённый запрос при открытии', async () => {
    let resolveRequest!: (value: Category[]) => void
    vi.mocked(fetchCategories).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve
      }),
    )
    const user = await openDropdown()
    expect(screen.getByRole('status')).toHaveAccessibleName('Загрузка категорий навыков')
    const trigger = screen.getByRole('button', { name: 'Все навыки' })
    await user.click(trigger)
    await user.click(trigger)
    expect(fetchCategories).toHaveBeenCalledOnce()

    resolveRequest(categories)
    expect(await screen.findByRole('heading', { name: categories[0].name })).toBeVisible()
  })

  it('показывает ошибку и позволяет повторить загрузку', async () => {
    vi.mocked(fetchCategories).mockRejectedValueOnce(new Error('Network error'))
    const user = await openDropdown()

    expect(await screen.findByText('Не удалось загрузить категории')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Повторить попытку' }))

    expect(await screen.findByRole('heading', { name: categories[0].name })).toBeVisible()
    expect(fetchCategories).toHaveBeenCalledTimes(2)
  })

  it('обрабатывает пустой справочник', async () => {
    vi.mocked(fetchCategories).mockResolvedValue([])

    await openDropdown()

    expect(await screen.findByText('Категории пока не добавлены')).toBeVisible()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('работает в Header с клавиатуры и возвращает фокус после Escape', async () => {
    const user = userEvent.setup()
    renderHeader()

    await user.tab()
    await user.tab()
    await user.tab()
    const trigger = screen.getByRole('button', { name: 'Все навыки' })
    expect(trigger).toHaveFocus()
    await user.keyboard('{Enter}')
    await screen.findByRole('heading', { name: categories[0].name })
    await user.tab()
    expect(screen.getByRole('region', { name: 'Все навыки' })).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('закрывается при переходе Tab к следующему элементу Header', async () => {
    const user = userEvent.setup()
    renderHeader()

    await user.click(screen.getByRole('button', { name: 'Все навыки' }))
    await screen.findByRole('heading', { name: categories[0].name })
    await user.tab()
    await user.tab()

    expect(screen.getByRole('searchbox', { name: 'Поиск навыка' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Все навыки' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
