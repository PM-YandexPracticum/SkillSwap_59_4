import { createContext, useMemo, useState, type ReactNode } from 'react'

type Step1Data = { email: string; password: string }

type RegistrationData = {
  step1?: Step1Data
}

type RegistrationContextValue = {
  data: RegistrationData
  setStep1: (data: Step1Data) => void
}

export const RegistrationContext = createContext<RegistrationContextValue | null>(null)

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<RegistrationData>({})

  const value = useMemo<RegistrationContextValue>(
    () => ({
      data,
      setStep1: (step1) => setData((prev) => ({ ...prev, step1 })),
    }),
    [data],
  )

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>
}
