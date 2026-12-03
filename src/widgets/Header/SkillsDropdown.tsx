import { useEffect, useId, useState } from 'react'
import { fetchCategories } from '@/api/categories'
import type { Category } from '@/shared/types'
import { Dropdown } from '@/shared/ui/Dropdown'
import { Loader } from '@/shared/ui/Loader'
import { ErrorState } from '@/shared/ui/ErrorState'
import styles from './SkillsDropdown.module.css'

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

function SkillsList() {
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
                  {category.name}
                </h2>
                <ul className={styles.subcategories} aria-labelledby={id}>
                  {category.subcategories.map((subcategory) => (
                    <li key={subcategory.id}>{subcategory.name}</li>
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

export function SkillsDropdown() {
  const [requested, setRequested] = useState(false)

  return (
    <Dropdown
      panelLabel="Все навыки"
      rootClassName={styles.root}
      panelClassName={styles.panel}
      onClick={() => setRequested(true)}
    >
      {requested && <SkillsList />}
    </Dropdown>
  )
}
