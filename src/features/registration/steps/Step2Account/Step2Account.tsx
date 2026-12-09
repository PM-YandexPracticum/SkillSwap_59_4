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
  { value: 'male', label: 'Мужской' },
  { value: 'female', label: 'Женский' },
]

const summaryLabel = (names: string[], placeholder: string) =>
  names.length === 0 ? placeholder : names.join(', ')

export const isValidBirthDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [, yyyy, mm, dd] = match
  const date = new Date(Number(yyyy), Number(mm) - 1, Number(dd))
  const isRealDate =
    date.getDate() === Number(dd) &&
    date.getMonth() === Number(mm) - 1 &&
    date.getFullYear() === Number(yyyy)
  return isRealDate && date.getTime() <= Date.now()
}

type FieldErrors = Partial<Record<'name' | 'birthDate' | 'city' | 'gender' | 'skills', string>>

export function Step2Account() {
  const { data, setStep2 } = useRegistration()
  const navigate = useNavigate()
  const step2 = data.step2

  const [cities, setCities] = useState<City[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [errors, setErrors] = useState<FieldErrors>({})

  const [pickerCategoryIds, setPickerCategoryIds] = useState<string[]>(() =>
    Array.from(new Set(step2.wantedSkills.map((skill) => skill.categoryId))),
  )
  const [pickerSubcategoryIds, setPickerSubcategoryIds] = useState<string[]>(() =>
    step2.wantedSkills.map((skill) => skill.subcategoryId),
  )

  useEffect(() => {
    fetchCities()
      .then(setCities)
      .catch(() => setCities([]))
    fetchCategories()
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  const update = (payload: Partial<typeof step2>) => {
    setStep2(payload)
    setErrors((prev) => {
      const next = { ...prev }
      if (payload.name !== undefined) delete next.name
      if (payload.birthDate !== undefined) delete next.birthDate
      if (payload.cityId !== undefined) delete next.city
      if (payload.gender !== undefined) delete next.gender
      if (payload.wantedSkills !== undefined && payload.wantedSkills.length > 0) delete next.skills
      return next
    })
  }

  const findCategoryBySubcategory = (subcategoryId: string) =>
    categories.find((category) => category.subcategories.some((sub) => sub.id === subcategoryId))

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
    const nextErrors: FieldErrors = {}
    if (!step2.name.trim()) nextErrors.name = 'Укажите имя'
    if (!step2.birthDate) nextErrors.birthDate = 'Укажите дату рождения'
    else if (!isValidBirthDate(step2.birthDate)) nextErrors.birthDate = 'Некорректная дата рождения'
    if (!step2.gender) nextErrors.gender = 'Укажите пол'
    if (!step2.cityId) nextErrors.city = 'Выберите город'
    if (step2.wantedSkills.length === 0) nextErrors.skills = 'Выберите хотя бы один навык'

    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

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

      <div className={styles.field}>
        <Input
          label="Имя"
          placeholder="Введите ваше имя"
          value={step2.name}
          onChange={(event) => update({ name: event.target.value })}
        />
        {errors.name && (
          <p className={styles.error} role="alert">
            {errors.name}
          </p>
        )}
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <DatePicker
            label="Дата рождения"
            placeholder="дд.мм.гггг"
            value={step2.birthDate}
            onChange={(value) => update({ birthDate: value })}
          />
          {errors.birthDate && (
            <p className={styles.error} role="alert">
              {errors.birthDate}
            </p>
          )}
        </div>
        <div className={styles.field}>
          <Select
            label="Пол"
            options={GENDER_OPTIONS}
            value={step2.gender}
            placeholder="Не указан"
            onChange={(value) => update({ gender: value as typeof step2.gender })}
          />
          {errors.gender && (
            <p className={styles.error} role="alert">
              {errors.gender}
            </p>
          )}
        </div>
      </div>

      <div className={styles.field}>
        <Combobox
          label="Город"
          options={cities.map((city) => ({ value: city.id, label: city.name }))}
          value={step2.cityId}
          placeholder="Не указан"
          onChange={(value) => update({ cityId: value })}
        />
        {errors.city && (
          <p className={styles.error} role="alert">
            {errors.city}
          </p>
        )}
      </div>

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

      {errors.skills && (
        <p className={styles.error} role="alert">
          {errors.skills}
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
