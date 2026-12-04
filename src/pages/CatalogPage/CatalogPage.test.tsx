import { configureStore } from '@reduxjs/toolkit'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchUsers } from '@/api/users'
import { fetchSkills } from '@/api/skills'
import { fetchCities } from '@/api/cities'
import { fetchCategories } from '@/api/categories'
import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import type { Skill, User } from '@/shared/types'
import { Header } from '@/widgets/Header'
import CatalogPage from './index'
import favoritesReducer from '@/features/favorites/model/favoritesSlice'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))
vi.mock('@/api/skills', () => ({ fetchSkills: vi.fn() }))
vi.mock('@/api/cities', () => ({ fetchCities: vi.fn() }))
vi.mock('@/api/categories', () => ({ fetchCategories: vi.fn() }))

const users: User[] = Array.from({ length: 8 }, (_, index) => ({
  id: `user-${index}`,
  email: `user${index}@example.com`,
  password: 'password',
  name: `Пользователь ${index}`,
  avatarUrl: null,
  birthDate: '2000-01-01',
  gender: 'unspecified',
  cityId: 'city-1',
  description: '',
  interestIds: ['sub-1'],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2025-01-01',
}))

const skills: Skill[] = users.map((user, index) => ({
  id: `skill-${index}`,
  authorId: user.id,
  title: `Навык ${index}`,
  categoryId: '1',
  subcategoryId: 'sub-1',
  description: '',
  imageUrls: [],
  likesCount: index,
  createdAt: `2025-01-0${index + 1}`,
}))

function createTestStore() {
  return configureStore({
    reducer: {
      users: usersReducer,
      skills: skillsReducer,
      auth: authReducer,
      favorites: favoritesReducer,
    },
  })
}

function LocationDisplay() {
  const { search } = useLocation()

  return <div data-testid="location-search">{search}</div>
}

function renderCatalog(store = createTestStore(), initialEntry = '/') {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <CatalogPage />
        <LocationDisplay />
      </MemoryRouter>
    </Provider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()

  vi.mocked(fetchUsers).mockResolvedValue(users)
  vi.mocked(fetchSkills).mockResolvedValue(skills)

  vi.mocked(fetchCities).mockResolvedValue([{ id: 'city-1', name: 'Москва' }])

  vi.mocked(fetchCategories).mockResolvedValue([
    {
      id: '1',
      name: 'Бизнес и карьера',
      subcategories: [{ id: 'sub-1', categoryId: '1', name: 'Тайм-менеджмент' }],
    },
  ])
})

type ReportVisibility = (entries: { isIntersecting: boolean }[]) => void
let setMarkerVisible: ((visible: boolean) => void) | undefined

