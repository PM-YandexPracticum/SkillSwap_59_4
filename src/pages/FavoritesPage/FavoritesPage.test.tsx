import { configureStore } from '@reduxjs/toolkit'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchUsers } from '@/api/users'
import { fetchSkills } from '@/api/skills'
import { fetchCities } from '@/api/cities'
import { fetchCategories } from '@/api/categories'

import usersReducer from '@/entities/user/model/usersSlice'
import skillsReducer from '@/entities/skill/model/skillsSlice'
import authReducer from '@/features/auth/model/authSlice'
import favoritesReducer from '@/features/favorites/model/favoritesSlice'
import { saveAuthUser } from '@/features/auth/model/authUtils'

import { LOCAL_STORAGE_KEYS, ROUTES } from '@/shared/lib/constants'
import type { Skill, User } from '@/shared/types'

import FavoritesPage from './index'

vi.mock('@/api/users', () => ({ fetchUsers: vi.fn() }))
vi.mock('@/api/skills', () => ({ fetchSkills: vi.fn() }))
vi.mock('@/api/cities', () => ({ fetchCities: vi.fn() }))
vi.mock('@/api/categories', () => ({ fetchCategories: vi.fn() }))

const firstAuthor: User = {
  id: 'author-1',
  email: 'ivan@example.test',
  password: '',
  name: 'Иван',
  avatarUrl: null,
  birthDate: '2000-01-01',
  gender: 'male',
  cityId: 'city-1',
  description: '',
  interestIds: ['sub-1'],
  favoriteUserIds: [],
  likesCount: 0,
  createdAt: '2025-01-01',
}

const secondAuthor: User = {
  ...firstAuthor,
  id: 'author-2',
  name: 'Анна',
  email: 'anna@example.test',
  gender: 'female',
  cityId: 'city-2',
}

const thirdAuthor: User = {
  ...firstAuthor,
  id: 'author-3',
  name: 'Павел',
  email: 'pavel@example.test',
}

const firstSkill: Skill = {
  id: 'skill-1',
  authorId: firstAuthor.id,
  title: 'Рисование',
  categoryId: '1',
  subcategoryId: 'sub-1',
  description: '',
  imageUrls: [],
  likesCount: 10,
  createdAt: '2025-01-01',
}

const secondSkill: Skill = {
  ...firstSkill,
  id: 'skill-2',
  authorId: secondAuthor.id,
  title: 'Живопись',
}

const thirdSkill: Skill = {
  ...firstSkill,
  id: 'skill-3',
  authorId: thirdAuthor.id,
  title: 'Иллюстрация',
}

function authorize(userId = 'current-user') {
  saveAuthUser({
    id: userId,
    name: 'Пользователь',
    email: `${userId}@example.test`,
    avatarUrl: null,
  })
}

function saveFavoriteIds(ids: string[]) {
  localStorage.setItem(
    LOCAL_STORAGE_KEYS.FAVORITES,
    JSON.stringify({
      'current-user': {
        favoriteUserIds: ids,
      },
      'other-user': {
        favoriteUserIds: [thirdAuthor.id],
      },
    }),
  )
}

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

