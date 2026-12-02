import { useId, useState } from 'react'
import { Checkbox } from '@/shared/ui/Checkbox'
import { Radio } from '@/shared/ui/Radio'
import type { Category, City, Gender } from '@/shared/types'
import styles from './FiltersPanel.module.css'

export type FilterMode = 'all' | 'wantToLearn' | 'canTeach'

export interface FiltersValue {
  mode: FilterMode
  subcategoryIds: string[]
  gender: Gender | null
  cityIds: string[]
}

export interface FiltersPanelProps {
  categories: Category[]
  cities: City[]
  value: FiltersValue
  onChange: (value: FiltersValue) => void
  onReset: () => void
}

const INITIAL_VISIBLE_CITIES = 5
const INITIAL_VISIBLE_CATEGORIES = 6

const categoryOrder = ['1', '4', '2', '5', '6', '3']
const cityOrder = ['13', '20', '15', '6', '8']

const modeOptions: { value: FilterMode; label: string }[] = [
  { value: 'all', label: 'Всё' },
  { value: 'wantToLearn', label: 'Хочу научиться' },
  { value: 'canTeach', label: 'Могу научить' },
]

const genderOptions: { value: Gender | null; label: string }[] = [
  { value: null, label: 'Не имеет значения' },
  { value: 'male', label: 'Мужской' },
  { value: 'female', label: 'Женский' },
]

function toggleValue(values: string[], id: string): string[] {
  return values.includes(id) ? values.filter((value) => value !== id) : [...values, id]
}

function orderItems<T extends { id: string }>(items: T[], priorityIds: string[]): T[] {
  const priority = priorityIds.flatMap((id) => items.filter((item) => item.id === id))

  return [...priority, ...items.filter((item) => !priorityIds.includes(item.id))]
}

function Chevron({ expanded }: { expanded: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={expanded ? styles.chevronExpanded : styles.chevron}
    >
      <path
        d="m6 9 6 6 6-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function FiltersPanel({ categories, cities, value, onChange, onReset }: FiltersPanelProps) {
  const panelId = useId()

  const [expandedCategories, setExpandedCategories] = useState<string[]>([])
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [showAllCities, setShowAllCities] = useState(false)

  const activeCount =
    Number(value.mode !== 'all') +
    value.subcategoryIds.length +
    Number(value.gender !== null) +
    value.cityIds.length

  const orderedCategories = orderItems(categories, categoryOrder)
  const orderedCities = orderItems(cities, cityOrder)

  const visibleCategories = showAllCategories
    ? orderedCategories
    : orderedCategories.slice(0, INITIAL_VISIBLE_CATEGORIES)

  const visibleCities = showAllCities
    ? orderedCities
    : orderedCities.slice(0, INITIAL_VISIBLE_CITIES)

  function toggleCategory(category: Category) {
    const ids = category.subcategories.map((subcategory) => subcategory.id)

    const allSelected = ids.length > 0 && ids.every((id) => value.subcategoryIds.includes(id))

    const subcategoryIds = allSelected
      ? value.subcategoryIds.filter((id) => !ids.includes(id))
      : [...new Set([...value.subcategoryIds, ...ids])]

    onChange({ ...value, subcategoryIds })
  }

  return (
    <aside className={styles.panel} aria-labelledby={`${panelId}-title`}>
      <div className={styles.header}>
        <h2 id={`${panelId}-title`} className={styles.title}>
          {activeCount > 0 ? `Фильтры (${activeCount})` : 'Фильтры'}
        </h2>

        {activeCount > 0 && (
          <button type="button" className={styles.reset} onClick={onReset}>
            Сбросить
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>

      <fieldset className={styles.group} aria-label="Направление обучения">
        <div className={styles.options}>
          {modeOptions.map((option) => (
            <Radio
              key={option.value}
              name={`${panelId}-mode`}
              value={option.value}
              label={option.label}
              checked={value.mode === option.value}
              onChange={() => onChange({ ...value, mode: option.value })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Навыки</legend>

        <div className={styles.options}>
          {visibleCategories.map((category) => {
            const expanded = expandedCategories.includes(category.id)

            const selectedCount = category.subcategories.filter((subcategory) =>
              value.subcategoryIds.includes(subcategory.id),
            ).length

            const allSelected =
              category.subcategories.length > 0 && selectedCount === category.subcategories.length

            const partiallySelected = selectedCount > 0 && !allSelected
            const contentId = `${panelId}-category-${category.id}`

            return (
              <div key={category.id} className={styles.category}>
                <div className={styles.categoryRow}>
                  <Checkbox
                    label={category.name}
                    checked={allSelected}
                    disabled={category.subcategories.length === 0}
                    className={partiallySelected ? styles.partiallySelected : undefined}
                    aria-checked={partiallySelected ? 'mixed' : allSelected}
                    ref={(input) => {
                      if (input) {
                        input.indeterminate = partiallySelected
                      }
                    }}
                    onChange={() => toggleCategory(category)}
                  />

                  {category.subcategories.length > 0 && (
                    <button
                      type="button"
                      className={styles.expandButton}
                      aria-label={`${expanded ? 'Свернуть' : 'Раскрыть'} ${category.name}`}
                      aria-expanded={expanded}
                      aria-controls={contentId}
                      onClick={() =>
                        setExpandedCategories((previous) => toggleValue(previous, category.id))
                      }
                    >
                      <Chevron expanded={expanded} />
                    </button>
                  )}
                </div>

                <div id={contentId} className={styles.subcategories} hidden={!expanded}>
                  {category.subcategories.map((subcategory) => (
                    <Checkbox
                      key={subcategory.id}
                      label={subcategory.name}
                      checked={value.subcategoryIds.includes(subcategory.id)}
                      onChange={() =>
                        onChange({
                          ...value,
                          subcategoryIds: toggleValue(value.subcategoryIds, subcategory.id),
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            )
          })}

          {orderedCategories.length > INITIAL_VISIBLE_CATEGORIES && (
            <button
              type="button"
              className={styles.showMore}
              aria-expanded={showAllCategories}
              onClick={() => setShowAllCategories((previous) => !previous)}
            >
              {showAllCategories ? 'Свернуть категории' : 'Все категории'}
              <Chevron expanded={showAllCategories} />
            </button>
          )}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Пол автора</legend>

        <div className={styles.options}>
          {genderOptions.map((option) => (
            <Radio
              key={option.value ?? 'all'}
              name={`${panelId}-gender`}
              value={option.value ?? 'all'}
              label={option.label}
              checked={value.gender === option.value}
              onChange={() => onChange({ ...value, gender: option.value })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Город</legend>

        <div className={styles.options}>
          {visibleCities.map((city) => (
            <Checkbox
              key={city.id}
              label={city.name}
              checked={value.cityIds.includes(city.id)}
              onChange={() =>
                onChange({
                  ...value,
                  cityIds: toggleValue(value.cityIds, city.id),
                })
              }
            />
          ))}

          {orderedCities.length > INITIAL_VISIBLE_CITIES && (
            <button
              type="button"
              className={styles.showMore}
              aria-expanded={showAllCities}
              onClick={() => setShowAllCities((previous) => !previous)}
            >
              {showAllCities ? 'Свернуть города' : 'Все города'}
              <Chevron expanded={showAllCities} />
            </button>
          )}
        </div>
      </fieldset>
    </aside>
  )
}
