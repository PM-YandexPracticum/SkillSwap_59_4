import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRegistration } from '../../model/useRegistration'
import { fetchCities } from '@/api/cities'
import type { City } from '@/shared/types'
import { Input } from '@/shared/ui/Input'
import { DatePicker } from '@/shared/ui/DatePicker'
import { Select } from '@/shared/ui/Select'
import { Combobox } from '@/shared/ui/Combobox'
import { Button } from '@/shared/ui/Button'
import styles from './Step2Account.module.css'

const GENDER_OPTIONS = [
  { value: '', label: 'Не указан' },
  { value: 'male', label: 'Мужской' },
  { value: 'female', label: 'Женский' },
]

export function Step2Account() {
  const { data, setStep2 } = useRegistration()
  const navigate = useNavigate()
  const step2 = data.step2

  const [cities, setCities] = useState<City[]>([])

  useEffect(() => {
    fetchCities()
      .then(setCities)
      .catch(() => setCities([]))
  }, [])

  const update = (payload: Partial<typeof step2>) => setStep2(payload)

  return (
    <div className={styles.layout}>
      <section className={styles.card}>
        <Input
          label="Имя"
          placeholder="Введите ваше имя"
          value={step2.name}
          onChange={(event) => update({ name: event.target.value })}
        />

        <div className={styles.row}>
          <DatePicker
            label="Дата рождения"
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

        <div className={styles.actions}>
          <Button variant="outline" onClick={() => navigate('/register')}>
            Назад
          </Button>
          <Button onClick={() => navigate('/register/step-3')}>Продолжить</Button>
        </div>
      </section>
    </div>
  )
}
