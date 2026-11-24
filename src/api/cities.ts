import type { City } from '../shared/types'

export async function fetchCities(): Promise<City[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}db/cities.json`)

  if (!response.ok) {
    throw new Error('Не удалось загрузить города')
  }

  const cities = await response.json()
  return cities
}
