import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SkillCard } from './SkillCard'
import type { Skill, User } from '@/shared/types'

const user: User = {
  id: 'user-1',
  email: 'ada@example.com',
  password: 'password',
  name: 'Алла',
  avatarUrl: '/avatar.jpg',
  birthDate: '2000-01-01',
  gender: 'female',
  cityId: 'city-1',
  description: '',
  interestIds: [],
  favoriteUserIds: [],
  likesCount: 42,
  createdAt: '2024-01-01',
}

const skill: Skill = {
  id: 'skill-42',
  authorId: user.id,
  title: 'Игра на барабанах',
  categoryId: '1',
  subcategoryId: '2',
  description: '',
  imageUrls: [],
  likesCount: 17,
  createdAt: '2024-01-01',
}

function SkillPageTest() {
  const { id } = useParams()
  return <h1>Страница навыка {id}</h1>
}

function renderCard({
  interests = ['Тайм менеджмент', 'Медитация'],
  skillTagColor = 'pink',
  onFavoriteToggle = vi.fn(),
  isFavorite = false,
  avatarUrl,
  user: userOverride = {},
  skill: skillOverride = {},
  cityName = 'Архангельск',
}: {
  interests?: string[]
  skillTagColor?: 'pink' | 'yellow' | 'purple'
  onFavoriteToggle?: () => void
  isFavorite?: boolean
  avatarUrl?: string | null
  user?: Partial<User>
  skill?: Partial<Skill>
  cityName?: string
} = {}) {
  const cardUser = { ...user, ...userOverride, ...(avatarUrl !== undefined && { avatarUrl }) }
  const cardSkill = { ...skill, ...skillOverride }

  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route
          path="/"
          element={
            <SkillCard
              user={cardUser}
              skill={cardSkill}
              skillTagColor={skillTagColor}
              cityName={cityName}
              interests={interests}
              isFavorite={isFavorite}
              onFavoriteToggle={onFavoriteToggle}
            />
          }
        />
        <Route path="/skill/:id" element={<SkillPageTest />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SkillCard', () => {
  afterEach(() => vi.useRealTimers())

  it('отображает информацию пользователя, навык и количество лайков', () => {
    renderCard()
    expect(screen.getByRole('img', { name: 'Алла — фото профиля' })).toBeInTheDocument()
    expect(screen.getByText('Алла')).toBeInTheDocument()
    expect(screen.getByText(/Архангельск,\s*\d+ (год|года|лет)/)).toBeInTheDocument()
    expect(screen.getByText('Игра на барабанах')).toBeInTheDocument()
    expect(screen.getByLabelText('Лайков: 17')).toBeInTheDocument()
    expect(screen.queryByLabelText('Лайков: 42')).not.toBeInTheDocument()

    const likesCount = screen.getByLabelText('Лайков: 17')
    expect(likesCount).toHaveTextContent('17')
    expect(likesCount.tagName).toBe('SPAN')
    expect(likesCount.closest('button')).toBeNull()
    expect(likesCount.querySelector('img')).toBeNull()
  })

  it.each([
    [74, '74'],
    [999, '999'],
    [1_000, '1K'],
    [1_200, '1.2K'],
    [2_900, '2.9K'],
    [10_000, '10K'],
    [1_200_000, '1.2M'],
  ])('форматирует %s лайков как %s', (likesCount, formattedCount) => {
    renderCard({ skill: { likesCount } })

    const count = screen.getByLabelText(`Лайков: ${likesCount}`)
    expect(count).toHaveTextContent(formattedCount)
    expect(count.querySelector('img')).toBeNull()
  })

  it('вычисляет возраст по дате рождения', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-28T12:00:00'))
    renderCard()
    expect(screen.getByText('Архангельск, 26 лет')).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('уменьшает возраст, если день рождения в текущем году ещё не наступил', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-05-10T12:00:00'))
    renderCard({ user: { birthDate: '2000-11-28' } })
    expect(screen.getByText('Архангельск, 25 лет')).toBeInTheDocument()
  })

  it.each([
    ['2025-11-27', '1 год'],
    ['2024-11-27', '2 года'],
    ['2021-11-27', '5 лет'],
    ['2015-11-27', '11 лет'],
    ['2005-11-27', '21 год'],
  ])('склоняет возраст: %s → %s', (birthDate, ageLabel) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-28T12:00:00'))
    renderCard({ user: { birthDate } })
    expect(screen.getByText(`Архангельск, ${ageLabel}`)).toBeInTheDocument()
  })

  it('показывает два интереса и индикатор оставшихся интересов', () => {
    renderCard({ interests: ['Тайм менеджмент', 'Медитация', 'Йога', 'Рисование'] })
    expect(screen.getByText('Тайм менеджмент')).toBeInTheDocument()
    expect(screen.getByText('Медитация')).toBeInTheDocument()
    expect(screen.getByText('+2')).toBeInTheDocument()
    expect(screen.queryByText('Йога')).not.toBeInTheDocument()
  })

  it.each([
    ['pink', 'skillTagPink'],
    ['yellow', 'skillTagYellow'],
    ['purple', 'skillTagPurple'],
  ] as const)('применяет локальный вариант цвета навыка: %s', (skillTagColor, className) => {
    renderCard({ skillTagColor })
    expect(screen.getByText(skill.title).className).toContain(className)
  })

  it('показывает активное состояние избранного', () => {
    renderCard({ isFavorite: true })
    const button = screen.getByRole('button', { name: 'Убрать из избранного' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
  })

  it('показывает заглушку, если у пользователя нет аватара', () => {
    renderCard({ avatarUrl: null })
    expect(screen.getByRole('img', { name: 'Алла — нет фото профиля' })).toBeInTheDocument()
  })

  it('показывает один интерес без индикатора', () => {
    renderCard({ interests: ['Йога'] })
    expect(screen.getByText('Йога')).toBeInTheDocument()
    expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument()
  })

  it('не показывает индикатор, когда дополнительных интересов нет', () => {
    renderCard({ interests: ['Тайм менеджмент', 'Медитация'] })
    expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument()
  })

  it('вызывает обработчик при нажатии на избранное', () => {
    const onFavoriteToggle = vi.fn()
    renderCard({ onFavoriteToggle })
    const favoriteButton = screen.getByRole('button', { name: 'Добавить в избранное' })
    expect(favoriteButton).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(favoriteButton)
    expect(onFavoriteToggle).toHaveBeenCalledOnce()
  })

  it('переходит на страницу навыка с ID из модели Skill', () => {
    renderCard()
    const link = screen.getByRole('link', { name: 'Подробнее' })
    expect(link).toHaveAttribute('href', '/skill/skill-42')
    fireEvent.click(link)
    expect(screen.getByRole('heading', { name: 'Страница навыка skill-42' })).toBeInTheDocument()
  })

  it('сохраняет размеры и не переполняется по горизонтали с длинными данными', () => {
    const longName = 'Очень длинное имя пользователя для проверки карточки'
    const longCity = 'Очень длинное название города для проверки переполнения'
    const longSkill = 'Очень длинное название навыка, которое должно обрезаться внутри карточки'
    const longInterests = [
      'Очень длинное название первого интереса пользователя',
      'Очень длинное название второго интереса пользователя',
      'Ещё один интерес',
      'Последний интерес',
    ]

    renderCard({
      user: { name: longName },
      skill: { title: longSkill },
      cityName: longCity,
      interests: longInterests,
    })

    const name = screen.getByRole('heading', { name: longName })
    const location = screen.getByText(new RegExp(`^${longCity}`))
    const skillTag = screen.getByText(longSkill)

    expect(name).toHaveAttribute('title', longName)
    expect(location).toHaveAttribute('title', expect.stringContaining(longCity))
    expect(skillTag).toHaveAttribute('title', longSkill)
    expect(screen.getByText('+2')).toBeInTheDocument()
  })
})