function renderFavorites(initialEntry = ROUTES.FAVORITES) {
  const store = createTestStore()

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path={ROUTES.FAVORITES} element={<FavoritesPage />} />
          <Route path={ROUTES.HOME} element={<h1>Каталог навыков</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()

  authorize()

  vi.mocked(fetchUsers).mockResolvedValue([firstAuthor, secondAuthor, thirdAuthor])

  vi.mocked(fetchSkills).mockResolvedValue([firstSkill, secondSkill, thirdSkill])

  vi.mocked(fetchCities).mockResolvedValue([
    { id: 'city-1', name: 'Москва' },
    { id: 'city-2', name: 'Казань' },
  ])

  vi.mocked(fetchCategories).mockResolvedValue([
    {
      id: '1',
      name: 'Творчество',
      subcategories: [
        {
          id: 'sub-1',
          categoryId: '1',
          name: 'Рисование',
        },
      ],
    },
  ])
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('FavoritesPage', () => {
  it('отображает только сохранённых в избранном пользователей', async () => {
    saveFavoriteIds([firstAuthor.id, secondAuthor.id])

    renderFavorites()

    const cards = await screen.findAllByRole('article')

    expect(cards).toHaveLength(2)
    expect(screen.getByText('Иван')).toBeInTheDocument()
    expect(screen.getByText('Анна')).toBeInTheDocument()
    expect(screen.queryByText('Павел')).not.toBeInTheDocument()
  })

  it('отображает активные сердечки у всех избранных карточек', async () => {
    saveFavoriteIds([firstAuthor.id, secondAuthor.id])

    renderFavorites()

    const buttons = await screen.findAllByRole('button', {
      name: 'Убрать из избранного',
    })

    expect(buttons).toHaveLength(2)

    buttons.forEach((button) => {
      expect(button).toHaveAttribute('aria-pressed', 'true')
    })
  })

  it('сразу удаляет карточку из списка и localStorage', async () => {
    saveFavoriteIds([firstAuthor.id, secondAuthor.id])

    const user = userEvent.setup()

    renderFavorites()

    const cards = await screen.findAllByRole('article')

    await user.click(
      within(cards[0]).getByRole('button', {
        name: 'Убрать из избранного',
      }),
    )

    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.queryByText('Иван')).not.toBeInTheDocument()
    expect(screen.getByText('Анна')).toBeInTheDocument()

    expect(JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES) ?? '{}')).toEqual({
      'current-user': {
        favoriteUserIds: [secondAuthor.id],
      },
      'other-user': {
        favoriteUserIds: [thirdAuthor.id],
      },
    })
  })

  it('показывает пустое состояние после удаления последней карточки', async () => {
    saveFavoriteIds([firstAuthor.id])

    const user = userEvent.setup()

    renderFavorites()

    await user.click(
      await screen.findByRole('button', {
        name: 'Убрать из избранного',
      }),
    )

    expect(screen.queryByRole('article')).not.toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'В избранном пока ничего нет',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Вернуться в каталог',
      }),
    ).toBeInTheDocument()
  })

  it('отображает пустое состояние при отсутствии избранного', () => {
    saveFavoriteIds([])

    renderFavorites()

    expect(
      screen.getByRole('heading', {
        name: 'В избранном пока ничего нет',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Вернуться в каталог',
      }),
    ).toBeInTheDocument()

    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(fetchUsers).not.toHaveBeenCalled()
    expect(fetchSkills).not.toHaveBeenCalled()
  })

  it('возвращает пользователя в каталог по кнопке', async () => {
    saveFavoriteIds([])

    const user = userEvent.setup()

    renderFavorites()

    await user.click(
      screen.getByRole('button', {
        name: 'Вернуться в каталог',
      }),
    )

    expect(
      screen.getByRole('heading', {
        name: 'Каталог навыков',
      }),
    ).toBeInTheDocument()
  })

  it('восстанавливает избранное после повторного создания Redux store', async () => {
    saveFavoriteIds([firstAuthor.id, secondAuthor.id])

    const user = userEvent.setup()
    const firstRender = renderFavorites()

    const cards = await screen.findAllByRole('article')

    await user.click(
      within(cards[0]).getByRole('button', {
        name: 'Убрать из избранного',
      }),
    )

    firstRender.unmount()

    renderFavorites()

    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Анна')).toBeInTheDocument()
    expect(screen.queryByText('Иван')).not.toBeInTheDocument()
  })

  it('отображает избранное только текущего аккаунта', async () => {
    saveFavoriteIds([firstAuthor.id, secondAuthor.id])

    authorize('other-user')

    renderFavorites()

    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Павел')).toBeInTheDocument()
    expect(screen.queryByText('Иван')).not.toBeInTheDocument()
    expect(screen.queryByText('Анна')).not.toBeInTheDocument()
  })

  it('применяет фильтрацию только к избранным карточкам', async () => {
    saveFavoriteIds([firstAuthor.id, secondAuthor.id])

    const user = userEvent.setup()

    renderFavorites()

    expect(await screen.findAllByRole('article')).toHaveLength(2)

    const panel = screen.getByRole('complementary', {
      name: 'Фильтры',
    })

    await user.click(
      within(panel).getByRole('checkbox', {
        name: 'Москва',
      }),
    )

    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Иван')).toBeInTheDocument()
    expect(screen.queryByText('Анна')).not.toBeInTheDocument()
    expect(screen.queryByText('Павел')).not.toBeInTheDocument()
  })

  it('отображает состояние загрузки избранного', async () => {
    saveFavoriteIds([firstAuthor.id])

    vi.mocked(fetchUsers).mockReturnValue(new Promise<User[]>(() => {}))

    await act(async () => {
      renderFavorites()
    })

    expect(screen.getByText('Загрузка избранного')).toBeInTheDocument()

    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })

  it('отображает ошибку загрузки избранного', async () => {
    saveFavoriteIds([firstAuthor.id])

    vi.mocked(fetchUsers).mockRejectedValue(new Error('Ошибка загрузки пользователей'))

    renderFavorites()

    expect(
      await screen.findByRole('heading', {
        name: 'Не удалось загрузить избранное',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Повторить попытку',
      }),
    ).toBeInTheDocument()

    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })
})
