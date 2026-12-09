import { useId } from 'react'
import { Link } from 'react-router-dom'
import { IconButton } from '@/shared/ui/IconButton'
import { Tag } from '@/shared/ui/Tag'
import type { Skill, User } from '@/shared/types'
import likeIcon from '@/shared/assets/icons/like.svg'
import activeLikeIcon from '@/shared/assets/icons/active-like.svg'
import styles from './SkillCard.module.css'

export type SkillTagColor = 'pink' | 'yellow' | 'purple'

export interface SkillCardProps {
  user: User
  skill: Skill
  skillTagColor: SkillTagColor
  cityName: string
  interests: string[]
  isFavorite: boolean
  onFavoriteToggle: () => void
}

const compactLikesFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

function formatLikesCount(count: number): string {
  return count < 1000 ? String(count) : compactLikesFormatter.format(count)
}

function getAge(birthDate: string): number {
  const today = new Date()
  const date = new Date(`${birthDate}T00:00:00`)
  let age = today.getFullYear() - date.getFullYear()
  const birthdayHasPassed =
    today.getMonth() > date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() >= date.getDate())

  if (!birthdayHasPassed) age -= 1
  return age
}

function getAgeLabel(age: number): string {
  const lastTwoDigits = age % 100
  const lastDigit = age % 10
  const suffix =
    lastTwoDigits >= 11 && lastTwoDigits <= 14
      ? 'лет'
      : lastDigit === 1
        ? 'год'
        : lastDigit >= 2 && lastDigit <= 4
          ? 'года'
          : 'лет'

  return `${age} ${suffix}`
}

export function SkillCard({
  user,
  skill,
  skillTagColor,
  cityName,
  interests,
  isFavorite,
  onFavoriteToggle,
}: SkillCardProps) {
  const titleId = useId()
  const visibleInterests = interests.slice(0, 2)
  const additionalInterests = interests.length - visibleInterests.length
  const age = getAge(user.birthDate)
  const displayedLikesCount = skill.likesCount + Number(isFavorite)
  const skillTagColorClass = {
    pink: styles.skillTagPink,
    yellow: styles.skillTagYellow,
    purple: styles.skillTagPurple,
  }[skillTagColor]

  return (
    <article className={styles.card}>
      <div className={styles.userInfo}>
        {user.avatarUrl ? (
          <img className={styles.avatar} src={user.avatarUrl} alt={`${user.name} — фото профиля`} />
        ) : (
          <div
            className={styles.avatarPlaceholder}
            role="img"
            aria-label={`${user.name} — нет фото профиля`}
          >
            <span aria-hidden="true">{user.name.slice(0, 1)}</span>
          </div>
        )}
        <div className={styles.userDetails}>
          <h2 className={styles.name} title={user.name}>
            {user.name}
          </h2>
          <p className={styles.location} title={`${cityName}, ${getAgeLabel(age)}`}>
            {cityName}, {getAgeLabel(age)}
          </p>
        </div>
        <div className={styles.actions}>
          <IconButton
            className={styles.favoriteButton}
            aria-label={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
            aria-pressed={isFavorite}
            onClick={onFavoriteToggle}
          >
            <img src={isFavorite ? activeLikeIcon : likeIcon} alt="" />
          </IconButton>
          <span className={styles.likes} aria-label={`Лайков: ${displayedLikesCount}`}>
            {formatLikesCount(displayedLikesCount)}
          </span>
        </div>
      </div>

      <section className={styles.skillSection} aria-labelledby={`${titleId}-skill`}>
        <h3 id={`${titleId}-skill`} className={styles.sectionTitle}>
          Может научить:
        </h3>
        <Tag className={[styles.skillTag, skillTagColorClass].join(' ')}>{skill.title}</Tag>
      </section>

      <section className={styles.interestsSection} aria-labelledby={`${titleId}-interests`}>
        <h3 id={`${titleId}-interests`} className={styles.sectionTitle}>
          Хочет научиться:
        </h3>
        <div className={styles.tags}>
          {visibleInterests.map((interest, index) => (
            <Tag
              key={`${interest}-${index}`}
              className={styles.interestTag}
              variant={index === 0 ? 'blue' : 'green'}
            >
              {interest}
            </Tag>
          ))}
          {additionalInterests > 0 && (
            <Tag className={styles.counterTag} variant="counter">{`+${additionalInterests}`}</Tag>
          )}
        </div>
      </section>

      <Link className={styles.detailsButton} to={`/skill/${skill.id}`}>
        Подробнее
      </Link>
    </article>
  )
}
