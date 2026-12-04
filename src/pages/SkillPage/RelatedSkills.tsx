import { useFavorites } from '@/features/favorites/hooks/useFavorites'
import { useState } from 'react'
import { selectRelatedSkills } from '@/entities/skill/model/skillsSelectors'
import { selectUsers } from '@/entities/user/model/usersSelectors'
import arrow from '@/shared/assets/icons/arrow.svg'
import type { Category, City } from '@/shared/types'
import { EmptyState } from '@/shared/ui/EmptyState'
import { IconButton } from '@/shared/ui/IconButton'
import { useAppSelector } from '@/store/hooks'
import { SkillCard, type SkillTagColor } from '@/widgets/SkillCard'
import styles from './SkillPage.module.css'

const VISIBLE_CARDS = 4
const tagColors: Record<string, SkillTagColor> = {
  '1': 'pink',
  '2': 'yellow',
  '3': 'purple',
  '4': 'pink',
  '5': 'purple',
  '6': 'yellow',
}

interface RelatedSkillsProps {
  skillId: string
  categories: Category[]
  cities: City[]
}

export function RelatedSkills({ skillId, categories, cities }: RelatedSkillsProps) {
  const { isFavorite, onFavoriteToggle } = useFavorites()
  const skills = useAppSelector((state) => selectRelatedSkills(state, skillId))
  const users = useAppSelector(selectUsers)
  const [position, setPosition] = useState(0)

  const usersById = new Map(users.map((user) => [user.id, user]))
  const cards = skills.flatMap((skill) => {
    const user = usersById.get(skill.authorId)
    return user ? [{ skill, user }] : []
  })
  const cityNames = new Map(cities.map((city) => [city.id, city.name]))
  const interestNames = new Map(
    categories.flatMap((category) =>
      category.subcategories.map((sub) => [sub.id, sub.name] as const),
    ),
  )
  const last = Math.max(0, cards.length - VISIBLE_CARDS)
  const start = Math.min(position, last)

  return (
    <section className={styles.related} aria-labelledby="related-skills-title">
      <h2 id="related-skills-title">Похожие предложения</h2>
      {cards.length === 0 ? (
        <EmptyState
          title="Пока нет похожих предложений"
          description="Другие навыки можно посмотреть в каталоге."
        />
      ) : (
        <div className={styles.rail}>
          <div className={styles.relatedCards}>
            {cards.slice(start, start + VISIBLE_CARDS).map(({ skill, user }) => (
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
          {last > 0 && (
            <>
              <IconButton
                aria-label="Предыдущие предложения"
                className={`${styles.railButton} ${styles.backButton}`}
                disabled={start === 0}
                onClick={() => setPosition(Math.max(0, start - 1))}
              >
                <img className={styles.previous} src={arrow} alt="" />
              </IconButton>
              <IconButton
                aria-label="Следующие предложения"
                className={`${styles.railButton} ${styles.forwardButton}`}
                disabled={start === last}
                onClick={() => setPosition(Math.min(last, start + 1))}
              >
                <img className={styles.next} src={arrow} alt="" />
              </IconButton>
            </>
          )}
        </div>
      )}
    </section>
  )
}
