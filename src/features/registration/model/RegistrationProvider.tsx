import { createContext, useMemo, useState, type ReactNode } from 'react'
import type { Gender } from '@/shared/types'

type Step1Data = { email: string; password: string }

export type WantedSkill = {
  categoryId: string
  subcategoryId: string
}

export type Step2Data = {
  photo: string[]
  name: string
  birthDate: string // YYYY-MM-DD
  gender: Gender | ''
  cityId: string
  wantedSkills: WantedSkill[]
}

const INITIAL_STEP2: Step2Data = {
  photo: [],
  name: '',
  birthDate: '',
  gender: '',
  cityId: '',
  wantedSkills: [],
}

export type Step3Data = {
  title: string
  categoryId: string
  subcategoryId: string
  description: string
  images: string[]
}

const INITIAL_STEP3: Step3Data = {
  title: '',
  categoryId: '',
  subcategoryId: '',
  description: '',
  images: [],
}

const INITIAL_DATA: RegistrationData = {
  step2: INITIAL_STEP2,
}

type RegistrationData = {
  step1?: Step1Data
  step2: Step2Data
  step3?: Step3Data
}

type RegistrationContextValue = {
  data: RegistrationData
  setStep1: (data: Step1Data) => void
  setStep2: (data: Partial<Step2Data>) => void
  setStep3: (data: Partial<Step3Data>) => void
}

export const RegistrationContext = createContext<RegistrationContextValue | null>(null)

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<RegistrationData>(INITIAL_DATA)

  const value = useMemo<RegistrationContextValue>(
    () => ({
      data,
      setStep1: (step1) => setData((prev) => ({ ...prev, step1 })),
      setStep2: (step2) => setData((prev) => ({ ...prev, step2: { ...prev.step2, ...step2 } })),
      setStep3: (step3) =>
        setData((prev) => ({
          ...prev,
          step3: { ...INITIAL_STEP3, ...prev.step3, ...step3 },
        })),
    }),
    [data],
  )

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>
}
