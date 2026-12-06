import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useRegistration } from '../../model/useRegistration'
import { fetchCategories } from '@/api/categories'
import { saveCreatedSkill } from '@/api/skills'
import { registerAndSignIn } from '@/features/auth/model/authSlice'
import { EmailTakenError } from '@/features/auth/model/authUtils'
import { skillCreated } from '@/entities/skill/model/skillsSlice'
import { generateId } from '@/shared/lib/helpers'
import { ROUTES } from '@/shared/lib/constants'
import type { Category, Skill } from '@/shared/types'
import type { AppDispatch } from '@/store'
import type { Step3Data } from '../../model/RegistrationProvider'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import { ImageInput } from '@/shared/ui/ImageInput'
import { Button } from '@/shared/ui/Button'
import { OfferModal } from './OfferModal'
import { CreatedModal } from './CreatedModal'
import styles from './Step3Account.module.css'

const TITLE_MIN = 2
const DESCRIPTION_MIN = 10

export function Step3Account() {
  const { data, setStep3 } = useRegistration()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()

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
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isCreatedOpen, setIsCreatedOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => setCategoriesError(true))
  }, [])

  const update = (patch: Partial<Step3Data>) => {
    setStep3(patch)
    setErrors((prev) => {
      const keysToClear = Object.keys(patch) as (keyof typeof prev)[]
      if (!keysToClear.some((key) => prev[key])) return prev

      const next = { ...prev }
      keysToClear.forEach((key) => delete next[key])
      return next
    })
  }

  const selectedCategory = categories.find((c) => c.id === step3.categoryId)

  const selectedSubcategory = selectedCategory?.subcategories.find(
    (sub) => sub.id === step3.subcategoryId,
  )

  // подкатегории привязаны к выбранной категории
  const subcategoryOptions =
    selectedCategory?.subcategories.map((sub) => ({
      value: sub.id,
      label: sub.name,
      categoryId: selectedCategory.id,
    })) ?? []

  const handleCategoryChange = (categoryId: string) => {
    // при ручной смене категории сбрасываем подкатегорию
    update({ categoryId, subcategoryId: '' })
  }

  const handleSubcategoryChange = (subcategoryId: string) => {
    if (!selectedCategory) return
    update({ subcategoryId, categoryId: selectedCategory.id })
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}

    if (step3.title.trim().length < TITLE_MIN) {
      next.title = 'Укажите название навыка'
    }
    if (!step3.categoryId) {
      next.categoryId = 'Выберите категорию'
    }
    if (!step3.subcategoryId) {
      next.subcategoryId = 'Выберите подкатегорию'
    }
    if (step3.description.trim().length < DESCRIPTION_MIN) {
      next.description = `Описание должно быть не короче ${DESCRIPTION_MIN} символов`
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleContinue = () => {
    if (validate()) {
      setIsModalOpen(true)
    }
  }

  const handleDone = async () => {
    if (!data.step1) return

    setSaveError('')
    setIsSaving(true)

    try {
      const session = await dispatch(
        registerAndSignIn({
          email: data.step1.email,
          password: data.step1.password,
          name: data.step2.name,
          avatarUrl: data.step2.photo[0] ?? null,
          birthDate: data.step2.birthDate,
          gender: data.step2.gender === '' ? 'unspecified' : data.step2.gender,
          cityId: data.step2.cityId,
          description: step3.description.trim(),
          interestIds: [...new Set(data.step2.wantedSkills.map((w) => w.subcategoryId))],
        }),
      )

      const skill: Skill = {
        id: generateId(),
        authorId: session.id,
        title: step3.title.trim(),
        categoryId: step3.categoryId,
        subcategoryId: step3.subcategoryId,
        description: step3.description.trim(),
        imageUrls: step3.images,
        likesCount: 0,
        createdAt: new Date().toISOString(),
      }

      saveCreatedSkill(skill)
      dispatch(skillCreated(skill))

      setIsModalOpen(false)
      setIsCreatedOpen(true)
    } catch (error) {
      setIsModalOpen(false)
      if (error instanceof EmailTakenError) {
        setSaveError(error.message)
      } else {
        setSaveError('Не удалось сохранить. Попробуйте позже')
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className={styles.card}>
      <Input
        label="Название навыка"
        placeholder="Введите название вашего навыка"
        value={step3.title}
        onChange={(event) => update({ title: event.target.value })}
        error={errors.title}
      />

      <Select
        label="Категория навыка"
        placeholder="Выберите категорию"
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
        value={step3.categoryId}
        onChange={handleCategoryChange}
        error={errors.categoryId}
      />

      <Select
        label="Подкатегория навыка"
        placeholder="Выберите подкатегорию"
        options={subcategoryOptions}
        value={step3.subcategoryId}
        onChange={handleSubcategoryChange}
        error={errors.subcategoryId}
      />

      <Textarea
        label="Описание"
        placeholder="Коротко опишите, чему можете научить"
        value={step3.description}
        onChange={(event) => update({ description: event.target.value })}
        error={errors.description}
      />

      <ImageInput value={step3.images} onChange={(images) => update({ images })} multiple />

      {categoriesError && (
        <p className={styles.error} role="alert">
          Не удалось загрузить категории. Попробуйте позже.
        </p>
      )}

      {saveError && (
        <p className={styles.error} role="alert">
          {saveError}
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="outline" onClick={() => navigate('/register/step-2')}>
          Назад
        </Button>
        <Button onClick={handleContinue} disabled={isSaving}>
          Продолжить
        </Button>
      </div>

      <OfferModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categoryName={selectedCategory?.name ?? ''}
        subcategoryName={selectedSubcategory?.name ?? ''}
        title={step3.title}
        description={step3.description}
        images={step3.images}
        onDone={handleDone}
      />

      <CreatedModal isOpen={isCreatedOpen} onFinish={() => navigate(ROUTES.ALL_SKILLS)} />
    </div>
  )
}
