import type { Category } from '../shared/types'

export async function fetchCategories(): Promise<Category[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}db/categories.json`)

  if (!response.ok) {
    throw new Error('Не удалось загрузить категории')
  }
  const categories = await response.json()
  return categories
}
