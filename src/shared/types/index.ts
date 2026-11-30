export type Gender = 'male' | 'female' | 'unspecified'

export type LoadingStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface Subcategory {
  id: string
  categoryId: string
  name: string
}

export interface Category {
  id: string
  name: string
  subcategories: Subcategory[]
}

export interface City {
  id: string
  name: string
}

export interface User {
  id: string
  email: string
  password: string
  name: string
  avatarUrl: string | null
  birthDate: string
  gender: Gender
  cityId: string
  description: string
  interestIds: string[]
  favoriteUserIds: string[]
  likesCount: number
  createdAt: string
}

export interface Skill {
  id: string
  authorId: string
  title: string
  categoryId: string
  subcategoryId: string
  description: string
  imageUrls: string[]
  likesCount: number
  createdAt: string
}

export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'inProgress' | 'done'

export interface SwapRequest {
  id: string
  fromUserId: string
  toUserId: string
  offeredSkillId: string
  requestedSkillId: string
  status: RequestStatus
  createdAt: string
  updatedAt: string
}

export type NotificationType = 'swapProposed'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  message: string
  skillId: string
  swapRequestId: string
  isRead: boolean
  createdAt: string
}

export type AuthUser = Pick<User, 'id' | 'name' | 'email' | 'avatarUrl'> & {
  token: string
}
