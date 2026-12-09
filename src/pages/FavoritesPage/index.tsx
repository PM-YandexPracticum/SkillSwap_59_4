import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchCities } from '@/api/cities'
import { fetchCategories } from '@/api/categories'
import { loadUsers } from '@/entities/user/model/usersSlice'
import {
  selectUsers,
  selectUsersStatus,
  selectUsersError,
} from '@/entities/user/model/usersSelectors'
import { loadSkills } from '@/entities/skill/model/skillsSlice'
import {
  selectSkills,
  selectSkillsStatus,
  selectSkillsError,
} from '@/entities/skill/model/skillsSelectors'
import { useFavorites } from '@/features/favorites/hooks/useFavorites'
import { selectFavoriteUserIds } from '@/features/favorites/model/favoritesSlice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { SkillCard, type SkillTagColor } from '@/widgets/SkillCard'
import { FiltersPanel, type FiltersValue } from '@/widgets/FiltersPanel'
import { Loader } from '@/shared/ui/Loader'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Button } from '@/shared/ui/Button'
import { ROUTES } from '@/shared/lib/constants'
import type { Category, City } from '@/shared/types'
import { matchesFilters, readFilters, writeFilters } from '../CatalogPage/catalogFilters'
import styles from './FavoritesPage.module.css'

const initialFilters: FiltersValue = {
  mode: 'all',
  subcategoryIds: [],
  gender: null,
  cityIds: [],
}

const tagColors: Record<string, SkillTagColor> = {
  '1': 'pink',
  '2': 'yellow',
  '3': 'purple',
  '4': 'pink',
  '5': 'purple',
  '6': 'yellow',
}

type DictionariesState =
  | { status: 'loading' }
  | { status: 'succeeded'; cities: City[]; categories: Category[] }
  | { status: 'failed'; error: string }

function EmptyFavorites() {
  const navigate = useNavigate()

  return (
    <EmptyState
      title="В избранном пока ничего нет"
      description="Добавляйте понравившихся пользователей, чтобы не потерять их"
      action={<Button onClick={() => navigate(ROUTES.HOME)}>Вернуться в каталог</Button>}
    />
  )
}

export default function FavoritesPage() {
  const favoriteUserIds = useAppSelector(selectFavoriteUserIds)

  if (favoriteUserIds.length === 0) {
    return (
      <div className={styles.emptyLayout}>
        <h1 className={styles.heading}>Избранное</h1>
        <EmptyFavorites />
      </div>
    )
  }

  return <FavoritesContent />
}

function FavoritesContent() {
  const dispatch = useAppDispatch()
  const { isFavorite, onFavoriteToggle } = useFavorites()
  const favoriteUserIds = useAppSelector(selectFavoriteUserIds)

  const users = useAppSelector(selectUsers)
  const skills = useAppSelector(selectSkills)
  const usersStatus = useAppSelector(selectUsersStatus)
  const skillsStatus = useAppSelector(selectSkillsStatus)
  const usersError = useAppSelector(selectUsersError)
  const skillsError = useAppSelector(selectSkillsError)

  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => readFilters(searchParams), [searchParams])
  const query = (searchParams.get('search') ?? '').trim().toLowerCase()

  const [dictionaries, setDictionaries] = useState<DictionariesState>({
    status: 'loading',
  })
  const [dictionaryAttempt, setDictionaryAttempt] = useState(0)

  useEffect(() => {
    if (usersStatus === 'idle') void dispatch(loadUsers())
    if (skillsStatus === 'idle') void dispatch(loadSkills())
  }, [dispatch, usersStatus, skillsStatus])

  useEffect(() => {
    let active = true

    void Promise.all([fetchCities(), fetchCategories()]).then(
      ([cities, categories]) => {
        if (active) {
          setDictionaries({
            status: 'succeeded',
            cities,
            categories,
          })
        }
      },
      (error: unknown) => {
        if (active) {
          setDictionaries({
            status: 'failed',
            error: error instanceof Error ? error.message : 'Не удалось загрузить справочники',
          })
        }
      },
    )

    return () => {
      active = false
    }
  }, [dictionaryAttempt])

  const favoriteCards = useMemo(() => {
    const favoriteIds = new Set(favoriteUserIds)
    const usersById = new Map(users.map((user) => [user.id, user]))

    return skills.flatMap((skill) => {
      const user = usersById.get(skill.authorId)

      return user && favoriteIds.has(user.id) ? [{ user, skill }] : []
    })
  }, [users, skills, favoriteUserIds])

  const visibleCards = useMemo(
    () =>
      favoriteCards.filter(
        ({ user, skill }) =>
          (!query || skill.title.toLowerCase().includes(query)) &&
          matchesFilters(user, skill, filters),
      ),
    [favoriteCards, query, filters],
  )

  function setFilters(value: FiltersValue) {
    setSearchParams((params) => writeFilters(params, value))
  }

  function retry() {
    if (usersStatus === 'failed') void dispatch(loadUsers())
    if (skillsStatus === 'failed') void dispatch(loadSkills())

    if (dictionaries.status === 'failed') {
      setDictionaries({ status: 'loading' })
      setDictionaryAttempt((attempt) => attempt + 1)
    }
  }

  if (usersStatus === 'failed' || skillsStatus === 'failed' || dictionaries.status === 'failed') {
    return (
      <div className={styles.emptyLayout}>
        <h1 className={styles.heading}>Избранное</h1>
        <ErrorState
          title="Не удалось загрузить избранное"
          description={
            usersError ??
            skillsError ??
            (dictionaries.status === 'failed' ? dictionaries.error : 'Попробуйте ещё раз')
          }
          onRetry={retry}
        />
      </div>
    )
  }

  if (
    usersStatus !== 'succeeded' ||
    skillsStatus !== 'succeeded' ||
    dictionaries.status !== 'succeeded'
  ) {
    return (
      <div className={styles.emptyLayout}>
        <h1 className={styles.heading}>Избранное</h1>
        <Loader text="Загрузка избранного" />
      </div>
    )
  }

  const { cities, categories } = dictionaries

  const cityNames = new Map(cities.map((city) => [city.id, city.name]))

  const interestNames = new Map(
    categories.flatMap((category) =>
      category.subcategories.map((sub) => [sub.id, sub.name] as const),
    ),
  )

  return (
    <div className={styles.layout}>
      <FiltersPanel
        categories={categories}
        cities={cities}
        value={filters}
        onChange={setFilters}
        onReset={() => setFilters(initialFilters)}
      />

      <section className={styles.content} aria-labelledby="favorites-heading">
        <h1 id="favorites-heading" className={styles.heading}>
          Избранное
        </h1>

        {favoriteCards.length === 0 ? (
          <EmptyFavorites />
        ) : visibleCards.length === 0 ? (
          <EmptyState
            title="Ничего не найдено"
            description="Попробуйте изменить параметры поиска и фильтрации"
          />
        ) : (
          <div className={styles.grid}>
            {visibleCards.map(({ user, skill }) => (
              <SkillCard
                key={skill.id}
                user={user}
                skill={skill}
                cityName={cityNames.get(user.cityId) ?? 'Город не указан'}
                interests={user.interestIds.flatMap((id) => {
                  const name = interestNames.get(id)
                  return name ? [name] : []
                })}
                skillTagColor={tagColors[skill.categoryId] ?? 'pink'}
                isFavorite={isFavorite(user.id)}
                onFavoriteToggle={() => onFavoriteToggle(user.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
