import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchCategories } from '@/api/categories'
import { ROUTES } from '@/shared/lib/constants'
import type { Category } from '@/shared/types'
import { Loader } from '@/shared/ui/Loader'
import { ErrorState } from '@/shared/ui/ErrorState'
import styles from './SkillsList.module.css'

const categoryIcons: Record<string, string> = {
  '1': 'briefcase',
  '2': 'global',
  '3': 'home',
  '4': 'palette',
  '5': 'book',
  '6': 'lifestyle',
}

type CategoriesState =
  | { status: 'loading' }
  | { status: 'succeeded'; categories: Category[] }
  | { status: 'failed' }

interface SkillsListProps {
  onSelect?: () => void
}

function getCatalogLink(subcategoryIds: string[]) {
  const params = new URLSearchParams()

  subcategoryIds.forEach((id) => params.append('subcategory', id))

  return {
    pathname: ROUTES.HOME,
    search: params.toString(),
  }
}

export function SkillsList({ onSelect }: SkillsListProps) {
  const headingId = useId()
  const [state, setState] = useState<CategoriesState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    void fetchCategories().then(
      (categories) => {
        if (active) setState({ status: 'succeeded', categories })
      },
      () => {
        if (active) setState({ status: 'failed' })
      },
    )

    return () => {
      active = false
    }
  }, [attempt])

  if (state.status === 'loading') return <Loader text="Загрузка категорий навыков" />

  if (state.status === 'failed') {
    return (
      <ErrorState
        title="Не удалось загрузить категории"
        description="Попробуйте ещё раз"
        onRetry={() => {
          setState({ status: 'loading' })
          setAttempt((value) => value + 1)
        }}
      />
    )
  }

  if (state.categories.length === 0) return <p role="status">Категории пока не добавлены</p>

  // Справочник упорядочен по колонкам макета: сначала левая, затем правая.
  const middle = Math.ceil(state.categories.length / 2)
  const columns = [state.categories.slice(0, middle), state.categories.slice(middle)]

  return (
    <div className={styles.columns}>
      {columns.map((categories, index) => (
        <div className={styles.column} key={index}>
          {categories.map((category) => {
            const id = `${headingId}-${category.id}`
            const icon = categoryIcons[category.id]

            return (
              <section className={styles.category} key={category.id} aria-labelledby={id}>
                {icon && (
                  <span className={styles.icon} data-category={category.id} aria-hidden="true">
                    <img
                      src={`${import.meta.env.BASE_URL}images/skills/${icon}.svg`}
                      alt=""
                      width={20}
                      height={20}
                    />
                  </span>
                )}
                <h2 className={styles.heading} id={id}>
                  {category.subcategories.length > 0 ? (
                    <Link
                      className={styles.link}
                      to={getCatalogLink(category.subcategories.map((item) => item.id))}
                      onClick={onSelect}
                    >
                      {category.name}
                    </Link>
                  ) : (
                    category.name
                  )}
                </h2>
                <ul className={styles.subcategories} aria-labelledby={id}>
                  {category.subcategories.map((subcategory) => (
                    <li key={subcategory.id}>
                      <Link
                        className={styles.link}
                        to={getCatalogLink([subcategory.id])}
                        onClick={onSelect}
                      >
                        {subcategory.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      ))}
    </div>
  )
}