beforeEach(() => {
  setMarkerVisible = undefined
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private readonly report: ReportVisibility) {}

      observe() {
        setMarkerVisible = (visible) => this.report([{ isIntersecting: visible }])
      }

      disconnect() {
        setMarkerVisible = undefined
      }
    },
  )
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('CatalogPage', () => {
  it('показывает загрузку до получения данных', async () => {
    renderCatalog()

    expect(screen.getByRole('status', { name: 'Загрузка каталога' })).toBeInTheDocument()

    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(await screen.findAllByRole('article')).toHaveLength(6)
  })

  it('загружает данные в Redux и отображает шесть связанных карточек', async () => {
    const store = createTestStore()
    renderCatalog(store)

    expect(await screen.findAllByRole('article')).toHaveLength(6)
    expect(store.getState().users.items).toEqual(users)
    expect(store.getState().skills.items).toEqual(skills)

    const popular = screen.getByRole('region', { name: 'Популярное' })
    const newest = screen.getByRole('region', { name: 'Новое' })

    expect(within(popular).getAllByRole('article')).toHaveLength(3)
    expect(within(newest).getAllByRole('article')).toHaveLength(3)

    const firstCard = within(popular).getAllByRole('article')[0]

    expect(within(firstCard).getByText('Пользователь 7')).toBeInTheDocument()

    expect(within(firstCard).getByText('Навык 7')).toBeInTheDocument()

    expect(within(firstCard).getByText(/Москва/)).toBeInTheDocument()

    expect(within(firstCard).getByText('Тайм-менеджмент')).toBeInTheDocument()

    expect(within(newest).queryByText('Навык 7')).not.toBeInTheDocument()

    expect(screen.queryByText('Навык 0')).not.toBeInTheDocument()
  })

  it('показывает меньше шести карточек, когда предложений мало', async () => {
    vi.mocked(fetchSkills).mockResolvedValue(skills.slice(0, 2))

    renderCatalog()

    expect(await screen.findAllByRole('article')).toHaveLength(2)

    expect(screen.queryByRole('region', { name: 'Новое' })).not.toBeInTheDocument()
  })

  it('показывает пустое состояние, если нет навыков', async () => {
    vi.mocked(fetchSkills).mockResolvedValue([])

    renderCatalog()

    expect(await screen.findByText('Нет предложений')).toBeInTheDocument()

    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('не выводит навык без соответствующего пользователя', async () => {
    vi.mocked(fetchUsers).mockResolvedValue([])

    renderCatalog()

    expect(await screen.findByText('Нет предложений')).toBeInTheDocument()
  })

  it('показывает ошибку пользователей и повторяет только неудачный запрос', async () => {
    vi.mocked(fetchUsers).mockRejectedValueOnce(new Error('Ошибка пользователей'))

    renderCatalog()

    expect(await screen.findByText('Не удалось загрузить каталог')).toBeInTheDocument()

    expect(screen.getByText('Ошибка пользователей')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Повторить попытку' }))

    expect(await screen.findAllByRole('article')).toHaveLength(6)
    expect(fetchUsers).toHaveBeenCalledTimes(2)
    expect(fetchSkills).toHaveBeenCalledTimes(1)
  })

  it('показывает ошибку загрузки навыков', async () => {
    vi.mocked(fetchSkills).mockRejectedValueOnce(new Error('Ошибка навыков'))

    renderCatalog()

    expect(await screen.findByText('Не удалось загрузить каталог')).toBeInTheDocument()

    expect(screen.getByText('Ошибка навыков')).toBeInTheDocument()

    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('не загружает пользователей и навыки повторно при возврате на страницу', async () => {
    const store = createTestStore()
    const firstRender = renderCatalog(store)

    expect(await screen.findAllByRole('article')).toHaveLength(6)

    firstRender.unmount()

    renderCatalog(store)

    expect(await screen.findAllByRole('article')).toHaveLength(6)
    expect(fetchUsers).toHaveBeenCalledTimes(1)
    expect(fetchSkills).toHaveBeenCalledTimes(1)
  })

  it('отображает одну панель фильтров вместе с карточками каталога', async () => {
    renderCatalog()

    const panel = await screen.findByRole('complementary', { name: 'Фильтры' })

    expect(screen.getAllByRole('complementary', { name: 'Фильтры' })).toHaveLength(1)

    expect(within(panel).getByRole('radio', { name: 'Всё' })).toBeChecked()

    expect(within(panel).getByRole('checkbox', { name: 'Бизнес и карьера' })).toBeInTheDocument()

    expect(within(panel).getByRole('checkbox', { name: 'Москва' })).toBeInTheDocument()

    expect(screen.getAllByRole('article')).toHaveLength(6)
  })

  it('обновляет и сбрасывает значения фильтров на странице каталога', async () => {
    const user = userEvent.setup()

    renderCatalog()

    const panel = await screen.findByRole('complementary', { name: 'Фильтры' })

    await user.click(within(panel).getByRole('radio', { name: 'Хочу научиться' }))

    await user.click(within(panel).getByRole('button', { name: 'Раскрыть Бизнес и карьера' }))

    const subcategory = within(panel).getByRole('checkbox', {
      name: 'Тайм-менеджмент',
    })

    const city = within(panel).getByRole('checkbox', { name: 'Москва' })

    await user.click(subcategory)
    await user.click(city)

    expect(subcategory).toBeChecked()
    expect(city).toBeChecked()

    expect(within(panel).getByRole('heading', { name: 'Фильтры (3)' })).toBeInTheDocument()

    await user.click(within(panel).getByRole('button', { name: 'Сбросить' }))

    expect(subcategory).not.toBeChecked()
    expect(city).not.toBeChecked()
    expect(within(panel).getByRole('radio', { name: 'Всё' })).toBeChecked()
    expect(within(panel).getByRole('heading', { name: 'Фильтры' })).toBeInTheDocument()

    expect(screen.getAllByRole('article')).toHaveLength(6)
    expect(fetchUsers).toHaveBeenCalledTimes(1)
    expect(fetchSkills).toHaveBeenCalledTimes(1)
  })

  it('сохраняет панель фильтров при пустом каталоге', async () => {
    vi.mocked(fetchSkills).mockResolvedValue([])

    renderCatalog()

    expect(await screen.findByText('Нет предложений')).toBeInTheDocument()

    expect(screen.getByRole('complementary', { name: 'Фильтры' })).toBeInTheDocument()

    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })
})

describe('Подгрузка карточек каталога', () => {
  beforeEach(async () => {
    const manySkills: Skill[] = Array.from({ length: 14 }, (_, index) => ({
      ...skills[index % skills.length],
      id: `page-skill-${index}`,
      title: `Навык каталога ${index}`,
      likesCount: index,
      createdAt: `2025-02-${String(index + 1).padStart(2, '0')}`,
    }))
    vi.mocked(fetchSkills).mockResolvedValue(manySkills)
    vi.useFakeTimers()
    await act(async () => {
      renderCatalog()
    })
  })

  function signal(visible: boolean) {
    act(() => setMarkerVisible?.(visible))
  }

  function advance(ms: number) {
    act(() => {
      vi.advanceTimersByTime(ms)
    })
  }

  const cards = () => screen.getAllByRole('article')
  const loader = () => screen.queryByRole('status', { name: 'Загрузка карточек' })

  it('добавляет карточки порциями 6 → 12 → 14 и останавливается', () => {
    expect(cards()).toHaveLength(6)
    signal(true)
    advance(999)
    expect(cards()).toHaveLength(6)
    expect(loader()).toBeInTheDocument()
    advance(1)
    expect(cards()).toHaveLength(12)
    expect(loader()).not.toBeInTheDocument()

    signal(true)
    advance(1000)
    expect(cards()).toHaveLength(14)
    const urls = screen
      .getAllByRole('link', { name: 'Подробнее' })
      .map((link) => link.getAttribute('href'))
    expect(new Set(urls).size).toBe(14)
    expect(setMarkerVisible).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('не сбрасывает пагинацию при переключении избранного', async () => {
    cleanup()

    localStorage.setItem(
      'skillswap_auth_user',
      JSON.stringify({
        id: 'current-user',
        name: 'Пользователь',
        email: 'user@example.test',
        avatarUrl: null,
        token: 'test-token',
      }),
    )

    try {
      await act(async () => {
        renderCatalog()
      })

      expect(cards()).toHaveLength(6)

      signal(true)
      advance(1000)

      expect(cards()).toHaveLength(12)

      const button = within(cards()[11]).getByRole('button', {
        name: 'Добавить в избранное',
      })

      fireEvent.click(button)

      expect(cards()).toHaveLength(12)
      expect(button).toHaveAttribute('aria-pressed', 'true')

      fireEvent.click(button)

      expect(cards()).toHaveLength(12)
      expect(button).toHaveAttribute('aria-pressed', 'false')

      expect(fetchUsers).toHaveBeenCalledTimes(2)
      expect(fetchSkills).toHaveBeenCalledTimes(2)
    } finally {
      cleanup()
      localStorage.removeItem('skillswap_auth_user')
      localStorage.removeItem('skillswap_favorites')
    }
  })
  it('отсчитывает секунду от последнего сигнала и добавляет одну порцию', () => {
    signal(true)
    advance(600)
    signal(true)
    advance(999)
    expect(cards()).toHaveLength(6)
    advance(1)
    expect(cards()).toHaveLength(12)
    advance(1000)
    expect(cards()).toHaveLength(12)
  })

  it('отменяет подгрузку, когда пользователь ушёл от конца списка', () => {
    signal(true)
    advance(600)
    signal(false)
    expect(loader()).not.toBeInTheDocument()
    advance(1000)
    expect(cards()).toHaveLength(6)
  })

  it('при уходе со страницы отключает наблюдатель и очищает таймер', () => {
    signal(true)
    expect(loader()).toBeInTheDocument()
    cleanup()
    expect(setMarkerVisible).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Поиск навыков в каталоге', () => {
  function renderSearchCatalog(initialEntry = '/') {
    return render(
      <Provider store={createTestStore()}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Header />
          <CatalogPage />
        </MemoryRouter>
      </Provider>,
    )
  }

  it('восстанавливает поиск из URL и игнорирует регистр и внешние пробелы', async () => {
    renderSearchCatalog(`/?search=${encodeURIComponent('  нАвЫк 0  ')}`)

    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Навык 0')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Подходящие предложения: 1' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Популярное' })).not.toBeInTheDocument()
  })

  it('изменяет результаты при вводе в Header и восстанавливает каталог при очистке', async () => {
    renderSearchCatalog()

    expect(await screen.findAllByRole('article')).toHaveLength(6)
    const input = screen.getByRole('searchbox', { name: 'Поиск навыка' })

    fireEvent.change(input, { target: { value: 'Навык 2' } })
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Навык 2')).toBeInTheDocument()

    fireEvent.change(input, { target: { value: 'Пользователь 2' } })
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument()
    expect(screen.queryAllByRole('article')).toHaveLength(0)

    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getAllByRole('article')).toHaveLength(6)
    expect(screen.getByRole('region', { name: 'Популярное' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Новое' })).toBeInTheDocument()
  })

  it('сбрасывает подгрузку при изменении поискового запроса', async () => {
    vi.useFakeTimers()
    await act(async () => {
      renderSearchCatalog()
    })

    expect(screen.getAllByRole('article')).toHaveLength(6)
    act(() => setMarkerVisible?.(true))
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getAllByRole('article')).toHaveLength(8)

    const input = screen.getByRole('searchbox', { name: 'Поиск навыка' })
    fireEvent.change(input, { target: { value: 'Навык' } })
    expect(screen.getAllByRole('article')).toHaveLength(6)

    act(() => setMarkerVisible?.(true))
    fireEvent.change(input, { target: { value: 'Нав' } })
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getAllByRole('article')).toHaveLength(6)

    act(() => setMarkerVisible?.(true))
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getAllByRole('article')).toHaveLength(8)

    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getAllByRole('article')).toHaveLength(6)
  })
})
describe('Фильтрация каталога', () => {
  it('восстанавливает фильтры из URL', async () => {
    renderCatalog(createTestStore(), '/?mode=wantToLearn&subcategory=sub-1&city=city-1')

    const panel = await screen.findByRole('complementary', {
      name: /Фильтры/,
    })

    expect(
      within(panel).getByRole('radio', {
        name: 'Хочу научиться',
      }),
    ).toBeChecked()

    expect(
      within(panel).getByRole('checkbox', {
        name: 'Москва',
      }),
    ).toBeChecked()

    expect(
      within(panel).getByRole('heading', {
        name: 'Фильтры (3)',
      }),
    ).toBeInTheDocument()
  })
  it('комбинирует фильтры пола, города и подкатегории', async () => {
    vi.mocked(fetchUsers).mockResolvedValue([
      { ...users[0], gender: 'female' },
      { ...users[1], gender: 'male' },
      { ...users[2], gender: 'female', cityId: 'city-2' },
      { ...users[3], gender: 'female' },
    ])

    vi.mocked(fetchSkills).mockResolvedValue([
      skills[0],
      skills[1],
      skills[2],
      { ...skills[3], subcategoryId: 'sub-2' },
    ])

    renderCatalog(
      createTestStore(),
      '/?mode=wantToLearn&gender=female&city=city-1&subcategory=sub-1',
    )

    expect(await screen.findByText('Навык 0')).toBeInTheDocument()
    expect(screen.queryByText('Навык 1')).not.toBeInTheDocument()
    expect(screen.queryByText('Навык 2')).not.toBeInTheDocument()
    expect(screen.queryByText('Навык 3')).not.toBeInTheDocument()
  })
  it('сбрасывает фильтры и очищает URL', async () => {
    const user = userEvent.setup()

    renderCatalog(
      createTestStore(),
      '/?mode=wantToLearn&gender=female&city=city-1&subcategory=sub-1',
    )

    await user.click(await screen.findByRole('button', { name: /сбросить/i }))

    expect(screen.getByTestId('location-search')).toBeEmptyDOMElement()

    expect(screen.getByRole('heading', { name: 'Фильтры' })).toBeInTheDocument()

    expect(screen.getByRole('radio', { name: 'Всё' })).toBeChecked()

    expect(await screen.findByText('Навык 7')).toBeInTheDocument()
  })
  it('удаляет отдельный фильтр через чипс', async () => {
    const user = userEvent.setup()

    renderCatalog(createTestStore(), '/?gender=female&city=city-1')

    await user.click(
      await screen.findByRole('button', {
        name: 'Удалить Женский',
      }),
    )

    expect(screen.getByTestId('location-search')).toHaveTextContent('?city=city-1')

    expect(screen.queryByRole('button', { name: 'Удалить Женский' })).not.toBeInTheDocument()

    expect(screen.getByRole('heading', { name: 'Фильтры (1)' })).toBeInTheDocument()

    expect(screen.getByRole('checkbox', { name: 'Москва' })).toBeChecked()
  })
  it('сбрасывает подгрузку при изменении фильтров', async () => {
    vi.useFakeTimers()

    await act(async () => {
      renderCatalog()
    })

    expect(screen.getAllByRole('article')).toHaveLength(6)

    act(() => setMarkerVisible?.(true))
    act(() => vi.advanceTimersByTime(1000))

    expect(screen.getAllByRole('article')).toHaveLength(8)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Москва' }))

    expect(screen.getAllByRole('article')).toHaveLength(6)
  })
})
