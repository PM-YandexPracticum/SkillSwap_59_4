import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRegistration } from '../../model/useRegistration'
import { fetchCategories } from '@/api/categories'
import type { Category } from '@/shared/types'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import { ImageInput } from '@/shared/ui/ImageInput'
import { Button } from '@/shared/ui/Button'
import styles from './Step3Account.module.css'

export function Step3Account() {
  const { data, setStep3 } = useRegistration()
  const navigate = useNavigate()

  // Безопасное получение данных шага 3
  const step3 = data.step3 ?? {
    title: '',
    categoryId: '',
    subcategoryId: '',
    description: '',
    images: [],
  }

  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesError, setCategoriesError] = useState(false)

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => setCategoriesError(true))
  }, [])

  const subcategoryOptions = categories.flatMap((c) =>
    (c.subcategories ?? []).map((sub) => ({
      value: sub.id,
      label: sub.name,
      categoryId: c.id,
    })),
  )

  const handleCategoryChange = (categoryId: string) => {
    // при ручной смене категории сбрасываем подкатегорию
    setStep3({ categoryId, subcategoryId: '' })
  }

  const handleSubcategoryChange = (subcategoryId: string) => {
    const parent = categories.find((c) =>
      (c.subcategories ?? []).some((sub) => sub.id === subcategoryId),
    )
    setStep3({ subcategoryId, categoryId: parent?.id ?? '' })
  }

  const handleContinue = () => {
    // валидация появится на шаге 2
  }

  return (
    <div className={styles.card}>
      <Input
        label="Название навыка"
        placeholder="Введите название вашего навыка"
        value={step3.title}
        onChange={(event) => setStep3({ title: event.target.value })}
      />

      <Select
        label="Категория навыка"
        placeholder="Выберите категорию"
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
        value={step3.categoryId}
        onChange={handleCategoryChange}
      />

      <Select
        label="Подкатегория навыка"
        placeholder="Выберите подкатегорию"
        options={subcategoryOptions}
        value={step3.subcategoryId}
        onChange={handleSubcategoryChange}
      />

      <Textarea
        label="Описание"
        placeholder="Коротко опишите, чему можете научить"
        value={step3.description}
        onChange={(event) => setStep3({ description: event.target.value })}
      />

      <ImageInput value={step3.images} onChange={(images) => setStep3({ images })} multiple />

      {categoriesError && (
        <p className={styles.error} role="alert">
          Не удалось загрузить категории. Попробуйте позже.
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="outline" onClick={() => navigate('/register/step-2')}>
          Назад
        </Button>
        <Button onClick={handleContinue}>Продолжить</Button>
      </div>
    </div>
  )
}
