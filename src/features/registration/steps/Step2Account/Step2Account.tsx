import { useRegistration } from '../../model/useRegistration'

export function Step2Account() {
  const { data } = useRegistration()

  return (
    <div>
      <h2>Шаг 2 из 3</h2>
      <p>Данные шага 1: {data.step1?.email ?? '—'}</p>
    </div>
  )
}
