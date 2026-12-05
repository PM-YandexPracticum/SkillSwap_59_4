import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRegistration } from '../../model/useRegistration'
import { fetchCities } from '@/api/cities'
import { fetchCategories } from '@/api/categories'
import type { Category, City } from '@/shared/types'
import { Input } from '@/shared/ui/Input'
import { ImageInput } from '@/shared/ui/ImageInput'
import { DatePicker } from '@/shared/ui/DatePicker'
import { Dropdown } from '@/shared/ui/Dropdown'
import { Select } from '@/shared/ui/Select'
import { Checkbox } from '@/shared/ui/Checkbox'
import { Combobox } from '@/shared/ui/Combobox'
import { Button } from '@/shared/ui/Button'
import styles from './Step2Account.module.css'

const GENDER_OPTIONS = [
  { value: '', label: 'Не указан' },
  { value: 'male', label: 'Мужской' },
  { value: 'female', label: 'Женский' },
]

const summaryLabel = (names: string[], placeholder: string) =>
  names.length === 0 ? placeholder : names.join(', ')

export function Step2Account() {
  const { data, setStep2 } = useRegistration()
  const navigate = useNavigate()
  const step2 = data.step2

  const [cities, setCities] = useState<City[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  // начальное состояние — из контекста, чтобы «Назад → Вперёд» не теряло выбор
  const [pickerCategoryIds, setPickerCategoryIds] = useState<string[]>(() =>
    Array.from(new Set(step2.wantedSkills.map((skill) => skill.categoryId))),
  )
  const [pickerSubcategoryIds, setPickerSubcategoryIds] = useState<string[]>(() =>
    step2.wantedSkills.map((skill) => skill.subcategoryId),
  )
  const [skillsError, setSkillsError] = useState(false)

  useEffect(() => {
    fetchCities()
      .then(setCities)
      .catch(() => setCities([]))
    fetchCategories()
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  const update = (payload: Partial<typeof step2>) => setStep2(payload)

  const findCategoryBySubcategory = (subcategoryId: string) =>
    categories.find((category) => category.subcategories.some((sub) => sub.id === subcategoryId))

  // skills записываются в контекст синхронно с чекбоксами — без отдельной кнопки
  const syncSkills = (subcategoryIds: string[]) => {
    const skills = subcategoryIds.flatMap((subcategoryId) => {
      const category = findCategoryBySubcategory(subcategoryId)
      return category ? [{ categoryId: category.id, subcategoryId }] : []
    })
    update({ wantedSkills: skills })
  }

  const toggleCategory = (categoryId: string, checked: boolean) => {
    const nextCategoryIds = checked
      ? [...pickerCategoryIds, categoryId]
      : pickerCategoryIds.filter((id) => id !== categoryId)
    setPickerCategoryIds(nextCategoryIds)

    // снятие категории убирает и её подкатегории из выбора
    if (!checked) {
      const owner = categories.find((category) => category.id === categoryId)
      const removedIds = new Set(owner?.subcategories.map((sub) => sub.id) ?? [])
      const nextSubcategoryIds = pickerSubcategoryIds.filter((id) => !removedIds.has(id))
      setPickerSubcategoryIds(nextSubcategoryIds)
      syncSkills(nextSubcategoryIds)
    }
  }

  const toggleSubcategory = (subcategoryId: string, checked: boolean) => {
    const nextSubcategoryIds = checked
      ? [...pickerSubcategoryIds, subcategoryId]
      : pickerSubcategoryIds.filter((id) => id !== subcategoryId)
    setPickerSubcategoryIds(nextSubcategoryIds)
    syncSkills(nextSubcategoryIds)

    // выбор подкатегории напрямую отмечает её категорию
    if (checked) {
      const owner = findCategoryBySubcategory(subcategoryId)
      if (owner && !pickerCategoryIds.includes(owner.id)) {
        setPickerCategoryIds([...pickerCategoryIds, owner.id])
      }
    }
  }

  const selectedCategories = categories.filter((category) =>
    pickerCategoryIds.includes(category.id),
  )

  const selectedSubcategories = categories
    .flatMap((category) => category.subcategories)
    .filter((sub) => pickerSubcategoryIds.includes(sub.id))

  // без категорий — все подкатегории; с категориями — только их подкатегории
  const subcategoryOptions = categories
    .filter((category) => selectedCategories.length === 0 || selectedCategories.includes(category))
    .flatMap((category) => category.subcategories.map((sub) => ({ categoryId: category.id, sub })))

  const handleContinue = () => {
    if (step2.wantedSkills.length === 0) {
      setSkillsError(true)
      return
    }
    navigate('/register/step-3')
  }

  return (
    <div className={styles.card}>
      <div className={styles.avatar}>
        <ImageInput
          value={step2.photo}
          onChange={(images) => update({ photo: images })}
          size={54}
          className={styles.avatarInput}
        />
      </div>
      <Input
        label="Имя"
        placeholder="Введите ваше имя"
        value={step2.name}
        onChange={(event) => update({ name: event.target.value })}
      />

      <div className={styles.row}>
        <DatePicker
          label="Дата рождения"
          placeholder="дд.мм.гггг"
          value={step2.birthDate}
          onChange={(value) => update({ birthDate: value })}
        />
        <Select
          label="Пол"
          options={GENDER_OPTIONS}
          value={step2.gender}
          onChange={(value) => update({ gender: value as typeof step2.gender })}
        />
      </div>

      <Combobox
        label="Город"
        options={cities.map((city) => ({ value: city.id, label: city.name }))}
        value={step2.cityId}
        placeholder="Не указан"
        onChange={(value) => update({ cityId: value })}
      />

      <div className={styles.picker}>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Категория навыка, которому хотите научиться</span>
          <Dropdown
            variant="field"
            placeholder="Выберите категорию"
            label={summaryLabel(
              selectedCategories.map((category) => category.name),
              'Выберите категорию',
            )}
          >
            <div className={styles.checklist} role="group" aria-label="Категории">
              {categories.map((category) => (
                <Checkbox
                  key={category.id}
                  label={category.name}
                  checked={pickerCategoryIds.includes(category.id)}
                  onChange={(event) => toggleCategory(category.id, event.target.checked)}
                />
              ))}
            </div>
          </Dropdown>
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Подкатегория навыка, которому хотите научиться</span>
          <Dropdown
            variant="field"
            placeholder="Выберите подкатегорию"
            label={summaryLabel(
              selectedSubcategories.map((sub) => sub.name),
              'Выберите подкатегорию',
            )}
          >
            <div className={styles.checklist} role="group" aria-label="Подкатегории">
              {subcategoryOptions.map(({ sub }) => (
                <Checkbox
                  key={sub.id}
                  label={sub.name}
                  checked={pickerSubcategoryIds.includes(sub.id)}
                  onChange={(event) => toggleSubcategory(sub.id, event.target.checked)}
                />
              ))}
            </div>
          </Dropdown>
        </div>
      </div>

      {skillsError && (
        <p className={styles.error} role="alert">
          Выберите хотя бы один навык
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="outline" onClick={() => navigate('/register')}>
          Назад
        </Button>
        <Button onClick={handleContinue}>Продолжить</Button>
      </div>
    </div>
  )
}
