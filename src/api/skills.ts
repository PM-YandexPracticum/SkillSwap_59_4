import type { Skill } from '@/shared/types'
import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'

const BASE_URL = '/db'

const CREATED_SKILLS_KEY = LOCAL_STORAGE_KEYS.SKILLS

export async function fetchSkills(): Promise<Skill[]> {
  const response = await fetch(`${BASE_URL}/skills.json`)
  if (!response.ok) throw new Error('Failed to fetch skills')
  const mockSkills = (await response.json()) as Skill[]
  return [...readCreatedSkills(), ...mockSkills]
}

export async function fetchSkillById(id: string): Promise<Skill | undefined> {
  const skills = await fetchSkills()
  return skills.find((skill) => skill.id === id)
}

function isSkill(data: unknown): data is Skill {
  if (!data || typeof data !== 'object') return false
  const skill = data as Record<string, unknown>
  return (
    typeof skill.id === 'string' &&
    typeof skill.authorId === 'string' &&
    typeof skill.title === 'string' &&
    typeof skill.categoryId === 'string' &&
    typeof skill.subcategoryId === 'string' &&
    typeof skill.description === 'string' &&
    Array.isArray(skill.imageUrls) &&
    typeof skill.likesCount === 'number' &&
    typeof skill.createdAt === 'string'
  )
}

export function readCreatedSkills(): Skill[] {
  try {
    const raw = localStorage.getItem(CREATED_SKILLS_KEY)
    if (raw === null) return []
    const data: unknown = JSON.parse(raw)
    return Array.isArray(data) ? data.filter(isSkill) : []
  } catch {
    return []
  }
}

export function saveCreatedSkill(skill: Skill): void {
  const skills = readCreatedSkills()
  localStorage.setItem(CREATED_SKILLS_KEY, JSON.stringify([...skills, skill]))
}
