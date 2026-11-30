import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Skill } from '@/shared/types'

const skills: Skill[] = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/db/skills.json'), 'utf-8'),
)

describe('моковые данные навыков', () => {
  it('содержат навыки', () => {
    expect(skills.length).toBeGreaterThan(0)
  })

  it('у каждого навыка есть likesCount — неотрицательное целое число', () => {
    skills.forEach((skill) => {
      expect(Number.isInteger(skill.likesCount)).toBe(true)
      expect(skill.likesCount).toBeGreaterThanOrEqual(0)
    })
  })
})
