import type { Category } from '../shared/types'

export async function fetchCategories(): Promise<Category[]> {
  const response = await fetch('/db/categories.json')

  if (!response.ok) {
    throw new Error('Не удалось загрузить категории')
  }
  const category = await response.json()
  return category
}
