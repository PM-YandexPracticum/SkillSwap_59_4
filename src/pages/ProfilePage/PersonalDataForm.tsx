import { useState, type FormEvent } from 'react'
import { saveCurrentProfile } from '@/features/auth/model/authSlice'
import { todayISO, validateProfile, type ProfileFields } from '@/features/auth/model/profileData'
import editIcon from '@/shared/assets/icons/edit.svg'
import type { City, Gender } from '@/shared/types'
import { Button } from '@/shared/ui/Button'
import { Combobox } from '@/shared/ui/Combobox'
import { DatePicker } from '@/shared/ui/DatePicker'
import { ImageInput } from '@/shared/ui/ImageInput'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import { useAppDispatch } from '@/store/hooks'
import styles from './ProfilePage.module.css'

const genders = [
  { value: 'male', label: 'Мужской' },
  { value: 'female', label: 'Женский' },
  { value: 'unspecified', label: 'Не указан' },
] satisfies { value: Gender; label: string }[]

type Props = {
  profile: ProfileFields
  cities: City[]
  onSaved: (user: ProfileFields) => void
}

export function PersonalDataForm({ profile, cities, onSaved }: Props) {
  const dispatch = useAppDispatch()
  const [draft, setDraft] = useState(profile)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const errors = validateProfile(draft)
  const cityError =
    draft.cityId && !cities.some((city) => city.id === draft.cityId)
      ? 'Выберите город из списка'
      : undefined

  function update<K extends keyof ProfileFields>(field: K, value: ProfileFields[K]) {
    setDraft((previous) => ({ ...previous, [field]: value }))
    setMessage('')
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSubmitted(true)
    setError('')
    setMessage('')
    if (Object.keys(errors).length || cityError) return

    setSaving(true)
    try {
      const saved = await dispatch(saveCurrentProfile(draft))
      setDraft(saved)
      onSaved(saved)
      setMessage('Изменения сохранены')
    } catch (cause) {
      setError(
        cause instanceof DOMException && cause.name === 'QuotaExceededError'
          ? 'Недостаточно места. Попробуйте фотографию меньшего размера'
          : cause instanceof Error
            ? cause.message
            : 'Не удалось сохранить профиль',
      )
    } finally {
      setSaving(false)
    }
  }

  const pencil = <img src={editIcon} alt="" width={20} height={20} />

  return (
    <form className={styles.form} aria-label="Личные данные" onSubmit={submit} noValidate>
      <div className={styles.fields}>
        <Input
          label="Почта"
          type="email"
          autoComplete="email"
          required
          value={draft.email}
          rightElement={pencil}
          error={submitted ? errors.email : undefined}
          disabled={saving}
          onChange={(event) => update('email', event.target.value)}
        />
        <button
          className={styles.passwordNote}
          type="button"
          disabled
          title="Смена пароля пока недоступна"
        >
          Изменить пароль
        </button>
        <Input
          label="Имя"
          autoComplete="name"
          required
          value={draft.name}
          rightElement={pencil}
          error={submitted ? errors.name : undefined}
          disabled={saving}
          onChange={(event) => update('name', event.target.value)}
        />
        <div className={styles.pair}>
          <DatePicker
            label="Дата рождения"
            value={draft.birthDate}
            maxDate={todayISO()}
            error={submitted ? errors.birthDate : undefined}
            disabled={saving}
            onChange={(value) => update('birthDate', value)}
          />
          <Select
            label="Пол"
            value={draft.gender}
            options={genders}
            disabled={saving}
            onChange={(value) => {
              const option = genders.find((item) => item.value === value)
              if (option) update('gender', option.value)
            }}
          />
        </div>
        <Combobox
          label="Город"
          placeholder="Не указан"
          value={draft.cityId}
          disabled={saving}
          options={cities.map((city) => ({ value: city.id, label: city.name }))}
          error={submitted ? cityError : undefined}
          onChange={(value) => update('cityId', value)}
        />
        <Textarea
          label="О себе"
          rows={4}
          value={draft.description}
          disabled={saving}
          onChange={(event) => update('description', event.target.value)}
        />
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        {message && <p role="status">{message}</p>}
        <Button type="submit" className={styles.save} disabled={saving}>
          {saving ? 'Сохранение…' : 'Сохранить'}
        </Button>
      </div>
      <ImageInput
        size={244}
        value={draft.avatarUrl ? [draft.avatarUrl] : []}
        multiple={false}
        disabled={saving}
        onChange={(images) => update('avatarUrl', images[0] ?? null)}
      />
    </form>
  )
}
