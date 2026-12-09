import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import authReducer from '@/features/auth/model/authSlice'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCategories } from '@/api/categories'
import { ROUTES } from '@/shared/lib/constants'
import type { Category } from '@/shared/types'
import categories from '../../../public/db/categories.json'
import { SkillsDropdown } from './SkillsDropdown'
import { Header } from './Header'

vi.mock('@/api/categories', () => ({ fetchCategories: vi.fn() }))

const makeStore = () => configureStore({ reducer: { auth: authReducer } })

function LocationDisplay() {
  const { pathname, search } = useLocation()
  return <div data-testid="location">{pathname + search}</div>
}

const renderHeader = () =>
  render(
    <Provider store={makeStore()}>
      <MemoryRouter>
        <Header />
        <LocationDisplay />
      </MemoryRouter>
    </Provider>,
  )

const renderDropdown = () =>
  render(
    <MemoryRouter>
      <SkillsDropdown />
      <LocationDisplay />
    </MemoryRouter>,
  )

const getTrigger = () => screen.getByRole('button', { name: 'Все навыки' })

async function openDropdown() {
  const user = userEvent.setup()
  renderDropdown()
  await user.hover(getTrigger())
  return user
}

describe('SkillsDropdown', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchCategories).mockResolvedValue(categories)
  })

  it('загружает справочник только после открытия', async () => {
    const user = userEvent.setup()
    renderDropdown()
    expect(fetchCategories).not.toHaveBeenCalled()

    await user.hover(getTrigger())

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

    await user.unhover(getTrigger())

    await waitFor(() => {
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
    })

    await user.hover(getTrigger())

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

    await user.unhover(getTrigger())

    await waitFor(() => {
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
    })

    await user.hover(getTrigger())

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

    const trigger = getTrigger()
    expect(trigger).toHaveFocus()

    await user.keyboard('{ArrowDown}')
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

    await user.hover(getTrigger())
    await screen.findByRole('heading', { name: categories[0].name })

    const panel = screen.getByRole('region', { name: 'Все навыки' })
    const links = within(panel).getAllByRole('link')

    links[links.length - 1].focus()
    await user.tab()

    expect(screen.getByRole('searchbox', { name: 'Поиск навыка' })).toHaveFocus()
    expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('остаётся открытым при переходе курсора в список', async () => {
    const user = await openDropdown()
    await screen.findByRole('heading', { name: categories[0].name })

    const panel = screen.getByRole('region', { name: 'Все навыки' })

    await user.hover(panel)

    expect(panel).toBeVisible()
    expect(getTrigger()).toHaveAttribute('aria-expanded', 'true')

    await user.unhover(panel)

    await waitFor(() => {
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
    })
  })

  it('закрывается при клике вне блока', async () => {
    const user = userEvent.setup()
    renderHeader()

    await user.hover(getTrigger())
    await screen.findByRole('heading', { name: categories[0].name })

    await user.click(screen.getByRole('searchbox', { name: 'Поиск навыка' }))

    expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('переходит на страницу всех навыков при нажатии', async () => {
    const user = userEvent.setup()
    renderHeader()

    await user.click(getTrigger())

    expect(screen.getByTestId('location').textContent).toBe(ROUTES.ALL_SKILLS)
    expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('передаёт выбранную подкатегорию в URL каталога', async () => {
    const user = await openDropdown()
    const subcategory = categories[0].subcategories[0]

    await user.click(await screen.findByRole('link', { name: subcategory.name }))

    expect(screen.getByTestId('location').textContent).toBe(
      `${ROUTES.HOME}?subcategory=${subcategory.id}`,
    )
    expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('передаёт все подкатегории выбранной категории в URL каталога', async () => {
    const user = await openDropdown()
    const category = categories[0]

    await user.click(await screen.findByRole('link', { name: category.name }))

    const location = screen.getByTestId('location').textContent ?? ''
    const [pathname, search] = location.split('?')

    expect(pathname).toBe(ROUTES.HOME)
    expect(new URLSearchParams(search).getAll('subcategory')).toEqual(
      category.subcategories.map((subcategory) => subcategory.id),
    )
    expect(getTrigger()).toHaveAttribute('aria-expanded', 'false')
  })
})
