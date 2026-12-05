import { LOCAL_STORAGE_KEYS } from '@/shared/lib/constants'
import type { SwapRequest } from '@/entities/request/model/types'
import { generateId } from '@/shared/lib/helpers'

export function loadRequests(): SwapRequest[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEYS.REQUESTS)

    if (raw === null) return []

    const data = JSON.parse(raw)

    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export function saveRequests(requests: SwapRequest[]): void {
  localStorage.setItem(LOCAL_STORAGE_KEYS.REQUESTS, JSON.stringify(requests))
}

export function hasRequest(fromUserId: string, toUserId: string): boolean {
  return loadRequests().some(
    (request) => request.fromUserId === fromUserId && request.toUserId === toUserId,
  )
}
export function createRequest(
  fromUserId: string,
  toUserId: string,
  offeredSkillId: string,
  requestedSkillId: string,
): SwapRequest | null {
  const requests = loadRequests()

  if (
    requests.some((request) => request.fromUserId === fromUserId && request.toUserId === toUserId)
  ) {
    return null
  }

  const now = new Date().toISOString()

  const request: SwapRequest = {
    id: generateId(),
    fromUserId,
    toUserId,
    offeredSkillId,
    requestedSkillId,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  }

  saveRequests([...requests, request])

  return request
}
