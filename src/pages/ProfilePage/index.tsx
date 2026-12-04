import { useEffect, useState } from 'react'
import { fetchCities } from '@/api/cities'
import { selectCurrentUser } from '@/features/auth/model/authSlice'
import { readProfile, type ProfileFields } from '@/features/auth/model/profileData'
import requestIcon from '@/shared/assets/icons/request.svg'
import exchangeIcon from '@/shared/assets/icons/message-text.svg'
import favoriteIcon from '@/shared/assets/icons/like.svg'
import skillIcon from '@/shared/assets/icons/idea.svg'
import profileIcon from '@/shared/assets/icons/user-info.svg'
import type { AuthUser, City } from '@/shared/types'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Loader } from '@/shared/ui/Loader'
import { useAppSelector } from '@/store/hooks'
import { PersonalDataForm } from './PersonalDataForm'
import styles from './ProfilePage.module.css'

const sections = [
  { title: 'Заявки', icon: requestIcon },
  { title: 'Мои обмены', icon: exchangeIcon },
  { title: 'Избранное', icon: favoriteIcon },
  { title: 'Мои навыки', icon: skillIcon },
  { title: 'Личные данные', icon: profileIcon },
] as const
type Section = (typeof sections)[number]['title']
type Loaded = { profile: ProfileFields; cities: City[] }

export default function ProfilePage() {
  const account = useAppSelector(selectCurrentUser)
  return account ? <ProfileContent key={account.id} account={account} /> : null
}

function ProfileContent({ account }: { account: AuthUser }) {
  const [active, setActive] = useState<Section>('Личные данные')
  const [data, setData] = useState<Loaded | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { id, email } = account

  useEffect(() => {
    let relevant = true
    setError('')
    Promise.all([readProfile({ id, email }), fetchCities()])
      .then(([profile, cities]) => {
        if (relevant) setData({ profile, cities })
      })
      .catch((cause: unknown) => {
        if (relevant) setError(cause instanceof Error ? cause.message : 'Попробуйте ещё раз')
      })
    return () => {
      relevant = false
    }
  }, [id, email, attempt])

  return (
    <div className={styles.layout}>
      <nav className={styles.menu} aria-label="Разделы профиля">
        {sections.map(({ title, icon }) => (
          <button
            key={title}
            type="button"
            className={styles.menuItem}
            aria-current={active === title ? 'page' : undefined}
            onClick={() => setActive(title)}
          >
            <img src={icon} alt="" width={24} height={24} />
            {title}
          </button>
        ))}
      </nav>
      <section className={styles.panel} aria-label={active}>
        {active !== 'Личные данные' ? (
          <div className={styles.placeholder}>
            <h2>{active}</h2>
            <p>Раздел в разработке</p>
          </div>
        ) : error ? (
          <ErrorState
            title="Не удалось загрузить профиль"
            description={error}
            onRetry={() => setAttempt((value) => value + 1)}
          />
        ) : data ? (
          <PersonalDataForm
            profile={data.profile}
            cities={data.cities}
            onSaved={(profile) => setData({ ...data, profile })}
          />
        ) : (
          <Loader text="Загрузка профиля" />
        )}
      </section>
    </div>
  )
}
