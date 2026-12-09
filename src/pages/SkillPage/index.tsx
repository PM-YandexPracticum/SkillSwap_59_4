import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { fetchCategories } from '@/api/categories'
import { fetchCities } from '@/api/cities'
import {
  selectSkillById,
  selectSkillsByUserId,
  selectSkillsStatus,
} from '@/entities/skill/model/skillsSelectors'
import { loadSkills } from '@/entities/skill/model/skillsSlice'
import { selectUserById, selectUsersStatus } from '@/entities/user/model/usersSelectors'
import { loadUsers } from '@/entities/user/model/usersSlice'
import defaultAvatar from '@/shared/assets/icons/user-circle.svg'
import clockIcon from '@/shared/assets/icons/clock.svg'
import type { Category, City } from '@/shared/types'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Loader } from '@/shared/ui/Loader'
import { Tag } from '@/shared/ui/Tag'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { SkillGallery } from './SkillGallery'
import { RelatedSkills } from './RelatedSkills'
import styles from './SkillPage.module.css'
import { selectCurrentUser } from '@/features/auth/model/authSlice'
import { saveReturnUrl } from '@/features/auth/model/authUtils'
import { createRequest, hasRequest } from '@/features/exchange/model/exchangeStorage'
import { ROUTES } from '@/shared/lib/constants'
import { useToast } from '@/shared/ui/Toast'
import { addNotification } from '@/entities/notification/model/notificationStorage'

const years = new Intl.NumberFormat('ru', { style: 'unit', unit: 'year', unitDisplay: 'long' })

function formatAge(birthDate: string) {
  const birthday = new Date(birthDate)
  const today = new Date()
  let age = today.getFullYear() - birthday.getUTCFullYear()
  const month = today.getMonth() - birthday.getUTCMonth()
  if (month < 0 || (month === 0 && today.getDate() < birthday.getUTCDate())) age -= 1
  return age >= 0 ? years.format(age) : ''
}

type Dictionaries = { categories: Category[]; cities: City[] }

