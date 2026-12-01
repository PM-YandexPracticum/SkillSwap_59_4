import { useContext } from 'react'
import { RegistrationContext } from './RegistrationProvider'

export function useRegistration() {
  const ctx = useContext(RegistrationContext)
  if (!ctx) throw new Error('useRegistration должен использоваться внутри RegistrationProvider')
  return ctx
}
