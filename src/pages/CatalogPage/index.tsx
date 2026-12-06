import { useFavorites } from '@/features/favorites/hooks/useFavorites'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { fetchCategories } from '@/api/categories'
import { fetchCities } from '@/api/cities'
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
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { SkillCard, type SkillTagColor } from '@/widgets/SkillCard'
import { FiltersPanel, type FiltersValue } from '@/widgets/FiltersPanel'
import { Loader } from '@/shared/ui/Loader'
import { Chip } from '@/shared/ui/Chip'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import type { Category, City } from '@/shared/types'
import { CatalogLoadMore } from './CatalogLoadMore'
import { matchesFilters, readFilters, writeFilters } from './catalogFilters'
import { CreatedModal } from '@/features/registration/ui/CreatedModal'
import styles from './CatalogPage.module.css'

const SECTION_SIZE = 3
const BATCH_SIZE = 6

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

type Dictionaries = { cities: City[]; categories: Category[] }

type DictionariesState =
  | { status: 'loading' }
  | { status: 'succeeded'; data: Dictionaries }
  | { status: 'failed'; error: string }

// Справочники используются карточками и панелью фильтров.
let dictionariesPromise: Promise<Dictionaries> | undefined

function loadDictionaries() {
  if (!dictionariesPromise) {
    dictionariesPromise = Promise.all([fetchCities(), fetchCategories()])
      .then(([cities, categories]) => ({ cities, categories }))
      .catch((error: unknown) => {
        dictionariesPromise = undefined
        throw error
      })
  }

  return dictionariesPromise
}