export default function SkillPage() {
  const { id = '' } = useParams()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { showToast } = useToast()
  const currentUser = useAppSelector(selectCurrentUser)
  const currentUserSkills = useAppSelector((state) =>
    selectSkillsByUserId(state, currentUser?.id ?? ''),
  )
  const skillStatus = useAppSelector(selectSkillsStatus)
  const userStatus = useAppSelector(selectUsersStatus)
  const skill = useAppSelector((state) => selectSkillById(state, id))
  const authorId = skill?.authorId ?? ''
  const [requestVersion, setRequestVersion] = useState(0)

  const isExchangeProposed =
    requestVersion >= 0 && Boolean(currentUser && authorId && hasRequest(currentUser.id, authorId))
  const author = useAppSelector((state) => selectUserById(state, authorId))
  const offered = useAppSelector((state) => selectSkillsByUserId(state, authorId))
  const [dictionaries, setDictionaries] = useState<Dictionaries | 'failed' | null>(null)

  useEffect(() => {
    if (skillStatus === 'idle') void dispatch(loadSkills())
    if (userStatus === 'idle') void dispatch(loadUsers())
  }, [dispatch, skillStatus, userStatus])

  useEffect(() => {
    let active = true
    Promise.all([fetchCategories(), fetchCities()]).then(
      ([categories, cities]) => {
        if (active) setDictionaries({ categories, cities })
      },
      () => {
        if (active) setDictionaries('failed')
      },
    )
    return () => {
      active = false
    }
  }, [])

  if (skillStatus === 'failed' || userStatus === 'failed') {
    return (
      <ErrorState
        className={styles.status}
        title="Не удалось загрузить данные"
        description="Попробуйте обновить страницу."
      />
    )
  }
  if (skillStatus !== 'succeeded' || userStatus !== 'succeeded') {
    return <Loader className={styles.status} text="Загрузка навыка" />
  }
  if (!skill) {
    return (
      <ErrorState
        className={styles.status}
        title="Навык не найден"
        description="Проверьте ссылку или выберите другой навык в каталоге."
      />
    )
  }
  if (!author || dictionaries === 'failed') {
    return (
      <ErrorState
        className={styles.status}
        title="Не удалось показать навык"
        description="Не удалось получить сведения для этого предложения."
      />
    )
  }
  if (!dictionaries) return <Loader className={styles.status} text="Загрузка навыка" />
  const handleExchange = () => {
    if (!currentUser) {
      saveReturnUrl(location.pathname + location.search)
      navigate(ROUTES.LOGIN)
      return
    }

    if (currentUser.id === authorId || isExchangeProposed) return

    const offeredSkill = currentUserSkills[0]

    if (!offeredSkill) {
      showToast({
        type: 'info',
        message: 'Сначала добавьте свой навык',
      })
      return
    }

    try {
      const request = createRequest(currentUser.id, authorId, offeredSkill.id, skill.id)

      if (!request) return

      addNotification(currentUser.id, {
        id: request.id,
        requestId: request.id,
        title: `Вы предложили обмен: ${skill.title}`,
        message: 'Ожидайте ответа пользователя',
        createdAt: request.createdAt,
        isRead: false,
      })

      setRequestVersion((previous) => previous + 1)

      showToast({
        type: 'success',
        message: `Вы предложили обмен: ${skill.title}`,
      })
    } catch {
      showToast({
        type: 'error',
        message: 'Не удалось предложить обмен',
      })
    }
  }
  const { categories, cities } = dictionaries
  const category = categories.find((item) => item.id === skill.categoryId)
  const subcategory = category?.subcategories.find((item) => item.id === skill.subcategoryId)
  const city = cities.find((item) => item.id === author.cityId)
  const subcategories = categories.flatMap((item) => item.subcategories)
  const interests = author.interestIds.flatMap((id) =>
    subcategories.filter((item) => item.id === id),
  )

  return (
    <div className={styles.page}>
      <aside className={styles.author} aria-label="Автор навыка">
        <div className={styles.identity}>
          <img
            className={styles.avatar}
            src={author.avatarUrl || defaultAvatar}
            alt={`Аватар: ${author.name}`}
          />
          <div>
            <h2 className={styles.name}>{author.name}</h2>
            <p className={styles.meta}>
              {[city?.name, formatAge(author.birthDate)].filter(Boolean).join(', ')}
            </p>
          </div>
        </div>
        {author.description && <p>{author.description}</p>}
        <section>
          <h3 className={styles.tagTitle}>Может научить</h3>
          <ul className={styles.tags}>
            {offered.map((item) => (
              <li key={item.id}>
                <Tag>{item.title}</Tag>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className={styles.tagTitle}>Хочет научиться</h3>
          <ul className={styles.tags}>
            {interests.map((item) => (
              <li key={item.id}>
                <Tag variant="blue">{item.name}</Tag>
              </li>
            ))}
          </ul>
        </section>
      </aside>
      <article className={styles.offer}>
        <div className={styles.details}>
          <h1 className={styles.title}>{skill.title}</h1>
          <p className={styles.taxonomy}>
            {[category?.name, subcategory?.name].filter(Boolean).join(' / ')}
          </p>
          <p className={styles.description}>{skill.description}</p>
          <Button
            className={styles.exchange}
            variant={isExchangeProposed ? 'outline' : 'primary'}
            disabled={isExchangeProposed || currentUser?.id === authorId}
            onClick={handleExchange}
          >
            {isExchangeProposed ? (
              <>
                <img src={clockIcon} alt="" width={20} height={20} />
                Обмен предложен
              </>
            ) : (
              'Предложить обмен'
            )}
          </Button>
        </div>
        {skill.imageUrls.length > 0 && (
          <SkillGallery key={skill.id} title={skill.title} images={skill.imageUrls} />
        )}
      </article>
      <RelatedSkills key={skill.id} skillId={skill.id} categories={categories} cities={cities} />
    </div>
  )
}