export default function CatalogPage() {
  const dispatch = useAppDispatch()
  const { isFavorite, onFavoriteToggle } = useFavorites()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const query = (searchParams.get('search') ?? '').trim().toLowerCase()

  const users = useAppSelector(selectUsers)
  const skills = useAppSelector(selectSkills)
  const usersStatus = useAppSelector(selectUsersStatus)
  const skillsStatus = useAppSelector(selectSkillsStatus)
  const usersError = useAppSelector(selectUsersError)
  const skillsError = useAppSelector(selectSkillsError)

  const filters = useMemo(() => readFilters(searchParams), [searchParams])

  function setFilters(value: FiltersValue) {
    setSearchParams((params) => writeFilters(params, value))
  }
  const [dictionaries, setDictionaries] = useState<DictionariesState>({ status: 'loading' })
  const [dictionaryAttempt, setDictionaryAttempt] = useState(0)
  const [extraCount, setExtraCount] = useState(0)
  const [isCreatedModalOpen, setIsCreatedModalOpen] = useState(
    Boolean(location.state?.showCreatedModal),
  )

  const closeCreatedModal = useCallback(() => {
    setIsCreatedModalOpen(false)
    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, navigate])

  // Страховка: если модалку закрыли не через «Готово» (например, Escape), state всё равно стираем
  useEffect(() => {
    if (!isCreatedModalOpen && location.state?.showCreatedModal) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [isCreatedModalOpen, location.pathname, location.state, navigate])

  const loadMore = useCallback(() => {
    setExtraCount((count) => count + BATCH_SIZE)
  }, [])

  useEffect(() => {
    setExtraCount(0)
  }, [query, filters])

  useEffect(() => {
    if (usersStatus === 'idle') void dispatch(loadUsers())
    if (skillsStatus === 'idle') void dispatch(loadSkills())
  }, [dispatch, usersStatus, skillsStatus])

  useEffect(() => {
    let active = true

    void loadDictionaries().then(
      (data) => {
        if (active) setDictionaries({ status: 'succeeded', data })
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

  const { popular, newest } = useMemo(() => {
    const usersById = new Map(users.map((user) => [user.id, user]))

    const cards = skills.flatMap((skill) => {
      const user = usersById.get(skill.authorId)
      const matchesSearch = !query || skill.title.toLowerCase().includes(query)

      return user && matchesSearch && matchesFilters(user, skill, filters) ? [{ user, skill }] : []
    })

    const popular = query
      ? []
      : [...cards].sort((a, b) => b.skill.likesCount - a.skill.likesCount).slice(0, SECTION_SIZE)

    const popularIds = new Set(popular.map(({ skill }) => skill.id))
    const newest = cards
      .filter(({ skill }) => !popularIds.has(skill.id))
      .sort((a, b) => Date.parse(b.skill.createdAt) - Date.parse(a.skill.createdAt))

    return { popular, newest }
  }, [users, skills, query, filters])

  const newestLimit = (query ? BATCH_SIZE : SECTION_SIZE) + extraCount

  const sections = (
    query
      ? [
          {
            title: `Подходящие предложения: ${newest.length}`,
            cards: newest.slice(0, newestLimit),
          },
        ]
      : [
          { title: 'Популярное', cards: popular },
          { title: 'Новое', cards: newest.slice(0, newestLimit) },
        ]
  ).filter(({ cards }) => cards.length > 0)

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
      <div className={styles.layout}>
        <div className={styles.catalog}>
          <ErrorState
            title="Не удалось загрузить каталог"
            description={
              usersError ??
              skillsError ??
              (dictionaries.status === 'failed' ? dictionaries.error : 'Попробуйте ещё раз')
            }
            onRetry={retry}
          />
        </div>
      </div>
    )
  }

  if (
    usersStatus !== 'succeeded' ||
    skillsStatus !== 'succeeded' ||
    dictionaries.status !== 'succeeded'
  ) {
    return (
      <div className={styles.layout}>
        <div className={styles.catalog}>
          <Loader text="Загрузка каталога" />
        </div>
      </div>
    )
  }

  const { cities, categories } = dictionaries.data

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

      <div className={styles.catalog}>
        <h1 className={styles.visuallyHidden}>Каталог навыков</h1>
        <div className={styles.activeFilters}>
          {filters.mode !== 'all' && (
            <Chip onRemove={() => setFilters({ ...filters, mode: 'all' })}>
              {filters.mode === 'wantToLearn' ? 'Хочу научиться' : 'Могу научить'}
            </Chip>
          )}
          {filters.gender !== null && (
            <Chip onRemove={() => setFilters({ ...filters, gender: null })}>
              {filters.gender === 'male' ? 'Мужской' : 'Женский'}
            </Chip>
          )}
          {filters.cityIds.map((id) => (
            <Chip
              key={id}
              onRemove={() =>
                setFilters({
                  ...filters,
                  cityIds: filters.cityIds.filter((cityId) => cityId !== id),
                })
              }
            >
              {cityNames.get(id) ?? id}
            </Chip>
          ))}
          {filters.subcategoryIds.map((id) => (
            <Chip
              key={`subcategory-${id}`}
              onRemove={() =>
                setFilters({
                  ...filters,
                  subcategoryIds: filters.subcategoryIds.filter(
                    (subcategoryId) => subcategoryId !== id,
                  ),
                })
              }
            >
              {interestNames.get(id) ?? id}
            </Chip>
          ))}
        </div>
        {sections.length === 0 ? (
          <EmptyState
            title={query ? 'Ничего не найдено' : 'Нет предложений'}
            description={
              query ? 'Попробуйте изменить поисковый запрос' : 'Пока нет доступных навыков'
            }
          />
        ) : (
          sections.map(({ title, cards }) => (
            <section key={title} className={styles.section} aria-label={title}>
              <h2 className={styles.heading}>{title}</h2>

              <div className={styles.grid}>
                {cards.map(({ user, skill }) => (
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
            </section>
          ))
        )}

        {newest.length > newestLimit && (
          <CatalogLoadMore key={`${query}:${extraCount}`} onLoadMore={loadMore} />
        )}
      </div>

      <CreatedModal isOpen={isCreatedModalOpen} onFinish={closeCreatedModal} />
    </div>
  )
}
